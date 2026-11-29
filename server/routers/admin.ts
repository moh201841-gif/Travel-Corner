/**
 * The admin contract: everything a signed-in staff member can change.
 *
 * Two gates, not one. `staffProcedure` covers content — reviews, brand images, the enquiries inbox
 * — because that is what an editor is for. `adminProcedure` covers the operations that change who
 * can get in and what the business claims about itself: site settings (the licence number, the
 * notification address, the site URL), staff accounts, and signing off the legal pages. Picking the
 * wrong one of those two is the whole of the authorization model, so each procedure below names
 * which it uses and why it is that one.
 */
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "node:crypto";
import { adminProcedure, protectedProcedure, router, staffProcedure } from "../_core/trpc";
import * as db from "../db";
import { ENV } from "../_core/env";
import { hashAdminPassword, verifyAdminPassword } from "../_core/passwordHash";
import { normalizeEmail } from "../_core/adminAuth";
import { resetSiteUrlCache } from "../_core/seoRoutes";
import { isMailConfigured, mailConfigError } from "../_core/mailer";
import { MAX_MEDIA_BYTES, brandAssetKey, isR2Configured, putMedia, r2ConfigError, type MediaContentType } from "../_core/mediaStorage";
import { BRAND_ASSET_SLOT_KEYS } from "@shared/brandAssets";
import { MEDIA_STORAGE_UNCONFIGURED_ERR_MSG } from "@shared/const";
import { normalizeSiteUrl } from "@shared/seo";

/** Treat a blank string as "clear this field" rather than as a value. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value === "" ? null : (value ?? null)));

const settingsSchema = z.object({
  primaryPhone: optionalText(40),
  secondaryPhone: optionalText(40),
  whatsappNumber: optionalText(40),
  supportPhone: optionalText(40),
  email: z.union([z.literal(""), z.string().trim().email().max(320)]).optional().transform((v) => (v ? v : null)),
  officeAddressEn: optionalText(600),
  officeAddressAr: optionalText(600),
  googleMapsUrl: optionalText(1000),
  facebookUrl: optionalText(1000),
  instagramUrl: optionalText(1000),
  tiktokUrl: optionalText(1000),
  businessHoursEn: optionalText(600),
  businessHoursAr: optionalText(600),
  licenseNumber: optionalText(120),
  licenseAuthorityEn: optionalText(180),
  licenseAuthorityAr: optionalText(180),
  legalNameEn: optionalText(180),
  legalNameAr: optionalText(180),
  siteUrl: optionalText(255),
  notificationEmail: z
    .union([z.literal(""), z.string().trim().email().max(320)])
    .optional()
    .transform((v) => (v ? v : null)),
});

const reviewSchema = z.object({
  id: z.number().int().positive().optional(),
  authorName: z.string().trim().min(2).max(160),
  tripLabelEn: z.string().trim().max(180).optional(),
  tripLabelAr: z.string().trim().max(180).optional(),
  bodyEn: z.string().trim().max(2000).optional(),
  bodyAr: z.string().trim().max(2000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  reviewedOn: z.date().optional(),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

const enquiryStatuses = ["new", "contacted", "qualified", "closed"] as const;

/**
 * Password rules.
 *
 * A length floor and nothing else: a composition rule ("one capital, one symbol") pushes people
 * towards one predictable substitution pattern, while length is what actually costs an attacker.
 * 12 characters matches `hashAdminPassword`, which refuses anything shorter.
 */
const passwordSchema = z.string().min(12).max(200);

export const adminRouter = router({
  // -------------------------------------------------------------------------
  // Site settings — administrator only.
  // -------------------------------------------------------------------------
  settings: adminProcedure.query(() => db.getAdminSettings()),

  saveSettings: adminProcedure.input(settingsSchema).mutation(async ({ input }) => {
    // A site URL that cannot be parsed would silently disable canonical tags and the sitemap, so it
    // is rejected here rather than stored and quietly ignored later.
    if (input.siteUrl && !normalizeSiteUrl(input.siteUrl)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The site address must be a full URL, for example https://travelcorner.example",
      });
    }
    const result = await db.saveSiteSettings({
      ...input,
      siteUrl: input.siteUrl ? normalizeSiteUrl(input.siteUrl) : null,
    });
    // The site URL and the brand images are cached for a minute to keep crawlers off the database;
    // clearing the cache here means a save is visible on the next request instead of up to a
    // minute later, which otherwise reads as the save not having worked.
    resetSiteUrlCache();
    return result;
  }),

  /**
   * Record that a lawyer has reviewed the legal pages.
   *
   * Administrator only, and deliberately a stored fact rather than a checkbox in the code: until
   * this is set, the admin shows a standing notice on every legal page that the text is an
   * unreviewed draft. Nobody but the owner can decide that it has been reviewed.
   */
  markLegalReviewed: adminProcedure
    .input(z.object({ reviewedBy: z.string().trim().min(2).max(180), reviewed: z.boolean() }))
    .mutation(({ input }) =>
      db.saveSiteSettings(
        input.reviewed
          ? { legalReviewedAt: new Date(), legalReviewedBy: input.reviewedBy }
          : { legalReviewedAt: null, legalReviewedBy: null }
      )
    ),

  /** Whether enquiry notifications can be sent, so the inbox can say so instead of staying silent. */
  notificationStatus: staffProcedure.query(async () => {
    const settings = await db.getAdminSettings();
    return {
      mailConfigured: isMailConfigured(),
      // Named, never valued: the reason is a variable name, not a credential.
      mailConfigError: mailConfigError(),
      recipient: settings?.notificationEmail ?? null,
    };
  }),

  // -------------------------------------------------------------------------
  // Reviews — either staff role.
  // -------------------------------------------------------------------------
  reviews: staffProcedure.query(() => db.listAdminReviews()),

  saveReview: staffProcedure.input(reviewSchema).mutation(({ input }) => {
    // A review with no text in either language would render as an empty quotation mark.
    if (!input.bodyEn?.trim() && !input.bodyAr?.trim()) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Enter the review text in English, in Arabic, or in both.",
      });
    }
    return db.saveReview(input);
  }),

  deleteReview: staffProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ input }) => db.deleteReview(input.id)),

  // -------------------------------------------------------------------------
  // Brand images — either staff role. These are pictures, not policy.
  // -------------------------------------------------------------------------
  brandAssets: staffProcedure.query(() => db.listBrandAssets()),

  uploadBrandAsset: staffProcedure
    .input(
      z.object({
        slot: z.enum(BRAND_ASSET_SLOT_KEYS as [string, ...string[]]),
        filename: z.string().min(1).max(160),
        contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        base64: z.string().min(32).max(7_000_000),
        altEn: z.string().trim().max(240).optional(),
        altAr: z.string().trim().max(240).optional(),
      })
    )
    .mutation(async ({ input }) => {
      if (!isR2Configured()) {
        console.error(`[Media] brand upload refused: ${r2ConfigError()}`);
        throw new Error(MEDIA_STORAGE_UNCONFIGURED_ERR_MSG);
      }
      const rawBase64 = input.base64.replace(/^data:image\/(jpeg|png|webp);base64,/, "");
      const bytes = Buffer.from(rawBase64, "base64");
      if (!bytes.length || bytes.length > MAX_MEDIA_BYTES) {
        throw new Error(`Image must be a non-empty file up to ${Math.floor(MAX_MEDIA_BYTES / (1024 * 1024))} MB.`);
      }
      const contentType = input.contentType as MediaContentType;
      // As with package images, the storage key is built server-side from the slot name, so an
      // upload cannot be steered outside the brand prefix by a crafted filename.
      const stored = await putMedia({ key: brandAssetKey(input.slot, contentType), bytes, contentType });
      await db.saveBrandAsset(input.slot, {
        url: stored.url,
        altEn: input.altEn || null,
        altAr: input.altAr || null,
      });
      resetSiteUrlCache();
      return { url: stored.url };
    }),

  clearBrandAsset: staffProcedure
    .input(z.object({ slot: z.enum(BRAND_ASSET_SLOT_KEYS as [string, ...string[]]) }))
    .mutation(async ({ input }) => {
      // Clearing a slot restores the built-in fallback rather than leaving a dead image.
      const result = await db.saveBrandAsset(input.slot, { url: null });
      resetSiteUrlCache();
      return result;
    }),

  setBrandAssetAlt: staffProcedure
    .input(
      z.object({
        slot: z.enum(BRAND_ASSET_SLOT_KEYS as [string, ...string[]]),
        altEn: z.string().trim().max(240).optional(),
        altAr: z.string().trim().max(240).optional(),
      })
    )
    .mutation(({ input }) =>
      db.saveBrandAsset(input.slot, { altEn: input.altEn || null, altAr: input.altAr || null })
    ),

  // -------------------------------------------------------------------------
  // Enquiries inbox — either staff role. This is the sales team's working queue.
  // -------------------------------------------------------------------------
  enquiries: staffProcedure
    .input(
      z
        .object({
          status: z.enum(enquiryStatuses).optional(),
          limit: z.number().int().min(1).max(1000).optional(),
        })
        .optional()
    )
    .query(({ input }) => db.listEnquiries(input)),

  enquiryCounts: staffProcedure.query(() => db.enquiryStatusCounts()),

  updateEnquiry: staffProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(enquiryStatuses).optional(),
        staffNotes: z.string().max(4000).optional(),
      })
    )
    .mutation(({ ctx, input }) =>
      db.updateEnquiry(
        input.id,
        { status: input.status, staffNotes: input.staffNotes },
        // Attributed to whoever is signed in, so a note has an author.
        ctx.user.id > 0 ? ctx.user.id : undefined
      )
    ),

  // -------------------------------------------------------------------------
  // Staff accounts — administrator only.
  // -------------------------------------------------------------------------
  staff: adminProcedure.query(() => db.listStaffAccounts()),

  createStaff: adminProcedure
    .input(
      z.object({
        email: z.string().trim().email().max(320),
        name: z.string().trim().min(2).max(180),
        role: z.enum(["admin", "editor"]),
        password: passwordSchema,
      })
    )
    .mutation(async ({ input }) => {
      const email = normalizeEmail(input.email);
      const existing = await db.getStaffByEmail(email);
      if (existing) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A staff account already uses that email address.",
        });
      }
      // The openId is random rather than derived from the email: it is the identity the session
      // cookie carries and that enquiry notes are attributed to, so it must survive the address
      // being corrected later.
      const openId = `staff_${randomBytes(16).toString("hex")}`;
      return db.createStaffAccount({
        openId,
        email,
        name: input.name,
        role: input.role,
        passwordHash: await hashAdminPassword(input.password),
        // The administrator who created it knows this password, so the account is asked to replace
        // it on first sign-in.
        mustChangePassword: true,
      });
    }),

  updateStaff: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        role: z.enum(["admin", "editor"]).optional(),
        isActive: z.boolean().optional(),
        name: z.string().trim().min(2).max(180).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const target = await db.getUserById(input.id);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "That staff account no longer exists." });

      const losesAdmin =
        (input.role !== undefined && input.role !== "admin" && target.role === "admin") ||
        (input.isActive === false && target.role === "admin");

      // Locking every administrator out of the site is not recoverable from inside the site. The
      // environment owner login is the way back in, but it depends on ADMIN_PASSWORD_HASH still
      // being set, so this refuses rather than relying on that.
      if (losesAdmin && (await db.activeAdminCount()) <= 1) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This is the only active administrator. Add another administrator first.",
        });
      }

      if (input.isActive === false && target.id === ctx.user.id) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot suspend your own account." });
      }

      return db.updateStaffAccount(input.id, {
        role: input.role,
        isActive: input.isActive,
        name: input.name,
      });
    }),

  /** Set another account's password. The holder is asked to replace it on their next sign-in. */
  resetStaffPassword: adminProcedure
    .input(z.object({ id: z.number().int().positive(), password: passwordSchema }))
    .mutation(async ({ input }) => {
      const target = await db.getUserById(input.id);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "That staff account no longer exists." });
      return db.setStaffPassword(input.id, await hashAdminPassword(input.password), {
        mustChangePassword: true,
      });
    }),

  // -------------------------------------------------------------------------
  // Own password — any signed-in account, including an editor.
  // -------------------------------------------------------------------------
  /**
   * Change your own password.
   *
   * `protectedProcedure` rather than a staff gate: changing your own password is not a staff
   * privilege. The current password is required even for an account flagged `mustChangePassword`,
   * because an unattended signed-in browser must not be enough to take the account over.
   */
  changeOwnPassword: protectedProcedure
    .input(z.object({ currentPassword: z.string().min(1).max(200), newPassword: passwordSchema }))
    .mutation(async ({ ctx, input }) => {
      const account = await db.getUserById(ctx.user.id);
      if (!account) throw new TRPCError({ code: "NOT_FOUND", message: "Your account no longer exists." });

      if (!account.passwordHash) {
        // The environment owner's digest lives in ADMIN_PASSWORD_HASH, which this process cannot
        // rewrite — a container's environment is set by the host. Saying exactly how to change it
        // beats a generic failure the owner cannot act on.
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "This is the owner login from the server configuration. Change it by generating a new hash with `pnpm admin:hash` and updating ADMIN_PASSWORD_HASH where the site is hosted. To use a password you can change here, create a staff account for yourself.",
        });
      }

      if (!(await verifyAdminPassword(input.currentPassword, account.passwordHash))) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Your current password is not correct." });
      }
      if (input.currentPassword === input.newPassword) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "The new password must be different." });
      }

      return db.setStaffPassword(ctx.user.id, await hashAdminPassword(input.newPassword), {
        mustChangePassword: false,
      });
    }),

  /** What the signed-in account is and whether it still owes a password change. */
  me: protectedProcedure.query(async ({ ctx }) => {
    const account = await db.getUserById(ctx.user.id);
    return {
      id: ctx.user.id,
      name: ctx.user.name,
      email: account?.email ?? null,
      role: ctx.user.role,
      mustChangePassword: account?.mustChangePassword ?? false,
      /** True for the environment owner login, which cannot change its password in the admin. */
      isEnvironmentOwner: ctx.user.openId === ENV.ownerOpenId && !account?.passwordHash,
    };
  }),
});

/**
 * The admin contract: who may do what, and what the public is allowed to see.
 *
 * Two things are checked, and both are load-bearing.
 *
 * **The role split.** Adding a second staff role is only an improvement if an editor genuinely
 * cannot do the administrator-only things. `staffProcedure` covers content; `adminProcedure` covers
 * site settings, staff accounts and the legal review. If an editor could reach the settings they
 * could change the published licence number and the address the business claims — which is the one
 * thing the role separation exists to prevent.
 *
 * **The public settings allowlist.** `getPublicSettings` returns the whole row, which now holds the
 * staff notification mailbox and the site URL. `travel.settings` must narrow it, or those are
 * handed to every visitor who opens the network tab.
 */
import { describe, expect, it, vi } from "vitest";
import { NOT_ADMIN_ERR_MSG } from "@shared/const";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

const SETTINGS_ROW = {
  id: 1,
  primaryPhone: "01000000000",
  secondaryPhone: null,
  whatsappNumber: "01000000001",
  supportPhone: null,
  email: "hello@travelcorner.example",
  officeAddressEn: "12 Example Street",
  officeAddressAr: "١٢ شارع المثال",
  googleMapsUrl: "https://maps.example/tc",
  facebookUrl: "https://facebook.example/tc",
  instagramUrl: null,
  tiktokUrl: null,
  businessHoursEn: "Sunday to Thursday",
  businessHoursAr: "الأحد إلى الخميس",
  licenseNumber: "TR-12345",
  licenseAuthorityEn: "Tourism authority",
  licenseAuthorityAr: null,
  legalNameEn: "Travel Corner for Tourism",
  legalNameAr: null,
  // Operational: must never reach a public response.
  siteUrl: "https://travelcorner.example",
  notificationEmail: "sales-inbox@travelcorner.example",
  legalReviewedAt: null,
  legalReviewedBy: null,
  updatedAt: new Date("2026-11-01T00:00:00.000Z"),
};

const getPublicSettings = vi.fn(async () => SETTINGS_ROW as unknown);
const getAdminSettings = vi.fn(async () => SETTINGS_ROW as unknown);
const saveSiteSettings = vi.fn(async () => ({ id: 1 }));
const listAdminReviews = vi.fn(async () => [] as unknown[]);
const listPublicReviews = vi.fn(async () => [] as unknown[]);
const listBrandAssets = vi.fn(async () => [] as unknown[]);
const listEnquiries = vi.fn(async () => [] as unknown[]);
const enquiryStatusCounts = vi.fn(async () => ({ new: 0, contacted: 0, qualified: 0, closed: 0 }));
const updateEnquiry = vi.fn(async () => ({ success: true }));
const listStaffAccounts = vi.fn(async () => [] as unknown[]);
const getStaffByEmail = vi.fn(async () => undefined as unknown);
const getUserById = vi.fn(async () => undefined as unknown);
const createStaffAccount = vi.fn(async () => ({ id: 9 }));
const updateStaffAccount = vi.fn(async () => ({ success: true }));
const setStaffPassword = vi.fn(async () => ({ success: true }));
const activeAdminCount = vi.fn(async () => 2);
const saveReview = vi.fn(async () => ({ id: 1 }));

vi.mock("./db", () => ({
  getPublicSettings: (...a: unknown[]) => getPublicSettings(...(a as [])),
  getAdminSettings: (...a: unknown[]) => getAdminSettings(...(a as [])),
  saveSiteSettings: (...a: unknown[]) => saveSiteSettings(...(a as [])),
  listAdminReviews: (...a: unknown[]) => listAdminReviews(...(a as [])),
  listPublicReviews: (...a: unknown[]) => listPublicReviews(...(a as [])),
  listBrandAssets: (...a: unknown[]) => listBrandAssets(...(a as [])),
  saveBrandAsset: vi.fn(async () => ({ slot: "logo" })),
  listEnquiries: (...a: unknown[]) => listEnquiries(...(a as [])),
  enquiryStatusCounts: (...a: unknown[]) => enquiryStatusCounts(...(a as [])),
  updateEnquiry: (...a: unknown[]) => updateEnquiry(...(a as [])),
  listStaffAccounts: (...a: unknown[]) => listStaffAccounts(...(a as [])),
  getStaffByEmail: (...a: unknown[]) => getStaffByEmail(...(a as [])),
  getUserById: (...a: unknown[]) => getUserById(...(a as [])),
  createStaffAccount: (...a: unknown[]) => createStaffAccount(...(a as [])),
  updateStaffAccount: (...a: unknown[]) => updateStaffAccount(...(a as [])),
  setStaffPassword: (...a: unknown[]) => setStaffPassword(...(a as [])),
  activeAdminCount: (...a: unknown[]) => activeAdminCount(...(a as [])),
  saveReview: (...a: unknown[]) => saveReview(...(a as [])),
  deleteReview: vi.fn(async () => ({ success: true })),
  createEnquiry: vi.fn(async () => ({ id: 1 })),
  recordEnquiryNotification: vi.fn(async () => undefined),
  getPublicCampaigns: vi.fn(async () => []),
  getPublicOfferBySlug: vi.fn(async () => undefined),
  getPublicUmrahProgramBySlug: vi.fn(async () => undefined),
  listAdminOffers: vi.fn(async () => []),
  listAdminUmrahPrograms: vi.fn(async () => []),
  listPublicOffers: vi.fn(async () => []),
  listPublicUmrahPrograms: vi.fn(async () => []),
  listSitemapRecords: vi.fn(async () => ({ offers: [], programs: [] })),
  replaceOfferRates: vi.fn(),
  replaceUmrahRates: vi.fn(),
  saveAdminOffer: vi.fn(),
  saveAdminUmrahProgram: vi.fn(),
  updateOfferMedia: vi.fn(),
  updateOfferStatus: vi.fn(),
  updateUmrahStatus: vi.fn(),
}));

import { appRouter } from "./routers";

function user(role: User["role"], overrides: Partial<User> = {}): User {
  return {
    id: 5,
    openId: `open-${role}`,
    name: `${role} user`,
    email: `${role}@example.com`,
    loginMethod: "password",
    role,
    passwordHash: null,
    mustChangePassword: false,
    passwordChangedAt: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
}

function context(role: User["role"] | null): TrpcContext {
  return {
    user: role === null ? null : user(role),
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const caller = (role: User["role"] | null) => appRouter.createCaller(context(role));

const VALID_SETTINGS = {
  primaryPhone: "01000000000",
  licenseNumber: "TR-999",
};

describe("public settings", () => {
  it("never returns the staff notification address or the site URL", async () => {
    const settings = await caller(null).travel.settings();

    // These are operational. Returning them hands a staff mailbox to every visitor.
    expect(settings).not.toHaveProperty("notificationEmail");
    expect(settings).not.toHaveProperty("siteUrl");
    expect(JSON.stringify(settings)).not.toContain("sales-inbox@travelcorner.example");
    expect(JSON.stringify(settings)).not.toContain("travelcorner.example/");
  });

  it("returns the fields the public pages display", async () => {
    const settings = await caller(null).travel.settings();

    expect(settings).toMatchObject({
      primaryPhone: "01000000000",
      whatsappNumber: "01000000001",
      email: "hello@travelcorner.example",
      licenseNumber: "TR-12345",
      legalNameEn: "Travel Corner for Tourism",
    });
  });

  it("normalises a field containing only whitespace to null", async () => {
    getPublicSettings.mockResolvedValueOnce({ ...SETTINGS_ROW, licenseNumber: "   " });
    const settings = await caller(null).travel.settings();
    // So the client has one test for "not filled in" rather than two.
    expect(settings?.licenseNumber).toBeNull();
  });

  it("returns null rather than undefined when there is no settings row", async () => {
    getPublicSettings.mockResolvedValueOnce(null);
    await expect(caller(null).travel.settings()).resolves.toBeNull();
  });
});

describe("content procedures", () => {
  it("admit an editor", async () => {
    await expect(caller("editor").admin.reviews()).resolves.toEqual([]);
    await expect(caller("editor").admin.enquiries()).resolves.toEqual([]);
    await expect(caller("editor").admin.brandAssets()).resolves.toEqual([]);
    await expect(caller("editor").admin.enquiryCounts()).resolves.toMatchObject({ new: 0 });
  });

  it("admit an administrator", async () => {
    await expect(caller("admin").admin.reviews()).resolves.toEqual([]);
    await expect(caller("admin").admin.enquiries()).resolves.toEqual([]);
  });

  it("refuse an ordinary signed-in user and an anonymous caller", async () => {
    for (const role of ["user", null] as const) {
      await expect(caller(role).admin.reviews()).rejects.toThrow(NOT_ADMIN_ERR_MSG);
      await expect(caller(role).admin.enquiries()).rejects.toThrow(NOT_ADMIN_ERR_MSG);
      await expect(caller(role).admin.brandAssets()).rejects.toThrow(NOT_ADMIN_ERR_MSG);
      await expect(
        caller(role).admin.updateEnquiry({ id: 1, status: "contacted" })
      ).rejects.toThrow(NOT_ADMIN_ERR_MSG);
    }
  });

  it("attribute an enquiry note to whoever is signed in", async () => {
    await caller("editor").admin.updateEnquiry({ id: 3, staffNotes: "Called, will call back Tuesday." });
    expect(updateEnquiry).toHaveBeenCalledWith(3, { status: undefined, staffNotes: "Called, will call back Tuesday." }, 5);
  });
});

describe("administrator-only procedures", () => {
  it("refuse an editor", async () => {
    // The whole point of the second role: an editor manages content, not the business's claims
    // about itself or who else can sign in.
    await expect(caller("editor").admin.settings()).rejects.toThrow(NOT_ADMIN_ERR_MSG);
    await expect(caller("editor").admin.saveSettings(VALID_SETTINGS)).rejects.toThrow(NOT_ADMIN_ERR_MSG);
    await expect(caller("editor").admin.staff()).rejects.toThrow(NOT_ADMIN_ERR_MSG);
    await expect(
      caller("editor").admin.createStaff({
        email: "new@example.com",
        name: "New Person",
        role: "admin",
        password: "a-long-enough-password",
      })
    ).rejects.toThrow(NOT_ADMIN_ERR_MSG);
    await expect(
      caller("editor").admin.markLegalReviewed({ reviewedBy: "A Firm", reviewed: true })
    ).rejects.toThrow(NOT_ADMIN_ERR_MSG);
    await expect(
      caller("editor").admin.resetStaffPassword({ id: 1, password: "a-long-enough-password" })
    ).rejects.toThrow(NOT_ADMIN_ERR_MSG);
  });

  it("admit an administrator", async () => {
    await expect(caller("admin").admin.settings()).resolves.toMatchObject({ licenseNumber: "TR-12345" });
    await expect(caller("admin").admin.saveSettings(VALID_SETTINGS)).resolves.toMatchObject({ id: 1 });
    await expect(caller("admin").admin.staff()).resolves.toEqual([]);
  });

  it("refuse a site URL that is not a full URL", async () => {
    // Stored and then silently ignored, it would disable the canonical tags and the sitemap with
    // no sign that anything was wrong.
    await expect(
      caller("admin").admin.saveSettings({ ...VALID_SETTINGS, siteUrl: "travelcorner.example" })
    ).rejects.toThrow(/full URL/);
  });

  it("store a site URL reduced to its origin", async () => {
    saveSiteSettings.mockClear();
    await caller("admin").admin.saveSettings({ ...VALID_SETTINGS, siteUrl: "https://travelcorner.example/en?x=1" });
    expect(saveSiteSettings.mock.calls[0]![0]).toMatchObject({ siteUrl: "https://travelcorner.example" });
  });

  it("treat a blank field as clearing it, not as the string ''", async () => {
    saveSiteSettings.mockClear();
    await caller("admin").admin.saveSettings({ ...VALID_SETTINGS, licenseNumber: "", email: "" });
    const patch = saveSiteSettings.mock.calls[0]![0] as Record<string, unknown>;
    // Null is what the public view tests for; "" would render as an empty block.
    expect(patch.licenseNumber).toBeNull();
    expect(patch.email).toBeNull();
  });
});

describe("staff accounts", () => {
  it("refuse a duplicate email address", async () => {
    getStaffByEmail.mockResolvedValueOnce({ id: 2, email: "taken@example.com" });
    await expect(
      caller("admin").admin.createStaff({
        email: "Taken@Example.com",
        name: "Someone",
        role: "editor",
        password: "a-long-enough-password",
      })
    ).rejects.toThrow(/already uses that email/);
  });

  it("normalise the email and require a password change on first sign-in", async () => {
    getStaffByEmail.mockResolvedValueOnce(undefined);
    createStaffAccount.mockClear();
    await caller("admin").admin.createStaff({
      email: "  New.Person@Example.COM ",
      name: "New Person",
      role: "editor",
      password: "a-long-enough-password",
    });

    const input = createStaffAccount.mock.calls[0]![0] as Record<string, unknown>;
    expect(input.email).toBe("new.person@example.com");
    expect(input.mustChangePassword).toBe(true);
    // The openId is random, not derived from the address, so correcting the address later does not
    // orphan the session and the enquiry notes.
    expect(String(input.openId)).toMatch(/^staff_[0-9a-f]{32}$/);
    expect(String(input.openId)).not.toContain("new.person");
    expect(String(input.passwordHash)).toMatch(/^scrypt\$/);
  });

  it("refuse a password shorter than the floor", async () => {
    await expect(
      caller("admin").admin.createStaff({
        email: "short@example.com",
        name: "Short Password",
        role: "editor",
        password: "too-short",
      })
    ).rejects.toThrow();
  });

  it("refuse to remove the last active administrator", async () => {
    // Locking every administrator out is not recoverable from inside the site.
    getUserById.mockResolvedValue(user("admin", { id: 7 }));
    activeAdminCount.mockResolvedValueOnce(1);
    await expect(caller("admin").admin.updateStaff({ id: 7, role: "editor" })).rejects.toThrow(
      /only active administrator/
    );

    activeAdminCount.mockResolvedValueOnce(1);
    await expect(caller("admin").admin.updateStaff({ id: 7, isActive: false })).rejects.toThrow(
      /only active administrator/
    );
  });

  it("allow demoting an administrator while another remains", async () => {
    getUserById.mockResolvedValue(user("admin", { id: 7 }));
    activeAdminCount.mockResolvedValueOnce(2);
    await expect(caller("admin").admin.updateStaff({ id: 7, role: "editor" })).resolves.toMatchObject({
      success: true,
    });
  });

  it("refuse to suspend your own account", async () => {
    getUserById.mockResolvedValue(user("admin", { id: 5 }));
    activeAdminCount.mockResolvedValue(3);
    await expect(caller("admin").admin.updateStaff({ id: 5, isActive: false })).rejects.toThrow(
      /your own account/i
    );
  });
});

describe("changing your own password", () => {
  it("is available to an editor, not just an administrator", async () => {
    const { hashAdminPassword } = await import("./_core/passwordHash");
    getUserById.mockResolvedValue(
      user("editor", { id: 5, passwordHash: await hashAdminPassword("the current password") })
    );

    await expect(
      caller("editor").admin.changeOwnPassword({
        currentPassword: "the current password",
        newPassword: "a brand new password",
      })
    ).resolves.toMatchObject({ success: true });
  });

  it("requires the current password even when a change is already due", async () => {
    const { hashAdminPassword } = await import("./_core/passwordHash");
    getUserById.mockResolvedValue(
      user("editor", {
        id: 5,
        mustChangePassword: true,
        passwordHash: await hashAdminPassword("the current password"),
      })
    );

    // An unattended signed-in browser must not be enough to take an account over.
    await expect(
      caller("editor").admin.changeOwnPassword({
        currentPassword: "a guess",
        newPassword: "a brand new password",
      })
    ).rejects.toThrow(/current password is not correct/);
  });

  it("refuses to reuse the same password", async () => {
    const { hashAdminPassword } = await import("./_core/passwordHash");
    getUserById.mockResolvedValue(user("editor", { id: 5, passwordHash: await hashAdminPassword("the same password") }));

    await expect(
      caller("editor").admin.changeOwnPassword({
        currentPassword: "the same password",
        newPassword: "the same password",
      })
    ).rejects.toThrow(/must be different/);
  });

  it("explains how to change the environment owner's password instead of failing opaquely", async () => {
    // That digest lives in ADMIN_PASSWORD_HASH, which this process cannot rewrite.
    getUserById.mockResolvedValue(user("admin", { id: 5, passwordHash: null }));

    await expect(
      caller("admin").admin.changeOwnPassword({
        currentPassword: "anything",
        newPassword: "a brand new password",
      })
    ).rejects.toThrow(/pnpm admin:hash/);
  });

  it("refuses an anonymous caller", async () => {
    await expect(
      caller(null).admin.changeOwnPassword({ currentPassword: "a", newPassword: "a brand new password" })
    ).rejects.toThrow();
  });
});

describe("reviews", () => {
  it("refuse a review with no text in either language", async () => {
    // It would render as an empty quotation mark on the public page.
    await expect(
      caller("editor").admin.saveReview({ authorName: "Mona", isPublished: true })
    ).rejects.toThrow(/English, in Arabic, or in both/);
  });

  it("accept a review in one language only", async () => {
    await expect(
      caller("editor").admin.saveReview({ authorName: "Mona", bodyAr: "كانت رحلة منظمة.", isPublished: true })
    ).resolves.toMatchObject({ id: 1 });
  });

  it("are empty on the public route until one is published", async () => {
    await expect(caller(null).travel.reviews()).resolves.toEqual([]);
  });
});

describe("brand images", () => {
  it("are readable by the public, keyed by slot", async () => {
    listBrandAssets.mockResolvedValueOnce([
      { slot: "logo", url: "/media/brand/logo/1.png", altEn: "Logo", altAr: null },
      // A row still pointing at the retired storage must come back as null, not as a 404.
      { slot: "hero", url: "/manus-storage/travel-corner-hero_7b834ed9.jpg", altEn: null, altAr: null },
    ]);

    const assets = await caller(null).travel.brandAssets();
    expect(assets.logo?.url).toBe("/media/brand/logo/1.png");
    expect(assets.hero?.url).toBeNull();
  });

  it("refuse an unknown slot", async () => {
    await expect(caller("editor").admin.clearBrandAsset({ slot: "not-a-slot" })).rejects.toThrow();
  });
});

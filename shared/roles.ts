/**
 * Who may do what in the admin area.
 *
 * Two staff roles, because one password shared by everyone who touches the site is the problem this
 * replaces:
 *
 *   - **editor** — day-to-day content. Hotel packages, Umrah programmes, prices, images, reviews and
 *     the enquiries inbox. This is what a member of the sales team needs, and nothing more.
 *   - **admin** — all of the above, plus the things that change who can get in and what the business
 *     claims about itself: staff accounts, site settings (including the licence number and the
 *     notification address) and signing off the legal pages.
 *
 * The split is enforced on the server, in `staffProcedure` and `adminProcedure`. The helpers here
 * are shared so the dashboard hides what a signed-in editor cannot do rather than letting them
 * discover it as a refused request — but hiding a control is presentation, never the protection.
 */

export type Role = "user" | "editor" | "admin";

/** Roles that may reach the admin area at all. */
export const STAFF_ROLES: readonly Role[] = ["editor", "admin"];

export type StaffRole = "editor" | "admin";

export function isStaffRole(value: unknown): value is StaffRole {
  return value === "editor" || value === "admin";
}

type HasRole = { role?: string | null } | null | undefined;

/** May sign in to the admin area and manage content. */
export function canManageTravelContent(user: HasRole): boolean {
  return isStaffRole(user?.role);
}

/** May change site settings, staff accounts and the legal review state. */
export function canManageSettings(user: HasRole): boolean {
  return user?.role === "admin";
}

/** May create, suspend and re-role other staff accounts. */
export function canManageStaff(user: HasRole): boolean {
  return user?.role === "admin";
}

/** Human-readable role names for the admin UI. */
export const ROLE_LABELS: Record<StaffRole, { en: string; ar: string }> = {
  admin: { en: "Administrator", ar: "مدير" },
  editor: { en: "Editor", ar: "محرر" },
};

export const ROLE_DESCRIPTIONS: Record<StaffRole, { en: string; ar: string }> = {
  admin: {
    en: "Everything an editor can do, plus staff accounts, site settings and the legal review.",
    ar: "كل ما يستطيع المحرر فعله، إضافة إلى حسابات الفريق وإعدادات الموقع ومراجعة الصفحات القانونية.",
  },
  editor: {
    en: "Hotel packages, Umrah programmes, prices, images, reviews and the enquiries inbox.",
    ar: "عروض الفنادق وبرامج العمرة والأسعار والصور والتقييمات وصندوق الاستفسارات.",
  },
};

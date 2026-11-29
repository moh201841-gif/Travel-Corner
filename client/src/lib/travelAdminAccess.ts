/**
 * Travel Corner CMS route gate.
 *
 * Re-exported from the shared role module so the client and the server cannot disagree about who
 * counts as staff. The server's `staffProcedure` and `adminProcedure` are the actual protection;
 * these helpers only decide what the dashboard bothers to render.
 */
export { canManageSettings, canManageStaff, canManageTravelContent } from "@shared/roles";

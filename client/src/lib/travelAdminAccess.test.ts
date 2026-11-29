/** Route-gate checks keep the public admin path separate from the role-protected CMS workspace. */
import { describe, expect, it } from "vitest";
import { canManageSettings, canManageStaff, canManageTravelContent } from "./travelAdminAccess";

describe("Travel Corner admin route gate", () => {
  it("admits both staff roles to the content workspace", () => {
    expect(canManageTravelContent({ role: "admin" })).toBe(true);
    expect(canManageTravelContent({ role: "editor" })).toBe(true);
  });

  it("keeps everyone else out", () => {
    expect(canManageTravelContent({ role: "user" })).toBe(false);
    expect(canManageTravelContent({ role: "" })).toBe(false);
    expect(canManageTravelContent({})).toBe(false);
    expect(canManageTravelContent(null)).toBe(false);
    expect(canManageTravelContent(undefined)).toBe(false);
  });

  it("reserves settings and staff administration for an administrator", () => {
    // An editor manages content. Letting one change the licence number, the notification address or
    // another account's role would make the two roles the same thing.
    expect(canManageSettings({ role: "admin" })).toBe(true);
    expect(canManageSettings({ role: "editor" })).toBe(false);
    expect(canManageStaff({ role: "admin" })).toBe(true);
    expect(canManageStaff({ role: "editor" })).toBe(false);
    expect(canManageStaff({ role: "user" })).toBe(false);
    expect(canManageStaff(null)).toBe(false);
  });
});

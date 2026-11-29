/**
 * Travel Corner — the nine brand images the retired Manus storage used to serve.
 *
 * The site used to reference them by URL (`/manus-storage/travel-corner-hero_7b834ed9.jpg` and
 * eight more). That storage is gone, so every one of those URLs returned 404: the logo in the
 * header, the browser icon, the homepage hero and six editorial photographs, requested on every
 * page load.
 *
 * They are now *upload slots* (`shared/brandAssets.ts`). Each slot records the Manus filename it
 * replaces — so the owner can recognise which of their own files to upload — and the site renders a
 * typographic wordmark or a plain brand panel until a slot is filled.
 *
 * This file pins that arrangement in both directions:
 *
 *   1. No source file may reference the dead storage again. A reintroduced `/manus-storage/` URL in
 *      the client is a 404 on a customer's screen, and this is the only thing that would catch it.
 *   2. All nine images stay accounted for. Dropping one from the slot list would quietly remove the
 *      owner's only record of what is missing.
 */
import { readFileSync } from "node:fs";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_ASSET_SLOTS, isBrandAssetSlot, resolveBrandAssetUrl } from "@shared/brandAssets";
import { LEGACY_MEDIA_ROUTE_PREFIX, isValidStorageKey } from "./_core/mediaStorage";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");

/**
 * The complete set of objects that were served by Manus storage. The owner uploads a replacement
 * for each through the admin; nothing in the codebase points at these paths any more.
 */
const ASSETS_TO_RECOVER = [
  "travel-corner-dubai_9f765ca5.jpg",
  "travel-corner-hero_7b834ed9.jpg",
  "travel-corner-hurghada-editorial_79677206.jpg",
  "travel-corner-maldives_08394876.jpg",
  "travel-corner-mark_68e5868a.png",
  "travel-corner-official-logo_25ee64eb.jpg",
  "travel-corner-paris-alps_6e640794.jpg",
  "travel-corner-sharm-editorial_a1a4794f.jpg",
  "travel-corner-umrah-editorial_32b3518d.jpg",
] as const;

/** Every client source file, so a reintroduced reference anywhere is caught. */
function clientSourceFiles(): string[] {
  const files: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
        continue;
      }
      if (/\.(tsx?|css|html)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) files.push(full);
    }
  };
  walk(path.join(REPO_ROOT, "client"));
  return files;
}

/** `/manus-storage/...` keys referenced by the client, excluding explanatory comments. */
function referencedKeys(): Array<{ file: string; key: string }> {
  const pattern = new RegExp(`${LEGACY_MEDIA_ROUTE_PREFIX}([A-Za-z0-9._/-]+)`, "g");
  const found: Array<{ file: string; key: string }> = [];

  for (const file of clientSourceFiles()) {
    const contents = readFileSync(file, "utf8");
    for (const [, key] of contents.matchAll(pattern)) {
      // A bare `/manus-storage/` with nothing after it is prose about the old paths, not a use.
      if (key && key !== "..." && !key.startsWith(".")) {
        found.push({ file: path.relative(REPO_ROOT, file), key });
      }
    }
  }
  return found;
}

describe("the retired Manus storage", () => {
  it("is referenced by no client source file", () => {
    // Fails with the offending file and key named, because "a 404 somewhere in the client" is not
    // something anybody finds by reading.
    expect(referencedKeys()).toEqual([]);
  });

  it("reads real files, so the check above cannot pass on an empty sweep", () => {
    const files = clientSourceFiles();

    expect(files.length).toBeGreaterThan(10);
    expect(files.some((file) => file.endsWith("index.html"))).toBe(true);
    expect(files.some((file) => file.endsWith(path.join("data", "travelData.ts")))).toBe(true);
  });

  it("still accounts for all nine images as upload slots", () => {
    // The slot list is the owner's record of what has to be re-uploaded. Each legacy filename must
    // appear against exactly one slot, so none can be lost by an edit to that file.
    const recorded = BRAND_ASSET_SLOTS.map((slot) => slot.legacyUrl.split("/").pop()!);

    for (const asset of ASSETS_TO_RECOVER) {
      expect(recorded, `${asset} is no longer recorded against any upload slot`).toContain(asset);
    }
    expect(new Set(recorded).size).toBe(ASSETS_TO_RECOVER.length);
  });

  it("gives every slot a label and guidance in both languages", () => {
    // The admin shows these; an empty one would be an unlabelled upload box.
    for (const slot of BRAND_ASSET_SLOTS) {
      expect(slot.labelEn.length, slot.slot).toBeGreaterThan(2);
      expect(slot.labelAr.length, slot.slot).toBeGreaterThan(2);
      expect(slot.guidanceEn.length, slot.slot).toBeGreaterThan(20);
      expect(slot.guidanceAr.length, slot.slot).toBeGreaterThan(20);
      expect(isBrandAssetSlot(slot.slot)).toBe(true);
    }
  });

  it("treats a stored Manus URL as empty, so an old database row cannot restore a 404", () => {
    // A brandAssets row written before the move, or restored from an old dump, would otherwise put
    // the dead URL straight back into the page.
    for (const asset of ASSETS_TO_RECOVER) {
      expect(resolveBrandAssetUrl(`${LEGACY_MEDIA_ROUTE_PREFIX}${asset}`)).toBeNull();
    }
    expect(resolveBrandAssetUrl("/media/travel-corner/brand/logo/1700000000000.png")).toBe(
      "/media/travel-corner/brand/logo/1700000000000.png"
    );
    expect(resolveBrandAssetUrl("")).toBeNull();
    expect(resolveBrandAssetUrl("   ")).toBeNull();
    expect(resolveBrandAssetUrl(null)).toBeNull();
  });

  it("has no copy of the originals in the repository, which is why they must be recovered", () => {
    for (const key of ASSETS_TO_RECOVER) {
      expect(() => readFileSync(path.join(REPO_ROOT, "client", "public", key))).toThrow();
    }
  });

  it("can accept the recovered files under keys the storage layer allows", () => {
    // The owner may also upload them under the legacy keys through the compatibility route, so
    // those keys have to remain valid for the storage layer.
    for (const key of ASSETS_TO_RECOVER) {
      expect(isValidStorageKey(key), `${key} would be rejected by the storage layer`).toBe(true);
    }
  });

  it("ships a fallback for the two slots the served HTML links to", () => {
    // index.html links /brand/mark.svg, and the default social image is /brand/social-card.svg.
    // Both must exist as real files or the page has a broken icon before the app even boots.
    for (const file of ["mark.svg", "social-card.svg"]) {
      expect(() => readFileSync(path.join(REPO_ROOT, "client", "public", "brand", file))).not.toThrow();
    }
  });
});

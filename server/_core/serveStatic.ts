/**
 * Static file serving for production, with per-route page tags written into the HTML.
 *
 * Moved out of ./vite.ts so the production entry point never reaches that module. ./vite.ts imports
 * `vite` and vite.config.ts (and through it the dev-only plugins), and those are static ESM imports,
 * so merely importing it made the built server require five devDependencies at startup. Keeping
 * serveStatic here — on express, fs, path and the SEO helpers — lets the production server run from
 * a production-only dependency install. The development path imports ./vite dynamically instead.
 *
 * The fall-through handler no longer sends index.html as a file. It reads the document, asks
 * seoRoutes for the title, description, canonical URL and hreflang set belonging to the requested
 * route, and sends the result. Without this the app is a single page that ships one title and one
 * canonical URL for every route: a crawler sees the homepage everywhere, and a link shared on
 * WhatsApp or Facebook previews as the homepage no matter which hotel it points at.
 */
import express, { type Express, type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import * as db from "../db";
import {
  headForRoute,
  injectHead,
  resolveBrandAssets,
  resolveSiteUrl,
  resolveRoute,
  buildOrganizationJsonLd,
} from "./seoRoutes";

/** Cache the document so a page view is not a disk read; it only changes on redeploy. */
let documentCache: { path: string; html: string } | null = null;

function readDocument(indexPath: string): string | null {
  if (documentCache?.path === indexPath) return documentCache.html;
  try {
    const html = fs.readFileSync(indexPath, "utf8");
    documentCache = { path: indexPath, html };
    return html;
  } catch (error) {
    console.error(`[Static] could not read ${indexPath}:`, error);
    return null;
  }
}

/** Test-only: forget the cached document. */
export function resetDocumentCache(): void {
  documentCache = null;
}

/**
 * Build the HTML for one request.
 *
 * Exported so the development server can serve the same tags: otherwise a problem with them would
 * only ever appear in production, where it is hardest to notice.
 */
export async function renderDocument(html: string, pathname: string): Promise<string> {
  const route = resolveRoute(pathname);
  try {
    const [siteUrl, brand] = await Promise.all([resolveSiteUrl(), resolveBrandAssets()]);
    const head = await headForRoute(route, siteUrl, brand);
    if (!head) return html;
    const settings = route.kind === "noindex" ? null : await db.getPublicSettings().catch(() => null);
    const organization =
      route.kind === "noindex" ? undefined : buildOrganizationJsonLd(siteUrl, settings, brand, head.lang);
    return injectHead(html, head, brand, organization);
  } catch (error) {
    // The page matters more than its tags: a failure here serves the shipped defaults, which are a
    // complete and valid set, rather than a 500.
    console.error(`[SEO] could not build the page tags for ${pathname}:`, error);
    return html;
  }
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  // `index: false` so a request for "/" reaches the handler below instead of being answered with
  // the untouched index.html by the static middleware.
  app.use(express.static(distPath, { index: false }));

  app.use("*", async (req: Request, res: Response) => {
    const indexPath = path.resolve(distPath, "index.html");
    const html = readDocument(indexPath);
    if (html === null) {
      res.status(500).type("text/plain").send("The site is not built.\n");
      return;
    }
    const rendered = await renderDocument(html, req.originalUrl ?? "/");
    // The document now varies by route and by database content, so it must not be cached as though
    // it were a static file. The hashed asset bundles it links to are still cached normally.
    res
      .status(200)
      .set("Cache-Control", "no-cache")
      .type("html")
      .send(rendered);
  });
}

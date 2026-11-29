import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";
import { hasUnresolvedAnalyticsPlaceholder, stripUnconfiguredAnalytics } from "./shared/analyticsHtml";

/**
 * Drop the optional analytics tag when its variables are not set.
 *
 * Runs after Vite's own `%VAR%` substitution, so a placeholder that is still present was never
 * configured. Setting VITE_ANALYTICS_ENDPOINT and VITE_ANALYTICS_WEBSITE_ID leaves nothing to
 * match, and the tag ships as before.
 */
function vitePluginStripUnconfiguredAnalytics(): Plugin {
  return {
    name: "travel-corner-strip-unconfigured-analytics",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        if (!hasUnresolvedAnalyticsPlaceholder(html)) return html;
        console.log("[analytics] not configured; removing the analytics tag from index.html");
        return stripUnconfiguredAnalytics(html);
      },
    },
  };
}

const plugins = [
  react(),
  tailwindcss(),
  jsxLocPlugin(),
  vitePluginManusRuntime(),
  vitePluginStripUnconfiguredAnalytics(),
];

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    host: true,
    allowedHosts: ["localhost", "127.0.0.1"],
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});

import { defineConfig } from "vitest/config";
import path from "path";

const templateRoot = path.resolve(import.meta.dirname);

export default defineConfig({
  root: templateRoot,
  resolve: {
    alias: {
      "@": path.resolve(templateRoot, "client", "src"),
      "@shared": path.resolve(templateRoot, "shared"),
      "@assets": path.resolve(templateRoot, "attached_assets"),
    },
  },
  // tsconfig sets jsx: "preserve" for the Vite build, which uses @vitejs/plugin-react. Vitest
  // transforms with esbuild instead, so it needs to be told to use the automatic JSX runtime —
  // otherwise JSX in components and tests compiles to a bare React.createElement reference.
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: [
      "server/**/*.test.ts",
      "server/**/*.spec.ts",
      "client/**/*.test.ts",
      "client/**/*.test.tsx",
      "client/**/*.spec.ts",
      // shared/ holds logic both ends depend on — page metadata, the legal and FAQ copy, the brand
      // slots. It was not covered by any pattern, so a test file placed beside that code was
      // silently never run.
      "shared/**/*.test.ts",
    ],
  },
});

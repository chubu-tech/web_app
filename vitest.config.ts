import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Only what the suite needs beyond Vitest's defaults.
 *
 * - **`@/` resolves like `tsconfig.json`'s `paths`.** Until components were tested this was
 *   never needed: every `lib/` test imports its subject relatively. A component imports
 *   `@/components/ui/...`, and without the alias Vite cannot find it.
 * - **The automatic JSX runtime**, matching `"jsx": "react-jsx"`, so a `.test.tsx` can render
 *   with `react-dom/server` without importing React.
 *
 * The environment stays `node`. Component tests render to a string with
 * `renderToStaticMarkup` and drive behaviour through the plain functions the components are
 * built on — no DOM library was added for them.
 */
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname) },
  },
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
  },
});

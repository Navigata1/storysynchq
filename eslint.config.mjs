import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vision Reel reference material (static mockups + render tooling), not app code.
    "docs/vision/**",
    // Launch pages: plain scripts for the browser, one of them generated. Not app code.
    "docs/launch/**",
  ]),
]);

export default eslintConfig;

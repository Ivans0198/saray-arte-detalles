import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    // .claude/worktrees y .factory traen copias del repo de otros tickets.
    ignores: [
      ".claude/",
      ".factory/",
      ".specify/",
      ".react-router/",
      ".wrangler/",
      "build/",
      "docs/",
      "playwright-report/",
      "test-results/",
      "worker-configuration.d.ts",
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ["scripts/**/*.mjs", "app/lib/password.js"],
    languageOptions: {
      globals: {
        crypto: "readonly",
        TextEncoder: "readonly",
        process: "readonly",
        console: "readonly",
      },
    },
  },
);

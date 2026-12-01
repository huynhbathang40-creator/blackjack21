import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

/** Module boundaries (docs/architecture/overview.md §3). Patterns cover alias and relative imports. */
const folder = (name) => [`@/${name}`, `@/${name}/*`, `**/${name}`, `**/${name}/*`];
const boundary = (files, forbidden, message) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [{ group: forbidden.flatMap(folder), message }],
        paths: [{ name: "react", message }, { name: "react-dom", message }],
      },
    ],
  },
});

export default tseslint.config(
  { ignores: ["dist", "coverage", "playwright-report", "test-results", "node_modules"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: { ecmaVersion: 2022, globals: { ...globals.browser, ...globals.node } },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: "Math.random is banned: use a seeded mulberry32 or crypto.getRandomValues." },
      ],
    },
  },
  boundary(
    ["src/engine/**"],
    ["shoe", "strategy", "counting", "sim", "ui", "data", "lib"],
    "engine/ is pure TS and imports nothing outside engine/.",
  ),
  boundary(["src/shoe/**"], ["strategy", "counting", "sim", "ui"], "shoe/ may import engine/ only."),
  boundary(["src/strategy/**"], ["shoe", "counting", "sim", "ui"], "strategy/ may import engine/ and data/ only."),
  boundary(["src/counting/**"], ["shoe", "strategy", "sim", "ui"], "counting/ may import engine/ and data/ only."),
  {
    files: ["src/sim/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: folder("ui"), message: "sim/ must not import ui/." },
            {
              group: ["**/shoe/ApiShoe", "**/shoe/apiClient", "**/shoe/FallbackShoe", "**/shoe/createShoe", "**/shoe/index"],
              message: "sim/ uses LocalShoe only (no network).",
            },
          ],
          paths: [
            { name: "react", message: "sim/ has no React." },
            { name: "../shoe", message: "sim/ imports LocalShoe directly, not the shoe barrel (which includes ApiShoe)." },
          ],
        },
      ],
      "no-restricted-globals": ["error", { name: "fetch", message: "sim/ never calls the network." }],
    },
  },
);

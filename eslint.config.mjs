import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

// The module boundaries described in "docs/Repo Organisation & Separation of Concerns.md".
const relativeImportAcrossModules = {
  regex:
    "^(\\.\\./)+(app|client|server|shared-types|server-communications|client-communications|game)/",
  message: "Use @/ to import from another module. Relative paths are for files in the same module.",
};

function restrictImports(files, ...patterns) {
  return { files, rules: { "no-restricted-imports": ["error", { patterns }] } };
}

const moduleBoundaries = [
  restrictImports(["src/shared-types/**"], {
    regex: "^(@|(\\.\\./)*\\.\\.)/(app|client|server)/",
    message: "shared-types may not import from app, client or server.",
  }),
  restrictImports(["src/client/**"], relativeImportAcrossModules, {
    regex: "^@/(app|server)/",
    message: "The client may only import from client and shared-types.",
  }),
  restrictImports(["src/server/client-communications/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client)/|^@/server/game/(?!game$)",
    message: "Communications may only use the game through @/server/game/game, and shared-types.",
  }),
  restrictImports(["src/server/game/**"], relativeImportAcrossModules, {
    regex:
      "^@/(app|client|server/client-communications|shared-types/communications)/|^@app-framework/realtime",
    message: "Game rules may not depend on the app, the client or communications.",
  }),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...moduleBoundaries,
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "coverage/**"]),
]);

export default eslintConfig;

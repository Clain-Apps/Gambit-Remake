import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

// The module boundaries described in "docs/Repo Organisation & Separation of Concerns.md".
const relativeImportAcrossModules = {
  regex:
    "^(\\.\\./)+(app|client|server|shared-types|shared-game-rules|fight-simulation|server-communications|client-communications|matchmaking-lobby|game)/",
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
  restrictImports(["src/shared-game-rules/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server)/",
    message: "Shared game rules may only import from shared-types.",
  }),
  restrictImports(["src/fight-simulation/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server|shared-game-rules)/",
    message: "The fight simulation may only import from shared-types.",
  }),
  restrictImports(["src/client/**"], relativeImportAcrossModules, {
    regex: "^@/(app|server)/",
    message:
      "The client may only import from client, shared-types, shared-game-rules and fight-simulation.",
  }),
  restrictImports(["src/server/client-communications/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server/(matchmaking-lobby|game))/",
    message:
      "Client communications serve the whole app, so they may not know the lobby or the game.",
  }),
  restrictImports(["src/server/player-accounts/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server/(matchmaking-lobby|game))/",
    message: "Player accounts serve the whole app, so they may not know the lobby or the game.",
  }),
  restrictImports(["src/server/player-journey/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server/(matchmaking-lobby|game|player-accounts))/",
    message: "The player journey is recorded for the whole app, so it may not know its parts.",
  }),
  restrictImports(["src/server/player-connections-lab/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server/(matchmaking-lobby|game))/",
    message: "The connections lab reads player accounts, and may not know the lobby or the game.",
  }),
  restrictImports(["src/server/matchmaking-lobby/**"], relativeImportAcrossModules, {
    regex: "^@/(app|client)/|^@/server/game/(?!active-games$)",
    message: "The lobby may only use games through @/server/game/active-games.",
  }),
  restrictImports(["src/server/game/**"], relativeImportAcrossModules, {
    regex:
      "^@/(app|client|server/(client-communications|matchmaking-lobby)|shared-types/(communications|matchmaking-lobby))/|^@app-framework/realtime",
    message: "Game rules may not depend on the app, the client, the lobby or communications.",
  }),
  // The one game file that talks to clients.
  restrictImports(["src/server/game/handle-game-messages.ts"], relativeImportAcrossModules, {
    regex: "^@/(app|client|server/matchmaking-lobby|shared-types/matchmaking-lobby)/",
    message: "Game messages may not depend on the app, the client or the lobby.",
  }),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...moduleBoundaries,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "src/generated/**",
  ]),
]);

export default eslintConfig;

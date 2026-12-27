# Gambit

Read `README.md` first. Read `framework.config.json` before designing or implementing application behaviour.

<!-- BEGIN:framework-rules -->

## Shared rules

These rules come from App-Framework and apply to every Clain-Apps repository. Do not edit this block here: change `standards/agents/rules.md` in App-Framework. Repository rules go outside the block and may add detail to these.

### Keeping the rules current

Before your first task in a session, run `node scripts/framework-sync.mjs`, unless a session-start hook already showed its result. Act on what it prints, and mention in your reply any update it applied or any decision it needs from the owner. Never accept a breaking update without the owner's yes.

### Core principles

Check every name and every new file against these two before finishing a change. They outrank convenience.

1. **Human-readable.** Someone who has never seen the code should know what a file, folder, function or variable is for from its name alone, and be able to read a module from top to bottom without puzzling over it.
2. **Separation of concerns.** Each folder and module has one job, and holds only code that does that job. If a file would be a surprise to find where it is, it belongs somewhere else.

### Simplicity

- Favour the simplest implementation that clearly expresses its purpose.
- Avoid unnecessary abstractions, wrappers, duplication and boilerplate. Prefer a direct function over a new abstraction that has one caller.
- Reuse existing patterns, components, utilities and design tokens before creating new ones.
- Change the smallest surface that does the job. Do not refactor neighbouring code in the same change.
- Delete code that no caller uses. Do not leave a parameter, branch or export "for later".
- A comment says why a non-obvious constraint exists. It does not repeat the code.

### Code style

- Do not write classes, except where the platform requires one (a custom element or an `Error` subclass). Use named functions, plain objects, and factory functions with closures for state.
- Use named function declarations for top-level definitions, not arrow functions assigned to variables.
- Use named exports. Use a default export only where the framework requires it.
- Extract meaningful blocks of logic into clearly named functions.
- Keep a helper next to its only caller. Share it when a second caller needs the same behaviour.

### Naming

- Use descriptive, fully spelled-out names. Avoid abbreviations.
- Use `camelCase` for functions and variables, and `PascalCase` for types and components.
- Name a file for the module it holds, in lowercase with hyphens: `load-config.ts`.
- Prefer a name from the domain (`releaseId`) over a name from the mechanism (`data`, `item`, `result`).
- A boolean reads as a question: `isReady`, `hasIndex`.
- Do not put the type in a name (`nameString`). Do put the unit in when two could be confused (`timeoutMs`).

### Organisation

- Organise code by feature and responsibility, with a predictable folder structure.
- Do not add `utils` or `helpers` folders for unrelated functions.
- Split a file when a second responsibility appears, not before.
- Keep a module's public entry small. Callers import that entry, not a file buried inside it.
- Do not edit or import generated output.
- Follow the repository's existing architecture and conventions.

### Separation of concerns

- A module that renders or parses input does not also open a database, a network client or a file of secrets.
- Validate a value at the boundary that receives it. Domain rules accept values that are already validated.
- Hide a vendor's API (client, queue, filesystem) behind a function the domain can call.
- Keep rules for one application out of shared modules.

### TypeScript

- Give an exported function an explicit return type.
- Do not use `any`. Treat a caught error as `unknown`, then narrow it.
- Model a closed set as a union of string literals when callers must handle every case.
- Use a guard or a narrower type rather than a cast. A cast at a boundary needs a comment saying what was checked.

### Styling

- Keep component styles next to their feature.
- Use the repository's shared styling conventions and design tokens for common visual elements.

### Testing

- A test proves one behaviour a caller can observe: a return value, a thrown error, or a side effect that is part of the contract.
- Name the test for that behaviour.
- Cover the failure path that protects an invariant, not only the happy path.
- Use the smallest input that reaches the behaviour. Do not start a service when a function call will do.
- Put a test where the repository already puts its tests. A change to a contract updates its test in the same change.

### App-Framework

- A solution that a second application needs belongs in App-Framework. Propose it there instead of copying it.
- Use a Framework module only when `framework.config.json` marks it on.
- A breaking change to a shared contract needs a new version and a note saying what callers must change.

<!-- END:framework-rules -->

## This application

- Product work stays in this application.
- Shared packages, agent rules and deploy stay in App-Framework. Do not copy Framework source or add deploy settings.
- Use a Framework module only when `framework.config.json` marks it on and the package or workflow is installed.
- Next.js is the stack. Pages and server routes belong in `src/app`.

## What the core principles mean here

- **Human-readable.** Use the words a player or a person would use, such as `matchmaking-lobby` and `handle-game-messages`. Avoid vague or technical names such as `host`, `payloads`, `utils` or `manager` for code (a manager is a player in this game).
- **Separation of concerns.** Gambit has two main parts, **the game** and **everything before entering a game** (landing page and matchmaking lobby). They stay apart on the client, on the server and in shared types. Communications folders only hold what the whole app shares; anything that knows about the lobby or a game lives with the lobby or the game.

Before adding or moving a module, read `docs/Repo Organisation & Separation of Concerns.md`, and update it in the same change if the structure changes.

For how the original game behaved, read `docs/original-game/README.md` instead of the old repository.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

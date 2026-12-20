# App-Template

Read `README.md` first. It is the strategy for this starter and for every app created from it.

- Product work stays in this application.
- Shared packages, Cursor standards, and deploy stay in App-Framework.
- `framework.config.json` shows which Framework modules this app uses.
- Next.js is the stack. Pages and server routes belong in `src/app`.

## Core principles

Check every name and every new file against these two before finishing a change. They outrank convenience.

1. **Human-readable.** Someone who has never seen the code should know what a file, folder or function is for from its name alone. Use the words a player or a person would use, such as `matchmaking-lobby` and `handle-game-messages`. Avoid vague or technical names such as `host`, `payloads`, `utils` or `manager` for code (a manager is a player in this game).
2. **Separation of concerns.** Each folder has one job, and only holds code that does that job. If a file would be a surprise to find in its folder, it belongs somewhere else. Gambit has two main parts, **the game** and **everything before entering a game** (landing page and matchmaking lobby). They stay apart on the client, on the server and in shared types. Communications folders only hold what the whole app shares; anything that knows about the lobby or a game lives with the lobby or the game.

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

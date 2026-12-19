# Gambit

A multiplayer game about managing fighters, placing bets, and outwitting rival managers. This is a remake; the original game is described in [docs/original-game](docs/original-game/README.md).

The game is at an early stage. Players can meet in the lobby, start a game, and play through the week loop, with placeholders standing in for fights, news and player actions.

It is a Next.js application started from App-Template. Do not rebuild the shared framework or the deploy pipeline.

## How the code is organised

| Path                               | Holds                                                        |
| ---------------------------------- | ------------------------------------------------------------ |
| `src/app`                          | Thin Next.js pages and layouts                               |
| `src/client/ui`                    | Screens: landing page, pre-game lobby, in game               |
| `src/client/server-communications` | The browser's connection to the server                       |
| `src/server/client-communications` | Player connections, payload validation, lobby, running games |
| `src/server/game`                  | Game rules. `game.ts` is the only file used from outside it  |
| `src/shared-types`                 | Types used by both the client and the server                 |

Read [Repo Organisation & Separation of Concerns](docs/Repo%20Organisation%20&%20Separation%20of%20Concerns.md) before adding a module. ESLint enforces the import boundaries it describes.

## Framework modules

`framework.config.json` is the list of Framework modules. `true` means this app uses that module. `false` means it does not.

| Module             | This app | Purpose                   |
| ------------------ | -------- | ------------------------- |
| `app-config`       | on       | Typed environment values  |
| `cursor-standards` | on       | Shared Cursor rules       |
| `deploy`           | on       | Shared deploy workflow    |
| `dev-tools`        | off      | Framework CLI             |
| `realtime`         | on       | Socket.IO connections     |
| `ui`               | on       | Shared interface elements |

A module that is not in that file does not exist yet. Payments, login, and other catalogue ideas stay in App-Framework until they have an implementation. Do not copy them into the app.

Leave `.cursor/rules/framework` and `.github/workflows/deploy.yml` unchanged.

## Do

- Keep generic solutions in [App-Framework](https://github.com/Clain-Apps/App-Framework).
- Turn a Framework module on in `framework.config.json`, then install its GitHub Release file.
- Use Next.js for frontend and backend work in this app.
- Run `pnpm check` before you rely on a change.

## Do not

- Copy Framework package source into the app.
- Add deploy host, path, or domain settings. The shared workflow owns those.
- Recreate a problem App-Framework already solves.
- Edit the shared Cursor rules in `.cursor/rules/framework`.
- Treat a catalogue idea as available before App-Framework implements it.

## Commands

```bash
pnpm install
pnpm dev
pnpm check
```

The page title comes from `APP_NAME` in `.env`. See `.env.example`.

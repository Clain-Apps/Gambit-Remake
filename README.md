# Gambit

A multiplayer game about managing fighters, placing bets, and outwitting rival managers. This is a remake; the original game is described in [docs/original-game](docs/original-game/README.md). The host picks Advanced, the full game, or Simple, which has less in it. Simple mode, and ideas for a Tutorial and for payment, are in [Game Modes & Monetisation](docs/Game%20Modes%20&%20Monetisation.md). Plans for a step-by-step lobby and for recognising returning players are in [Onboarding & Player Identity](docs/Onboarding%20&%20Player%20Identity.md).

The game is at an early stage. Players can meet in the lobby, start a game, and play through the week loop, making private decisions in the manager options stage: bets, orders, contract offers and loans. Fights are simulated from the fighters' stats and condition, and everybody watches the same fight; every fighter is put together from separate pictures: a body that follows from strength and fitness, and a face, haircut, shorts and hand wraps that they keep for the whole game. Sweat, bruises and the marks of an assault go on top. So far only standing shows all of that. Where a pose or a piece has not been painted yet, another picture stands in for it and a small amber diamond marks it. Any fight can be tried out at `/fight-lab`. See [Fight Simulation](docs/Fight%20Simulation.md). The first week starts once every player's browser has the pictures it needs, or after 20 seconds. A match goes on for as many weeks as it takes somebody to win. The victories open in week 12. A lawsuit is heard in front of everybody after the fight, three weeks after it is filed, and ties up both sides' lawyers until then. An attempt is announced to everybody, and decided three weeks later when the manager options stage ends. The outcome is shown before the pre-fight news: a cinematic for a Wealth or Sinister Victory, and a knockout tournament for a Domination Victory. A win ends the game, and after a failure the week goes on. Any cinematic can be watched in the cinematic lab, along with the final tournament board, any fight in the fight lab, and any news in the news lab: press **Dev** on the landing page. Who is connected, their accounts and possible duplicates are at `/player-connections-lab`, which online opens only to an admin’s passkey (`src/server/player-accounts/admin-players.ts`).

It is a Next.js application started from App-Template. Do not rebuild the shared framework or the deploy pipeline.

## How the code is organised

| Path                                | Holds                                                         |
| ----------------------------------- | ------------------------------------------------------------- |
| `src/app`                           | Thin Next.js pages and layouts                                |
| `src/client/ui`                     | Screens: landing page, matchmaking lobby, in game             |
| `src/client/asset-preloading`       | Downloading pictures before they are needed                   |
| `src/client/install-on-phone`       | Installing Gambit as an app                                   |
| `src/client/server-communications`  | The browser's connection to the server                        |
| `src/fight-simulation`              | How a fight is decided, for the game and the fight lab        |
| `src/server/server.ts`              | Where the back end starts: puts the parts below together      |
| `src/server/client-communications`  | What any client needs: who they are, and whether they left    |
| `src/server/player-accounts`        | Player records and passkeys                                   |
| `src/server/player-connections-lab` | Who is connected, for the owner's lab                         |
| `src/server/player-journey`         | Recording how players get on, within `Our Promise to Players` |
| `src/server/matchmaking-lobby`      | Players online, games being created                           |
| `src/server/game`                   | Running games and the game rules                              |
| `src/shared-types`                  | Types used by both the client and the server                  |
| `src/shared-game-rules`             | Rules the client explains and the server enforces             |

Read [Repo Organisation & Separation of Concerns](docs/Repo%20Organisation%20&%20Separation%20of%20Concerns.md) before adding a module. ESLint enforces the import boundaries it describes.

## Made for phones first

Gambit is played on a phone or a computer, and can be installed as an app with the neon fist as its icon.

- The screen itself never scrolls, in either direction, at any size. `src/app/globals.css` fixes the frame, and every screen has to fit it. Only a list that can grow without limit, such as the chat, scrolls inside itself.
- Check new screens from 320 x 568 up, upright and on their side.
- Keep what players press near the bottom, within reach of a thumb, and give each screen one main button.
- `src/app/manifest.ts` describes the installed app, `public/app-icons` holds its icons, and `public/service-worker.js` shows a page when there is no connection.

## Framework modules

`framework.config.json` is the list of Framework modules. `true` means this app uses that module. `false` means it does not.

| Module       | This app | Purpose                   |
| ------------ | -------- | ------------------------- |
| `app-config` | on       | Typed environment values  |
| `database`   | off      | PostgreSQL through Prisma |
| `deploy`     | on       | Shared deploy workflow    |
| `dev-tools`  | off      | Framework CLI             |
| `realtime`   | on       | Socket.IO connections     |
| `ui`         | off      | Shared interface elements |

`ui` is off because Gambit has its own look: rain and neon outside, paperwork in the office, sharp corners everywhere but the landing page and the lobby. The interface is lit in neon pink and blue, with a little green, taken from the alley behind the lobby; it has no yellow. The landing page and the lobby share one look, kept in `src/client/ui/pre-game-look`: the logo, a flickering lamp, falling rain and rounded smoked glass. The landing page keeps its controls plain, and the lobby has a pink neon sign for its one main button, and blue for the games. Its colours and base styles are in `src/app/globals.css`, its typefaces in `src/client/ui/gambit-fonts.ts`, and each screen's art and styles sit with that screen.

A module that is not in that file does not exist yet. Payments, login, and other catalogue ideas stay in App-Framework until they have an implementation. Do not copy them into the app.

Leave the shared block in `AGENTS.md`, `scripts/framework-sync.mjs` and `.github/workflows/deploy.yml` unchanged: App-Framework keeps them.

## Do

- Keep generic solutions in [App-Framework](https://github.com/Clain-Apps/App-Framework).
- Turn a Framework module on in `framework.config.json`, then install its GitHub Release file.
- Use Next.js for frontend and backend work in this app.
- Run `pnpm check` before you rely on a change.

## Do not

- Copy Framework package source into the app.
- Add deploy host, path, or domain settings. The shared workflow owns those.
- Recreate a problem App-Framework already solves.
- Edit the shared rules in `AGENTS.md`. Change them in App-Framework.
- Treat a catalogue idea as available before App-Framework implements it.

## Commands

```bash
pnpm install
pnpm dev
pnpm check
```

Player records need a database. With Docker running, `pnpm app-database start` and then `pnpm prisma migrate dev`. Without one the game runs and keeps no records. The schema is in `prisma/schema.prisma`.

The page title comes from `APP_NAME` in `.env`. See `.env.example`.

The manager options stage lasts 2 minutes. To change it, set `MANAGER_OPTIONS_SECONDS`, such as `MANAGER_OPTIONS_SECONDS=300`, in `.env`.

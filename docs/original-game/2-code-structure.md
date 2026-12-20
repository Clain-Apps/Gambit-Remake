# 2. How the Old Code Is Structured

## Stack

TypeScript 4.8, React 19, MobX, RxJS, socket.io 4, Express, Parcel 2, Sass, jest. Server on port 9999. Production ran on a VPS under pm2, deployed by a GitHub workflow. State was in memory only.

The server owns the truth. It runs the whole simulation and sends each client its **entire** UI state on every change. A fight is the exception: it is sent once, in advance.

## Folder map

```text
source-code/
├── backend/
│   ├── server.ts                 Express + socket.io entry point; creates the GameHost
│   ├── express-middleware.ts, https-server-setup.ts
│   └── game-host/                Lobby: connected clients, games being created, active games, global chat
├── game-settings/                game-configuration.ts: nearly every tuning number
├── helper-functions/             random, weighted pick, shuffle, wait
├── interfaces/, types/           Shared types (client and server both import these)
├── game-components/              The game itself (server side)
│   ├── game.ts                   Game = state + has + functions; builds the UI state for each player
│   ├── game-setup.ts             Creates fighters and professionals; remove fighter; resign employee; post-game data
│   ├── setupTestState.ts         Development-only starting states
│   ├── manager.ts                A player's money, people, knowledge, loan, log; bet, borrow, pay back, ready
│   ├── player.ts                 Connects one socket to one manager
│   ├── professionals.ts          Professional and Employee; which abilities each profession has
│   ├── connection-manager.ts     Disconnect, vote to drop, reconnect, pause
│   ├── abilities-general/        Ability types, processor (when things execute), one file per ability
│   ├── week-controller/          Week loop, new week setup, three stages, end of week, final tournament
│   ├── fight/                    fight.ts (simulate, schedule, pause), octagon.ts (geometry)
│   └── fighter/                  fighter.ts, fighter-state.ts, fighter-fighting/ (the fight simulation)
└── client/
    ├── different-build-modes/    main-game, fight-test, testing-grounds (three separate Parcel entries)
    ├── front-end-service/        Websocket and client-side ability rules (valid sources, targets, costs)
    ├── front-end-state/          One MobX store
    ├── client-abilities/         Ability descriptions and valid-target rules
    ├── views/                    pre-game (login, lobby) and game (manager, news, fight, tournament, video, post-game)
    └── images/, sound-effects/, videos/, styles/
```

## The fight simulation (`fighter/fighter-fighting/`)

Each fighter owns a `FighterFighting` object, made of one class per concern:

| File                                                     | Concern                                                                           |
| -------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `fighter-fighting.ts`                                    | Stamina, spirit, energy, facing, memory of the enemy behind; start, stop, reset   |
| `stats.ts`                                               | Base stats, and effective stats after sickness, doping and so on                  |
| `fighter-actions.ts`                                     | Gathers weights, picks an action, runs it, repeats                                |
| `decide-action-probability.ts`, `probability-resolver/*` | Weight for each possible action                                                   |
| `attack-response-probability.ts`                         | Weight to dodge, block or take a hit                                              |
| `fighter-combat.ts`                                      | Attack steps, damage, being attacked, rampage chance                              |
| `fighter-afflictions.ts`                                 | Flinch, be sick, hallucinate                                                      |
| `movement.ts`                                            | One step at a time, speed, turning, passing enemies                               |
| `fighter-retreat.ts`, `fighter-retreat.i.ts`             | Choosing a retreat direction                                                      |
| `proximity.ts`                                           | Distances, striking range, edges, directions                                      |
| `logistics.ts`                                           | Questions about the situation: flanked, closest enemy, low stamina, opportunities |
| `fighter-timers.ts`                                      | Named timers, counted in simulation steps                                         |

## Data flow

1. A client sends an event such as `betOnFighter`.
2. `Player` passes it to the manager or ability processor, **with no validation**.
3. The game changes state and calls `triggerUIUpdate()`.
4. The server builds a full state object for each player and sends it.

## Where each old part belongs in the remake

Target folders come from [Repo Organisation & Separation of Concerns](../Repo%20Organisation%20&%20Separation%20of%20Concerns.md).

| Old                                                                   | Remake                                                   |
| --------------------------------------------------------------------- | -------------------------------------------------------- |
| `backend/server.ts`                                                   | `server/server.ts`                                       |
| `game-host/` (lobby)                                                  | `server/matchmaking-lobby/`                              |
| `game-host/` (active games), `connection-manager.ts`, `player.ts`     | `server/game/active-games.ts`, `handle-game-messages.ts` |
| `game-configuration.ts`                                               | `server/game/game-settings.ts`                           |
| `game-setup.ts` (creation)                                            | `server/game/game-setup/`                                |
| `new-week-setup.ts`                                                   | `week-loop/set-up-new-week.ts`                           |
| `manager-options-stage.ts`                                            | `week-loop/run-manager-options-stage.ts`                 |
| `ability-processor.ts` (end of stage execution)                       | `week-loop/` (process player actions, not built)         |
| `pre-fight-news-stage.ts`                                             | `week-loop/run-pre-fight-news-stage.ts`                  |
| `fight-day-stage.ts` (running the fight)                              | `week-loop/run-fight-day-stage.ts`                       |
| `fight-day-stage.ts` (`processManagerBets`), `end-of-week-updates.ts` | `week-loop/` (end of week updates, not built)            |
| `abilities-general/`                                                  | `server/game/manager-and-employee-abilities/`            |
| `stats.ts`, `fighter-state.ts`                                        | `server/game/fighter-stats/`                             |
| `octagon.ts`, edge parts of `proximity.ts`                            | `fight/collision-detection-and-physical-boundaries/`     |
| `logistics.ts`, `proximity.ts`, `movement.ts`, `fighter-retreat*.ts`  | `fight/fighting-ai/`                                     |
| `probability-resolver/`, `attack-response-probability.ts`             | `fight/weightings-and-probabilities/`                    |
| `fight.ts` (action queue), `fighter-combat.ts`, timers                | `fight/action-interrupts/`                               |
| `final-tournament.ts`                                                 | `fight/final-showdown-tournament/`                       |
| `client/views/game/*`                                                 | the matching folder under `client/ui/in-game/`           |

Note: in the old game, winnings are paid on fight day **before** contract offers, sales and lawsuits resolve.

## Design weaknesses worth avoiding

- **Game logic imports client files.** Fighter collision size comes from the client's image dimension files.
- **No server-side validation.** Costs, targets, required professions and the loan cap are checked only in the browser.
- **Full state on every update.** Every change sends everything to everyone, including rivals' hidden plans.
- **The fight schedule stores every 20 ms step**, so it grows to several hundred KB. See file 5.
- **Names are used as IDs** for fighters, employees and managers.
- **Game explanation text repeats the numbers by hand**, so it drifted from the code.

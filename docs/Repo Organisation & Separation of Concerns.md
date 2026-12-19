# Gambit Repo Organisation & Separation of Concerns

## Core Principles

- **Human-readable, specific names:** Avoid generic buckets like `utils/`, `helpers/`, `media/`, or vague names like `abilities/` on their own.
- **Top-level split:** Separate the codebase into `shared-types/`, `client/`, and `server/`.
- **Thin Next.js routing layer:** Next.js App Router requires `src/app/` for pages, layouts, and API routes. Keep `src/app/` as thin entrypoints that render from `src/client/` and delegate to `src/server/`.
- **Co-located assets:** Images, sprites, sound effects, videos, and styles live inside the specific feature/concern that owns them—not in a global media folder.
- **Chronological week loop:** `week-loop/week-stages.ts` lists the stages in the order they run. File names carry no numbers, so adding a stage never means renaming others.
- **Folders are earned:** A module starts as one file, and becomes a folder when it has several. Do not create empty or single-file folders ahead of time.
- **Stages set up what they use:** Each week stage prepares its own state when it starts, so no later stage has to reset it.
- **Boundary separation:** Keep multiplayer/network communication separate from UI rendering on the client, and separate from game rules on the server.

---

## Directory Structure

This is the target. Parts that do not exist yet show where that work belongs when it is built.

```text
src/
├── app/                                      # Thin Next.js route entrypoints only (pages, layouts, API routes)
│
├── shared-types/                             # Common types shared by both client and server
│   ├── player.ts                             # A person playing: used by the lobby and the game
│   ├── game/                                 # PlayerGameView (all that one player may see), WeekStage, Fighter,
│   │                                         # Employee; later Bet, Contract, Evidence, Lawsuit, NewsItem
│   └── communications/                       # Lobby state, lobby & game events, text length limits
│
├── client/                                   # Everything that runs in the browser
│   ├── server-communications/                # Connection/reconnection, sending player actions,
│   │                                         # receiving broadcasts, updating client state, syncing fight start time
│   └── ui/                                   # React components, SCSS, and co-located images/sounds/videos
│       ├── gambit.tsx                        # Chooses the screen: landing page, lobby or game
│       ├── landing-page/                     # Set your name; landing assets co-located here
│       ├── pre-game-lobby/                   # Create/join game, player list, lobby chat
│       └── in-game/
│           ├── in-game.tsx                   # Chooses the view for the current week stage
│           ├── last-week-report              # Last week report & activity log
│           ├── disconnected-player-modal/
│           ├── manager-interface/            # Manager view assets co-located here
│           │   ├── headbar/                  # Week, money, action points, rules/game explanation
│           │   ├── next-fight-and-bets/
│           │   ├── offer-contract/
│           │   ├── employee-options/         # Your employees, job seekers, ability cards
│           │   ├── fighter-info/             # Your fighters, known/scouted fighters
│           │   ├── loan-shark/
│           │   ├── manager-info/             # Rival managers
│           │   └── win-conditions/
│           ├── pre-fight-news/               # News backgrounds & event images co-located here
│           ├── fight-arena/                  # Arena layers, fighter skins/sprites & fight sounds co-located here
│           │   ├── fighters/
│           │   ├── bets/                     # Manager bets & money rain
│           │   ├── fighter-stats/            # Health, stamina, active state icons
│           │   ├── prize-money/
│           │   └── fight-start-animation-and-overlays/
│           ├── win-conditions/               # End-game images & victory/fail videos co-located here
│           │   ├── final-showdown-tournament/
│           │   └── end-game-cinematics/
│           └── post-game-stats/
│
└── server/                                   # Everything that runs on the server
    ├── client-communications/
    │   ├── handle-player-connection.ts       # Connects socket events to the lobby and active games
    │   ├── incoming-payloads.ts              # Validates everything a browser sends
    │   ├── lobby-host.ts                     # Online players, games being created, global chat
    │   └── active-games.ts                   # Which games are running, and which player is in which
    │                                         # Later: pause/rejoin, synchronise fight start time
    └── game/                                 # Pure game rules & simulation (no transport/UI code)
        ├── game.ts                           # The entry: the only file used from outside this folder
        ├── game-state.ts                     # The full truth of a game; never sent to a browser
        ├── create-player-game-view.ts        # Picks what one player is allowed to see
        ├── game-settings.ts                  # Configuration & tuning values
        ├── game-setup/                       # Generate random fighters and employees, initialise game state
        ├── week-loop/                        # week-stages.ts holds the order; one file per stage:
        │                                     # - set-up-new-week: week fighters & schedule, job seekers
        │                                     # - last week report
        │                                     # - manager options: collect player actions & bets
        │                                     # - later, process player actions: abilities & fighter modifiers
        │                                     # - pre-fight news
        │                                     # - fight day: run the week's fight(s)
        │                                     # - later, end of week updates: winnings & expenses, contracts,
        │                                     #   win conditions, last week report
        ├── manager-and-employee-abilities/   # Ability processor (timing, order, costs) & individual ability files:
        │                                     # train-fighter, offer-contract, dope-fighter, poison-fighter,
        │                                     # assault-fighter, murder-fighter, guard-fighter, do-surveillance,
        │                                     # investigate-manager, prosecute-manager, research-fighter,
        │                                     # promote-fighter, sell-drugs, take-a-dive, wealth-victory,
        │                                     # domination-victory, sinister-victory, give-up
        ├── fighter-stats/                    # Base stats, state modifiers, effective stat calculation
        └── fight/                            # Fight engine & tournament simulation
            ├── fighting-ai/                  # Spatial awareness (proximity, flanking, threat),
            │                                 # movement & retreat (repositioning, retreating, anti-stuck)
            ├── collision-detection-and-physical-boundaries/   # Octagon geometry & arena edges
            ├── weightings-and-probabilities/ # Action & attack-response probability resolvers
            ├── action-interrupts/            # Action promises, timers, combat execution
            └── final-showdown-tournament/    # Tournament bracket & elimination fights
```

---

## Dependency Rules (for Humans & AI Agents)

```text
app ──► client/ui ──► client/server-communications ──► shared-types
instrumentation ──► server/client-communications ──► server/game/game.ts ──► shared-types
```

1. `shared-types/` imports nothing from `client/`, `server/`, or `app/`.
2. `client/ui/` reads state and triggers actions through `client/server-communications/`; it never imports from `server/`.
3. `server/game/` contains pure domain logic; it never imports from `client/`, `app/` or any communications folder, and does not depend on WebSocket/HTTP transport details.
4. `server/client-communications/` validates incoming payloads at the boundary, uses the game only through `server/game/game.ts`, and sends each player their own `PlayerGameView`.
5. `app/` only wires Next.js routes to `client/` views and `server/` handlers.
6. Use relative imports inside a module, and `@/` between modules.

`eslint.config.mjs` enforces the import boundaries for `shared-types`, `client` and `server`, so `pnpm lint` fails when one is crossed.

# Gambit Repo Organisation & Separation of Concerns

## Core Principles

- **Human-readable, specific names:** Avoid generic buckets like `utils/`, `helpers/`, `media/`, or vague names like `abilities/` on their own.
- **Top-level split:** Separate the codebase into `shared-types/`, `client/`, and `server/`.
- **Thin Next.js routing layer:** Next.js App Router requires `src/app/` for pages, layouts, and API routes. Keep `src/app/` as thin entrypoints that render from `src/client/` and delegate to `src/server/`.
- **Co-located assets:** Images, sprites, sound effects, videos, and styles live inside the specific feature/concern that owns them—not in a global media folder.
- **Chronological week loop:** Organise `week-loop-controller/` in the order stages actually execute during a week.
- **Boundary separation:** Keep multiplayer/network communication separate from UI rendering on the client, and separate from game rules on the server.

---

## Directory Structure

```text
src/
├── app/                                      # Thin Next.js route entrypoints only (pages, layouts, API routes)
│
├── shared-types/                             # Common types shared by both client and server
│   ├── game/                                 # WeekStage, WeekState, VictoryType, Bet, Contract, Evidence,
│   │                                         # Lawsuit, NewsItem, PostFightReportItem, ActivityLogItem, Profession
│   ├── fighter/                              # FighterState, ActionName, AnimationName, Coords, Dimensions,
│   │                                         # Flanked, Skin
│   └── communications/                       # ClientNameAndId, ChatMessage, player action & broadcast payloads
│
├── client/                                   # Everything that runs in the browser
│   ├── server-communications/                # Connection/reconnection, sending player actions,
│   │                                         # receiving broadcasts, updating client state, syncing fight start time
│   └── ui/                                   # React components, SCSS, and co-located images/sounds/videos
│       ├── landing-page/                     # Landing assets co-located here
│       │   ├── set-your-name-modal/
│       │   └── pre-game-lobby/               # Create/join game, player list, ready state, lobby chat
│       └── in-game/
│           ├── disconnected-player-modal/
│           ├── manager-interface/            # Manager view assets co-located here
│           │   ├── headbar/                  # Week, money, action points, rules/game explanation
│           │   ├── next-fight-and-bets/
│           │   ├── offer-contract/
│           │   ├── employee-options/         # Your employees, job seekers, ability cards
│           │   ├── fighter-info/             # Your fighters, known/scouted fighters
│           │   ├── loan-shark/
│           │   ├── manager-info/             # Rival managers
│           │   ├── win-conditions/
│           │   └── last-week-report/         # Last week report & activity log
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
    ├── client-communications/                # Lobby & room lifecycle (create, join, teardown),
    │                                         # incoming player actions, broadcast updates,
    │                                         # handle disconnected player (pause/rejoin),
    │                                         # synchronise fight start time
    └── game/                                 # Pure game rules & simulation (no transport/UI code)
        ├── game-settings/                    # Configuration & tuning values
        ├── game-setup/                       # Generate random fighters and employees, initialise game state
        ├── week-loop-controller/             # Ordered by execution flow of a week:
        │   ├── 1-new-week-setup/             # Determine week fighters & schedule, reset modifiers, refresh job seekers
        │   ├── 2-manager-options-stage/      # Collect player actions & bets
        │   ├── 3-process-player-actions/     # Execute queued abilities & apply fighter modifiers
        │   ├── 4-pre-fight-news-stage/       # Build & emit pre-fight news
        │   ├── 5-fight-day-stage/            # Run the week's fight(s)
        │   └── 6-end-of-week-updates/        # Process winnings & expenses (bets, prizes, wages, loan shark),
        │                                     # manage employee & fighter contracts, check win conditions,
        │                                     # generate last week report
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

1. `shared-types/` imports nothing from `client/`, `server/`, or `app/`.
2. `client/ui/` reads state and triggers actions through `client/server-communications/`; it never imports from `server/`.
3. `server/game/` contains pure domain logic; it never imports from `client/` or `app/`, and does not depend on WebSocket/HTTP transport details.
4. `server/client-communications/` validates incoming payloads at the boundary, invokes `server/game/`, and broadcasts updates to connected clients.
5. `app/` only wires Next.js routes to `client/` views and `server/` handlers.

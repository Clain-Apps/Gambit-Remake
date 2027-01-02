# Gambit Repo Organisation & Separation of Concerns

## What Happens When Someone Opens Gambit

1. The server returns the same page to everyone, and the browser opens a websocket at once.
2. The browser says who it is. It makes a random secret key on the first visit and keeps it in local storage, along with the player's name and the manager they last chose. The server turns the key into a public id, so refreshing the page brings back the same player. There is nothing to sign up for. Several people can share a browser, told apart by name, and one person can play on several devices. A player can save their profile with a passkey, and sign in with it on a device that does not know them. Each player is on one page at a time: opening another moves them there (`active-pages.ts`). See [Onboarding & Player Identity](Onboarding%20&%20Player%20Identity.md). The server keeps player records in PostgreSQL; without `DATABASE_URL` the game runs and keeps none.
3. What the player sees depends on their state on the server:

| State                     | Screen            |
| ------------------------- | ----------------- |
| In a game                 | The game          |
| Has a name, not in a game | Matchmaking lobby |
| No name yet               | Landing page      |

The landing page has a way in for each kind of player. Somebody new bets on a fight before they are asked anything, somebody with an invite (`/join/<code>`) sees who is waiting for them and gives a name, and whoever has played on this device picks their name. After that, a player who has never been introduced gets the introduction first, and the lobby shows the others that they are learning. The introduction and the practice bets run in the browser alone. Installing Gambit is only ever offered, behind the player's name in the bar; `client/install-on-phone/choose-way-to-install.ts` decides how.

Every player's screen has the same bar above it (`ui/top-bar/`): Back, “User profile & settings” with their name and level of access under it, the volume, and “How to play docs”. Only what matters on every screen belongs there; anything about a lobby or a game belongs to its own screen. A screen is laid out in the space below the bar, so `position: fixed` inside it never covers the bar. Styles that keep clear of a phone's notch use `var(--space-above, env(safe-area-inset-top))`, because the bar has already done so. Back closes whatever is open within a screen first (`useBackStep`), then leaves the screen; leaving a running game asks first. A game display has no bar.

What a player does is recorded as steps unless they say no. [Our Promise to Players](Our%20Promise%20to%20Players.md) says what may be kept and why, and [Player Journey](Player%20Journey.md) what it is for.

The landing page's “This is a game display” button turns the browser tab into a screen for the whole room, such as a television. It shows the same lobby as the phones, where somebody joins the game it should show. Everybody in the lobby then sees that a display has joined that game. It remembers the answer through a refresh. Every stage looks the same as on the phones but is laid out for a wide screen; only the manager options have a screen of their own. Those layouts sit in each feature's own styles, under `[data-landscape]`, which `game-display.tsx` sets. A display is not a player: it takes no seat, the server listens to nothing from it but that choice, and it is only sent what everybody in the lobby sees and a `GameDisplayView`, which holds nobody's secrets. Once a game is over nothing in it is secret: `server/game/create-game-results.ts` then tells every player and display the same `GameResults`. Phones do not show the button; `landing-page/could-be-game-display.ts` decides.

A player who loses their connection has 5 seconds to come back before the lobby treats them as gone. A running game keeps their place and waits for them. Losing the connection for a moment leads straight back into the game. Whoever refreshes the page, or closes the app and opens it again, starts in the lobby, which shows their game with a Rejoin button. Starting another game instead takes them out of the old one. A game that everybody has left ends after 10 minutes.

---

## Core Principles

- **Human-readable, specific names:** Avoid generic buckets like `utils/`, `helpers/`, `media/`, or vague names like `abilities/` on their own.
- **Two main parts:** The game, and everything before entering a game. They stay apart on the client, on the server and in shared types.
- **Top-level split:** Separate the codebase into `shared-types/`, `shared-game-rules/`, `fight-simulation/`, `client/`, and `server/`.
- **Thin Next.js routing layer:** Next.js App Router requires `src/app/` for pages, layouts, and API routes. Keep `src/app/` as thin entrypoints that render from `src/client/` and delegate to `src/server/`.
- **Co-located assets:** Images, sprites, sound effects, videos, and styles live inside the specific feature/concern that owns them—not in a global media folder.
- **The 3D fighter is the exception:** its models, manifest and textures are loaded by address, so they live in `public/fighter-model`: the shared animations, a model for each saved fighter in `fighters`, and each retired version in a folder of its own. `scripts/blender-fighter` makes them from the Blender file; never change them by hand.
- **Chronological week loop:** `week-loop/week-stages.ts` lists the stages in the order they run. File names carry no numbers, so adding a stage never means renaming others.
- **Folders are earned:** A module starts as one file, and becomes a folder when it has several. Do not create empty or single-file folders ahead of time.
- **Stages set up what they use:** Each week stage prepares its own state when it starts, so no later stage has to reset it.
- **One set of rules for a decision:** What a player may do is decided by `shared-game-rules/`, using only what that player is allowed to see. The browser uses it to explain a blocked choice, and the server uses the same functions to accept or refuse, so a refusal never gives away a secret.
- **Communications are generic:** Communications folders only hold what the whole app shares. Messages about the lobby live with the lobby, and messages about a game live with the game.

---

## Directory Structure

This is the target. Parts that do not exist yet show where that work belongs when it is built.

```text
src/
├── app/                                      # Thin Next.js route entrypoints only (pages, layouts, API routes).
│                                             # behind-lab-door.tsx wraps each lab page, so strangers are not sent it
│
├── shared-types/                             # Common types shared by both client and server
│   ├── player.ts                             # A person playing: used by the lobby and the game
│   ├── game/                                 # PlayerGameView (all that one player may see), ManagerOffice (their private
│   │                                         # side of it), Fighter, Employee, Contract, Order, ManagerCommand, Activity
│   │                                         # newspaper.ts: what can be in the news
│   │                                         # win-conditions.ts: an attempt to win, and the final tournament
│   │                                         # game-messages.ts: what a player in a game and the server tell each other
│   │                                         # GameDisplayView: all that the shared screen may see
│   │                                         # GameResults: what was hidden, once the game is over
│   │                                         # game-mode.ts: Advanced or Simple
│   ├── game-display/                         # What a game display and the server tell each other
│   ├── matchmaking-lobby/                    # Lobby state, lobby messages, text length limits
│   ├── player-accounts/                      # What saving a profile and getting it back send
│   ├── developer-labs/                       # How a browser asks to be let into the labs
│   ├── player-connections-lab/               # What the connections lab and the server tell each other
│   ├── player-journey/                       # The opening lines, the steps that are recorded, and the report on them
│   └── communications/                       # How a client identifies itself; the full list of messages
│
├── shared-game-rules/                        # Pure rules the browser explains and the server enforces: ability costs and
│                                             # timing, why an order is blocked, betting and loan terms.
│                                             # game-modes.ts: what Simple leaves out of the game
│                                             # publicity-rules.ts: the limit, how it fades, the draw, and how much more a fight pays
│                                             # ability-outcomes.ts holds the chances and amounts of every ability
│                                             # long-jobs.ts: what takes longer than a week, and what it costs to keep staff for it
│                                             # training-rules.ts: how training exhausts and injures a fighter, and how they recover
│                                             # skill-rules.ts: how seldom a fighter learns skill
│                                             # cinematic-lengths.ts: how long the server waits while one plays
│
├── fight-simulation/                         # Decides a whole fight from its fighters and a seed. Pure code, so the server runs
│                                             # it for real fights and the fight lab in the browser. "Fight Simulation.md"
│                                             # explains it, file by file
│
├── client/                                   # Everything that runs in the browser
│   ├── asset-preloading/                     # Downloads art before it is needed. asset-preloader.ts knows nothing about
│   │                                         # pictures; game-image.ts registers one, game-sound.ts a sound, and gambit-assets.ts is
│   │                                         # the list
│   ├── player-journey/                       # Describes this visit, and notices when the player looks away
│   ├── install-on-phone/                     # Installing Gambit as an app: whether to ask for it, the browser's offer, the
│   │                                         # service worker
│   ├── server-communications/                # Remembering who this browser is, connection/reconnection, sending player actions,
│   │                                         # receiving broadcasts, updating client state, syncing fight start time,
│   │                                         # refreshing the page when the server has restarted, the global chat
│   └── ui/                                   # React components, SCSS, and co-located images/sounds/videos
│       ├── gambit.tsx                        # Chooses the screen: game display, landing page, lobby or game
│       ├── game-display/                     # The screen the whole room watches. game-on-display.tsx chooses what to show.
│       │                                     # Only manager-options-board.tsx is a screen of its own
│       ├── top-bar/                          # The bar above every screen of a player, and the space below it for the screen.
│       │                                     # back-step.ts lets something open within a screen take over Back
│       ├── scene-progression.tsx             # The way in, from the street to the lobby to the office: keeps the old
│       │                                     # screen up while it plays its way out. Each screen styles its own exit
│       ├── game-picture.tsx                  # The one way to show a picture, with a fallback when it is missing
│       ├── play-sound.ts                     # The one way to play a short sound, once the page has been touched
│       ├── sound-volume.ts                   # How loud this device is. Every sound follows it
│       ├── volume-control.tsx                # The slider and mute, in the bar and in a player's settings
│       ├── preferred-game-mode.ts            # The mode a player's games start in, on this device
│       ├── power-saving.ts                   # Device motion preference for still scenery, no blur, and fewer and
│       │                                     # less sharp frames in a fight
│       ├── game-focus.ts                     # Whether the player is looking at the game. All sound stops while they are not
│       ├── interface-sounds/                 # The quiet sounds of pressing buttons and opening pages, made on the spot
│       ├── game-guide/                       # How the game works, wherever it is explained: the bar's button and the office's
│       │                                     # cards all show GameGuide, opened at their own topic. topics/ holds the words
│       ├── pre-game-look/                    # What the landing page and the lobby share: the logo, the flickering lamp,
│       │   │                                 # sizes and text boxes, and fitting above a phone's keyboard
│       │   └── rain/                         # Falling rain on a canvas. Each screen describes its own lamps in its
│       │                                     # …-rain-scene.ts file
│       ├── dev-dashboard/                    # /dashboard, behind the landing page's Dev button: links to the labs.
│       │                                     # dev-page-header.tsx tops all of these pages, with the way back.
│       │                                     # lab-door.tsx stands in for a lab until the server lets them in
│       ├── back-button.tsx                   # Back where there is no bar: on a game display and the dev pages
│       ├── fight-lab/                        # /fight-lab, for developing the game: set up any fight, watch it, read each
│       │                                     # fighter's reasons, or run it 1,000 times
│       ├── cinematic-lab/                    # /cinematic-lab, for developing the game: plays any end-game cinematic
│       ├── fighter-model-lab/                # /fighter-model-lab: a 3D tab playing every animation, and a 2D tab of frames and missing art
│       ├── art-placeholder.tsx               # Holds the place of a picture that has not been made yet
│       ├── manager-options-lab/              # /manager-options-lab: the game's own manager screens beside controls that
│       │                                     # change anything about a throwaway game
│       ├── player-connections-lab/           # /player-connections-lab: players in a table with filters and presets
│       ├── news-lab/                         # /news-lab, for developing the game: prints any news about any fighter
│       ├── gambit-fonts.ts                   # Gambit's typefaces; colours and base styles are in app/globals.css
│       ├── introduction/                     # Learning the game in two bets, and practice bets after that. Without the server
│       ├── invitations/                      # The code to scan and the link to send
│       ├── our-promise/                      # /our-promise, for players: what is kept about them and why
│       ├── journey-report/                   # /journey-report: how far new players get, in counts and averages
│       ├── landing-page/                     # A way in for each kind of player, outside
│       │                                     # the open passage into the club; its art and rain scene are here
│       ├── playing-elsewhere/                # What a page shows once its player has moved to another device or tab
│       ├── matchmaking-lobby/                # Create/join game, joined game roster, player list, lobby chat, change
│       │                                     # name; alley, bouncer and sign art, co-located here
│       │                                     # manager-picker.tsx: who a player wants to be. The faces are the game's own
│       │                                     # fighter-models-picker.tsx: the host chooses latest or legacy fighter models
│       │                                     # game-mode-picker.tsx: the host chooses Advanced or Simple
│       │                                     # lobby-screen.tsx is what players and game displays both see
│       │                                     # use-lamp-and-bouncer.ts moves the bouncer along with the lamp
│       └── in-game/
│           ├── in-game.tsx                   # Chooses the view for the current week stage
│           ├── _upright-screen.scss          # All but the fight is only laid out for an upright phone: its width on bigger
│           │                                 # screens, and when to ask for a phone on its side to be turned
│           ├── list-learnable-stats.ts       # Every stat of a fighter that can be learned, for the office and the fight
│           ├── managers-arriving.tsx         # Before week 1: progress, and who the game is waiting for
│           ├── fighter-art/                  # The painted fighters, a folder for each kind of piece: bodies, heads, hair,
│           │                                 # shorts, hands, wraps, marks and whole poses. Used by the office and the arena.
│           │                                 # painted-poses.ts decides which pose shows each frame, and measures the poses,
│           │                                 # picture-fighter.ts puts a look together, and says what is missing, and
│           │                                 # fighter-expressions.ts decides which face shows how much spirit
│           │                                 # scripts/prepare-fighter-art.mjs makes the pictures and picture-places.json
│           ├── fighter-generations/          # Every way fighters have been drawn. The host picks the latest or all of them;
│           │   │                             # a new one joins both by going at the end of fighterGenerations. read-fighter-sprite.ts gives a
│           │   │                             # still of any of them, and generation-portrait.tsx their face. 2D and 3D answer the
│           │   │                             # same questions (a still, the figure in the arena, reach), each in their own way
│           │   ├── drawn-2d/                 # Frame by frame. drawn-fighter.tsx is the arena figure, choose-fighter-frame.ts picks
│           │   │   │                         # the frame, read-body-motion.ts moves it, and read-drawn-sprite.ts lists the generations
│           │   │   └── original-game/, stick-figure/, painted-men/, ash/, rook/, bald-man/, layered/
│           │   │                             # One folder for each, with its own pictures. The layered pieces are fighter-art/
│           │   └── model-3d/                 # The 3D fighter from public/fighter-model. model-in-arena.tsx draws each on its own
│           │                                 # canvas, choose-clips.ts picks the animation, model-measurements.ts its reach
│           ├── portraits/                    # Everybody's face, and the picture for each portrait name. fighters/ holds the saved
│           │                                 # Blender fighters in a fighting pose, drawn by scripts/blender-fighter/render_portraits.py
│           ├── publicity-rating/             # The megaphone that shows how famous a fighter is, on every screen
│           ├── out-of-time-sound/            # The clock that ticks when 10 seconds of the manager options are left, played by
│           │                                 # a game display for the room. On a phone, desk-clock.tsx bips instead
│           ├── disconnected-player-modal/    # The game is paused: who is missing, and everybody's vote to drop them.
│           │                                 # The game display shows it too, without a vote
│           ├── manager-interface/            # The manager options stage
│           │   ├── manager-interface.tsx     # The office scene, which is home: the wall sign, the next
│           │   │                             # fight on the monitor and the desk, with one dialog over it
│           │   ├── _scene-frame.scss         # The room, desk surface and camera framing in scene coordinates
│           │   ├── desk-computer.tsx         # Monitor with live fight page, keyboard and mouse
│           │   ├── desk-lamp.tsx             # Lamp and its light on the desk
│           │   ├── how-to-win-plaque.tsx     # The sign on the wall, turned to lie against it
│           │   ├── office-status.tsx         # Cash, calendar, whiskey and readiness
│           │   ├── desk-clock.tsx            # The alarm clock with the time left. It shakes and bips for the last 10 seconds
│           │   ├── next-fight.tsx            # The website on the monitor: the fighters and your bet. use-betting.ts sends it
│           │   ├── desk/                     # The objects on the desk, one file each.
│           │   │                             # arrange-desk.ts sets their scale and prevents collisions.
│           │   │                             # use-desk-arrangement.ts handles dragging and positions the objects.
│           │   │                             # The newspaper, clipboard, phone and albums show the same contents on the desk and in
│           │   │                             # the hand: object-face.module.scss places them on the picture.
│           │   │                             # phone-subjects.ts orders the phone's messages and says which are critical
│           │   │                             # album.tsx is both photo albums: closed on the desk, and the cover that
│           │   │                             # swings open in the hand
│           │   ├── lift-from-desk.ts         # Moves those from the desk into the hand and back
│           │   ├── use-page-turns.ts         # A list on paper turns pages instead of scrolling
│           │   ├── pictures/                 # The office's art, and the files that register it
│           │   ├── learnable-stats.tsx       # The panel on a fighter's card: every stat that can be learned, each in the same tile
│           │   ├── office-dialog.tsx         # Shows the open page; use-office-pages.ts remembers the way back
│           │   ├── office-sheet.tsx          # What the page is printed on: a card for a person or an ability, or what opened it (phone, album, case file,
│           │   │                             # clipboard, newspaper, sign)
│           │   ├── album-spread.tsx          # The two pages of an open album. known-fighters-page and other-managers-page fill it in
│           │   ├── person-card.tsx           # The card for one person. fighter-page, professional-page and rival-page
│           │   │                             # fill it in, however the person was reached
│           │   ├── list-coming-events.ts     # Trials, attempts to win and long jobs, for the schedule
│           │   ├── accept-personal-offer.tsx # Somebody who asks you for a job, or to stay
│           │   ├── fist-marks.tsx            # The pink neon fist: on a fighter in this week's fight, and on your own
│           │   │                             # fighters on the monitor and the schedule
│           │   ├── ability-list.tsx          # The picture tiles for everything that can be ordered, or why not
│           │   ├── ability-card/             # The one place where an order is filled in and confirmed
│           │   │   ├── ability-card.tsx      # The card: who does it and to whom, its numbers, the guide, the price, and Confirm
│           │   │   ├── resolve-participant.ts # Who fills Source and Target: filled in when there is one option, never
│           │   │   │                         # chosen for the player when there are more
│           │   │   ├── participant-…         # One side of the card, and the list that takes the card's place to choose
│           │   │   ├── describe-mechanics.ts # The real numbers for whoever has been chosen
│           │   │   └── weekly-offer, evidence-choice # What only some abilities ask for
│           │   └── …-page.tsx                # One file for each page the dialog can open
│           ├── pre-fight-news/               # The newspaper everybody reads before the fight
│           │   ├── pre-fight-news.tsx        # The pile of papers, and the one on top: its headline and reports
│           │   ├── news-photograph.tsx       # One picture: the scene, the fighter, and the guard in front
│           │   ├── news-scenes.ts            # Which picture goes with which news, and where the fighter stands in it
│           │   └── backgrounds/, guards/     # Registered by news-pictures.ts
│           ├── fight-arena/                  # Fight day
│           │   ├── fight-arena.tsx           # The week's fight
│           │   ├── fight-panels/             # Around the fight on a player's own screen: every manager's bet, and what this
│           │   │                             # player knows about each fighter. fight-arena.module.scss places them,
│           │   │                             # differently on an upright and a wide screen
│           │   ├── fight-show.tsx            # The countdown and the fight, with the room out of focus around it. The final
│           │   │                             # tournament uses it too
│           │   │                             # describe-missing-moment-art.ts: stuns and hits that no generation has a picture for
│           │   ├── fight-scene.tsx           # Draws a recorded fight at any one moment; the fight lab uses it too
│           │   ├── read-fight-at.ts          # Where everybody was, and in what pose, at that moment
│           │   ├── read-flourish.ts          # The leap, flip or shove that makes a skillful move look better than an ordinary one
│           │   ├── follow-fight.ts           # Where the camera points
│           │   ├── venues/                   # The rooms fights are held in, which take turns by week: their pictures, and
│           │   │                             # place-on-painted-floor.ts, which fits the arena to each painted floor
│           │   │                             # near-fence.tsx, which fades in front of faces, wall-clock.tsx, and crowd/, the
│           │   │                             # three spectators in front of the fence and the managers behind it
│           │   ├── fight-call/               # "FIGHT!" exploding over the ring as the countdown ends, and who won
│           │   ├── fight-sounds/             # Which sound each blow makes, and playing them in time.
│           │   │                             # Phones start silent while a game display shows the game
│           │   ├── fighter-figure.tsx        # One fighter: shadow, body and name
│           │   ├── place-names.ts            # Keeps names from covering each other when fighters are close
│           │   ├── read-visible-condition.ts # Their face, sweat, bruises and marks at that moment
│           │   ├── step-to-contact.ts       # Moves an attacker's body for a moment, so that the blow meets its target
│           │   ├── fall-inside-cage.ts       # Moves a falling body away from the fence, so that it lies inside the cage
│           │   └── …                         # Who is drawn how is up to fighter-generations/
│           ├── win-conditions/
│           │   ├── victory-attempt-cinematic.tsx # Everybody watches a Wealth or Sinister Victory being tried
│           │   ├── final-tournament/         # A Domination Victory: the opening, the board, every fight, the champion
│           │   └── cinematics/               # The films, drawn on a canvas from painted pictures
│           │       ├── cinematic.ts          # What one is made of: shots with a start time, a drawing and a caption
│           │       ├── cinematic-screen.tsx  # Plays one, in step with everybody else, with its sound
│           │       ├── create-…-cinematic.ts # The shot list of each
│           │       ├── draw-…                # Rooms, people, rain and the car
│           │       └── pictures/, sounds/    # Registered by cinematic-pictures.ts and cinematic-sounds.ts
│           ├── court-case/                       # A lawsuit being heard, after the fight: both sides and each verdict
│           ├── use-shared-clock.ts               # How far along something everybody watches is, by the server's clock
│           └── post-game-results/            # The end, for phones and the game display: the winner celebrated, a panel for each manager, the
│                                             # story of the game (money week by week and its highlights), and every fighter
│
└── server/                                   # Everything that runs on the server
    ├── server.ts                             # Where the back end starts: creates the lobby and the active games,
    │                                         # and hands every new client to both
    ├── client-communications/                # What any client needs, whatever they are doing
    │   ├── active-pages.ts                   # Keeps each player on one page at a time, the one opened last
    │   ├── client-socket.ts                  # The type of a client's connection
    │   ├── fingerprint-browser-key.ts        # Turns the secret key a browser keeps into what the server knows it by
    │   ├── read-text.ts                      # Checks any text a browser sends
    │   └── when-client-has-gone.ts           # Tells a refresh apart from leaving
    ├── player-accounts/                      # Who somebody is from one visit to the next. Knows nothing of the
    │   │                                     # lobby or a game
    │   ├── identify-player.ts                # Device and name to player, joining devices once confirmed
    │   ├── player-account.ts                 # One connection's player: keeping their record up to date
    │   ├── likely-match.ts                   # Who a newcomer might be. player-name.ts compares names
    │   ├── passkeys.ts                       # Making and checking passkeys
    │   ├── read-passkey-owner.ts             # Whose passkey signed in
    │   ├── recent-passkeys.ts                # Who showed a passkey lately, so the next page need not ask again
    │   ├── admin-players.ts                  # Who has admin access
    │   ├── describe-device.ts, describe-passkey.ts, summarize-profile.ts # Records in words people read
    │   ├── find-merge-candidates.ts          # Which two records might be one person, for the lab
    │   ├── handle-account-messages.ts        # Saving a profile, getting it back, and joining devices
    │   ├── player-records.ts                 # What is kept. database-player-records.ts keeps it
    │   └── …-for-tests.ts                    # Records in memory, and a stand-in for a phone's passkey
    ├── developer-labs/                       # Passes that open the lab pages to known players
    ├── player-connections-lab/               # Who is connected (in memory), and the lab's report, for admins only
    ├── player-journey/                       # Writes down the steps players take, deletes old ones, and adds them up into a report
    ├── matchmaking-lobby/
    │   ├── matchmaking-lobby.ts              # Online players, games being created
    │   └── handle-lobby-messages.ts          # Connects lobby messages to the lobby
    ├── game-display/                         # Serves the shared screens: which games they can show, and the chosen one
    ├── manager-options-lab/                  # One connection, one lab game: checks what the lab's controls send
    └── game/
        ├── active-games.ts                   # The entry: which games are running, and who is in which
        ├── handle-game-messages.ts           # Connects game messages to the player's game, and knows which of
        │                                     # a player's connections are in it instead of in the lobby
        │                                     # Everything below is pure rules & simulation (no transport/UI code)
        ├── game.ts                           # One game
        ├── game-state.ts                     # The full truth of a game; never sent to a browser
        ├── game-clock.ts                     # The game's own time, which stands still during a pause
        ├── disconnected-players.ts           # Pausing for somebody who is missing, and the vote to drop them
        ├── drop-manager.ts                   # Takes a manager out: their staff and fighters are free again
        ├── manager-options-lab/              # The lab's game: a real one whose opponents are always ready, which can be edited
        ├── wait-for-managers-to-arrive.ts    # Holds week 1 back until every browser has its pictures, or time is up
        ├── deal-portraits.ts                 # Gives managers the face they chose, or any, and professionals one to keep
        ├── create-player-game-view.ts        # Picks what one player is allowed to see
        ├── create-game-display-view.ts       # Picks what the whole room is allowed to see
        ├── create-playbacks.ts               # How far along the fight, film or tournament on show is
        ├── publish-news.ts                   # Notes what makes the news
        ├── fight-publicity.ts                # Who is famous in this week's fight, and how much more it pays
        ├── write-newspapers.ts               # Turns that into newspapers, one for each fighter, with the words
        ├── identify-manager.ts               # Copies only who a manager is, without their secrets
        ├── identify-people.ts                # The same for fighters and professionals, without their secrets or contract
        ├── manager-record.ts                 # What each manager has been through, added up week by week, for the results
        ├── final-tournament/                 # Who fights in it, and the bracket
        ├── game-settings.ts                  # Configuration & tuning values
        ├── game-setup/                       # Generate random fighters and employees, initialise game state
        ├── week-loop/                        # week-stages.ts holds the order; one file per stage:
        │                                     # - set-up-new-week: job seekers, schedule-fights: the fights of this and the
        │                                     #   next four weeks, book-fighters: who fights, by publicity, and
        │                                     #   plan-battle-royales: the big fights. How many
        │                                     #   fight in which week is in shared-game-rules/fight-sizes.ts
        │                                     # - last week report
        │                                     # - manager options: wait until all are ready or time is up
        │                                     # - resolve orders before the fight
        │                                     # - victory attempts: everybody watches, then the game is won or goes on
        │                                     # - final tournament: played to the end when somebody has paid for one
        │                                     # - pre-fight news: one newspaper after another
        │                                     # - fight day: run the week's fight(s)
        │                                     # - resolve orders at the end of the week
        │                                     # - court-cases: the lawsuits whose three weeks are over are heard
        │                                     #   (hold-trials decides them), and reminders until then
        │                                     # - set-up-new-week also sends report-progress: what is still going on
        │                                     # - end of week updates: wages, contracts, loans, jail
        ├── manager-decisions/                # One manager's command: read it, check it, then change a bet, a loan
        │                                     # or a lawsuit's evidence, or accept an order
        └── manager-and-employee-abilities/   # resolve-orders.ts and individual ability files:
                                              # train-fighter, offer-contract, dope-fighter, poison-fighter,
                                              # assault-fighter, murder-fighter, guard-fighter, do-surveillance,
                                              # investigate-manager, prosecute-manager, research-fighter,
                                              # promote-fighter, sell-drugs, take-a-dive, wealth-victory,
                                              # domination-victory, sinister-victory, give-up.
                                              # What several share: attempt-attack, kill-fighter,
                                              # report-on-fighter, order-participants.
                                              # Work of several weeks: start-long-job, carry-on-following
                                              # (agents and hitmen), sell-drugs, list-employees-on-job
```

---

## Pictures

Every picture is downloaded before it is needed, starting when the page opens: the entrance and the lobby first, then what the office needs at the start of a game, then the rest.

To add one, put the file beside the screen that shows it, register it in that feature's `…-pictures.ts` file with `registerImage`, and show it with `GamePicture`. Registering is what puts it on the preloader's list, and gives the preloader and the screen the same address. A test fails when a picture is not registered, or is used through `next/image` or a stylesheet's `url()`, because the preloader would not know the address.

Give `width` as the largest size it is ever shown at, or `isReadyMade` for small art that is already the right size. Register sounds with `registerSound`. Other media can join the same queue: call `gambitAssets.register` with a `download` function.

A fighter's portrait is a look, from `shared-types/game/fighter-look.ts`: names for their body, face, hair, shorts and wraps. The server deals it, and their portrait and their body in the arena are both put together from it. All fighter pictures share one canvas of 1024 by 1280 pixels, so the pieces fit without any measuring.

To add a haircut, a face, shorts or wraps, or another batch of pictures:

1. Add the source files to the lists in `scripts/prepare-fighter-art.mjs` and run it with the folder that holds the studio's pictures. It replaces every picture in `fighter-art/`, so that folder has to hold all of them, not only the new ones. For a new pose, compare the head, shins and feet with the standing fighter, and correct a different size in `poseSizes`.
2. Add the name to its list in `fighter-look.ts`. New fighters then get it, and a test fails while a picture for it is missing.

`use-fighter-art.ts` decodes only the pictures that the fighters in the current fight can need.

---

## The game guide

Every explanation of how something works is a topic in `client/ui/game-guide/topics/`. A screen does not write its own: it shows `<GameGuide rootTopicId="…" />`.

- A topic has a title, a one or two sentence summary, a few points, and the ids of related topics. Topics all sit side by side, so one can be linked from several others.
- Start general and link to detail. Keep each topic short: `topic.ts` sets the limits.
- Numbers come from the game's rules, not typed in, wherever the client may import them. Those measured by running fights are in `measured-effects.ts`.
- The compiler rejects a link to a topic that does not exist. `game-guide.test.ts` rejects one that cannot be reached from the top, a repeated title and a topic that is too long.
- When a rule of the game changes, change its topic in the same change.
- `simple-mode-topics.ts` says which topics Simple mode leaves out and which it words differently. A test fails when a topic it shows mentions something that is not in that game.
- Live facts about this game, such as a chance for the people chosen or what is owed, stay on the screen they belong to.

## Dependency Rules (for Humans & AI Agents)

```text
app ──► client/ui ──► client/server-communications ──► shared-types
           ├──► shared-game-rules ──► shared-types
           └──► fight-simulation ──► shared-types
instrumentation ──► server/server.ts ──► server/client-communications ──► shared-types
                                    ├──► server/matchmaking-lobby ──► server/game/active-games.ts
                                    └──► server/game ──► shared-game-rules, fight-simulation ──► shared-types
```

1. `shared-types/` imports nothing from `client/`, `server/`, or `app/`. `shared-game-rules/` and `fight-simulation/` import only from `shared-types/`.
2. `client/ui/` reads state and triggers actions through `client/server-communications/`; it never imports from `server/`.
3. `server/client-communications/` serves the whole app, so it never imports from the lobby or the game.
4. `server/matchmaking-lobby/` starts games only through `server/game/active-games.ts`.
5. `server/game/` never imports from the lobby. Only `handle-game-messages.ts` may talk to clients; the rest is pure domain logic that knows nothing about WebSocket or HTTP. Each player is only ever sent their own `PlayerGameView`.
6. Everything a browser sends is checked where it arrives, in the `handle-…-messages.ts` files. Manager commands are read by `manager-decisions/read-manager-command.ts`.
7. `app/` only wires Next.js routes to `client/` views and `server/` handlers.
8. Use relative imports inside a module, and `@/` between modules.

`eslint.config.mjs` enforces the import boundaries for `shared-types`, `shared-game-rules`, `fight-simulation`, `client` and `server`, so `pnpm lint` fails when one is crossed.

Tests sit next to what they test. Tests that need both the client and the server live in `tests/`.

# 7. Client UI and Assets

Sources: `client/`. All game screens are redrawn from the single state object the server sends, except the fight, which each client plays back from its schedule.

## Which screen shows

Login → Lobby → Game. Inside a game, the first match wins:

1. A video is playing.
2. The final tournament bracket is showing.
3. The game is finished: post-game screen.
4. Otherwise by stage: Manager Options, Pre Fight News, Fight Day.

A client named `Game Display`, or a manager who has given up, sees the big-screen version of Manager Options.

## Login and lobby

- Leaving the page asks for confirmation. Phones get a fullscreen button.
- The name and a timestamp-based id are kept in `localStorage` (`clientName`, `clientId`).
- The lobby shows connected players, games being created (create, join, leave, ready, start, cancel), active games to rejoin, and global chat.

## Manager screen

- **Headbar**: time left, a ready dot per rival, "Finished Turn?" checkbox, money (minus the planned bet), action points.
- **Next Fight**: this week's fighters, each with a bet box (Small, Medium, Large; press again to remove).
- **Your Fighters**: marked if they are in the fight.
- **Employees**: highlighted while they have an action point.
- **Buttons**: Loan Shark, Known Fighters, Manager Options, Other Managers, Try To Win, Game Explanation.
- **Job Seekers** and **Activity Log**.

### Modal cards

| Card              | Contents                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Fighter           | Stats, contract, abilities usable on them                                                                              |
| Employee          | Profession, skill, contract, abilities                                                                                 |
| Job Seeker        | Terms asked, Offer Contract                                                                                            |
| Managers, Manager | Known facts about rivals, abilities usable on them                                                                     |
| Ability           | Image, description, cost, source and target pickers, evidence checkboxes (prosecute), weekly offer (contract), confirm |
| Loan Shark        | Debt, borrow, pay back. Debt limit $500                                                                                |
| Last Week Report  | Opens by itself every week except week 1                                                                               |
| Win Options       | The three victories                                                                                                    |
| Game Explanation  | Rules text in 42 categories                                                                                            |

Hidden stats show as unknown. Learned stats show as `value (weeks since learned)`.

An out-of-time sound plays at 5 seconds left.

### Big screen version

Time left, managers with ready state, this week's fighters, and job seekers.

## Pre-fight news

A newspaper slides in for each item with a headline, message and a picture chosen by news type.

## Fight screen

- Arena images in two layers, behind and in front of the fighters. The octagon is drawn at 63.8% of the width.
- Each fighter is one still image per pose, flipped by facing direction, with name and spirit face above: 0 😨, 1 😟, 2 😐, 3 🙂, 4 😁, 5 😈.
- The face is replaced during an affliction: sick 🤮, flinching 😖, hallucinating 😱.
- A fighter on a rampage, at high or low energy, or suffering an affliction is tinted.
- Commentary announces knockouts and the winner. The Game Display reads it aloud with speech synthesis.
- A debug clock was left in the bottom right corner.
- Countdown, then "Fight!" animation (400 ms in, 800 ms hold, 400 ms out), time left, and the winner's name.
- **Fighter states drawer** (left): known stats, plus icons for poisoned, injured, doped, taking a dive, hallucinating. The icons show for **every** fighter, even facts the manager never discovered.
- **Managers' bets drawer** (bottom): who bet on whom, and size.
- **Money rain**: one coin per $10 won.
- A sound toggle appears on phones when a Game Display is connected. Portrait phones are asked to rotate.

### Fighter image sizes

Width × height in arena units. The **Idle** size also drives collision and reach in the simulation.

| Pose        | Default | Fast     | Muscle   |
| ----------- | ------- | -------- | -------- |
| Idle        | 41 × 89 | 48 × 82  | 57 × 94  |
| Walking     | 41 × 89 | 47 × 84  | 64 × 98  |
| Punching    | 65 × 76 | 67 × 82  | 78 × 94  |
| Kicking     | 87 × 78 | 73 × 92  | 86 × 104 |
| Defending   | 50 × 81 | 48 × 81  | 54 × 94  |
| Blocking    | 51 × 77 | 43 × 82  | 59 × 101 |
| Dodging     | 45 × 71 | 51 × 72  | 54 × 63  |
| Taking Hit  | 49 × 76 | 43 × 75  | 56 × 88  |
| Recovering  | 41 × 61 | 44 × 59  | 57 × 70  |
| Victory     | 51 × 78 | 49 × 126 | 58 × 139 |
| Knocked Out | 82 × 25 | 83 × 30  | 82 × 38  |

The Default skin has no idle image and uses `walking.png`.

## Post-game screen

Winner and type of victory, then each player's image, money and fighters with stats, and a button back to the lobby.

## Look

- Panel blues `#1d6b7d` and `#2b849a`; background gradient `#03151f` to `#012a3f`.
- Fonts: Nunito for text, Bangers for fight text, Tinos for the newspaper.
- Phone breakpoint 650 px. Maximum game height 850 px.

## Assets

Paths under `source-code/client/`.

| Folder                                                          | Contents                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `images/fight-view/fighter/{default,fast,muscle}-skin/`         | One PNG per pose                                                               |
| `images/fight-view/arena/`                                      | `fight-arena-behind.png`, `fight-arena-in-front.png`                           |
| `images/fight-view/state/`                                      | `dive`, `doped`, `hallucinating`, `injured`, `poisoned`                        |
| `images/fight-view/`                                            | Coins, `fight.png`, `sound-toggle.png`, `direction.png`                        |
| `images/manager-view/abilities/`                                | One image per ability (prosecute is `sue-manager.jpg`)                         |
| `images/pre-fight/`                                             | Newspaper, and one picture per news type                                       |
| `images/icons/`                                                 | Money, action points, fights, wins, managers, loan shark, turn phone and so on |
| `images/pre-game/`, `images/global/`, `images/end-game-assets/` | Lobby art, login background, tournament board                                  |
| `sound-effects/`                                                | `punch`, `critical-strike`, `dodge`, `block`, `fight`, `out-of-time`           |
| `videos/`                                                       | Below                                                                          |

| Video                                                               | Length used (seconds) |
| ------------------------------------------------------------------- | --------------------- |
| `final-tournament.mp4`                                              | 21                    |
| `sinister-victory.mp4`                                              | 78                    |
| `fail-sinister-victory1.mp4`, `fail-sinister-victory2.mp4` (random) | 66, 45                |
| `wealth-victory.mp4`                                                | 50                    |
| `fail-wealth-victory.mp4`                                           | 31                    |
| `domination-victory.mp4`                                            | 37                    |
| `default-victory.mp4`                                               | 35                    |

Unused: `robot.jpg`, `in-jail.jpg`, `taken-to-jail.jpg`, `gather-evidence.png`, and the `original-sizes` folder. The Fast and Muscle skin folders also contain source GIFs of _Super Street Fighter 2_ characters, so check the rights to the fighter art before releasing the remake.

## Developer builds

- **fight-test**: runs fights in the browser with preset or edited fighters.
- **testing-grounds**: checks retreat directions and decision weights visually.

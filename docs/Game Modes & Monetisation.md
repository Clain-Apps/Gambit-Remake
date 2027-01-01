# Game Modes & Monetisation

**Only Simple mode is built.** The rest records the idea, and what is proposed so far, as of 28 December 2026. The full game is Advanced mode.

## Why

- A new player, especially one who does not play many games, can be put off by how complicated Gambit seems.
- The game is unusual, so people should be able to try it before being asked to pay.
- Advanced mode is the game as intended. The other modes exist to lead people to it.

## Modes

| Mode     | Purpose                                         | Play                                 | Price |
| -------- | ----------------------------------------------- | ------------------------------------ | ----- |
| Tutorial | Show that the game is not as hard as it looks   | Alone, scripted, no timer            | Free  |
| Simple   | Enjoy a real match against others, then outgrow | Multiplayer, with fewer things to do | Free  |
| Advanced | The full game                                   | Multiplayer, unchanged by this idea  | Paid  |

Anybody can skip ahead. A mode is recommended, never forced. Advanced has no tutorial: losing to somebody who understands it better is the reason to learn it.

## Tutorial (steps 1 and 2 built)

Who it is for and how a player arrives at it is in [Player Journey](Player%20Journey.md).

It first shows how small the game loop is, then that skill matters in it. The screens look like the whole game, but only the next step can be taken. Every fight plays out the same way each time.

1. Bet on one of two fighters about whom nothing is known. The pick loses, so it is clear that guessing is not a skill.
2. Research both, see that one is much better, and bet again. The fight shows what each of the four stats does.
3. Sign a fighter, train them, and earn from their win.

## Simple (built)

Simple removes things from Advanced. It does not change how anything left in it works. The line: **what a manager can do personally, plus one person to hire, the Thug.**

| In                                    | Out                                                                 |
| ------------------------------------- | ------------------------------------------------------------------- |
| Betting and watching the fight        | Trainer, Talent Scout, Private Agent, Drug Dealer, Hitman, Promoter |
| Researching fighters                  | Lawyer, court, evidence and jail                                    |
| Contracts, wages and training         | Doping, poison, murder, surveillance, drug sales and taking a dive  |
| Thug: guard a fighter, or assault one | Loan shark                                                          |
| Domination Victory and giving up      | Wealth and Sinister Victories                                       |

The host picks the mode in the lobby, and Advanced is preselected. `shared-game-rules/game-modes.ts` says what each mode has.

What follows from the line:

- Only a Promoter raises publicity, so it is not shown at all.
- Professionals are drawn as in Advanced and only the Thugs among them look for work, so some weeks there is no Thug to hire.
- Nothing can find out anything about a rival, so their card shows only their face and whether they are ready.
- Injuries from training, fights and assault stay. With no courts, nothing punishes an assault.

It will probably be unbalanced. Play it, and judge from that. Things to watch:

- How long a match takes. Domination opens in week 12 and is decided three weeks later.
- Whether enough fighters get signed for the tournament, which needs eight across all managers.
- Whether assault is too strong when nothing can punish it.
- Whether a player without money has anything to do without the loan shark.

## Payment (later)

A payment gateway in front of Advanced mode. It is not being built yet.

To decide then: a group of friends may include one who has paid and others who have not. One idea is that a match is unlocked for everybody when the person who creates it has paid.

## Saved players (later)

A player starts as a guest, with nothing to sign up for. A sign-in to keep progress across devices can be offered later, and is needed once people pay.

Keep them with the Framework's `database` module, which is PostgreSQL through Prisma. Turn it on when saved players are built.

## Order of building

Simple was built first. Still to build:

1. Tutorial
2. Saved players
3. Payment

## Kids mode, a future idea

Decided by the owner on 1 January 2027: Gambit is not a children's game, and kids mode is left out for
now. Nothing in the game is built for it or waits for it. This keeps the thinking for if it is ever wanted.

### What it would have to solve

| The problem            | In the game now                                         | In kids mode                                             |
| ---------------------- | ------------------------------------------------------- | -------------------------------------------------------- |
| **Gambling**           | Bets with made-up money, and the first thing it teaches | No betting. Points for a right call, which buy nothing   |
| **Crime**              | Drugs, poison, murder, threats and bribes               | None                                                     |
| **Violence**           | Blood, bruises, wounds and knockouts                    | None of those: a fighter gives up                        |
| **Pictures and words** | The alley, the cellar and the crime                     | A sports hall and a sports page                          |
| **Paying**             | Nothing to pay for yet                                  | No way to pay                                            |
| **Talking**            | Free chat with anybody                                  | Set phrases only                                         |
| **Recording**          | How they play, unless they say no                       | Only what running the game needs, unless a parent agrees |

What is left is the point of it: pick the better fighter, train them, and win the tournament.

### What it would need first

1. **Its own introduction**, because betting is what the present one teaches.
2. **Art that does not exist**, for nearly every screen.
3. **Legal advice.** Whether calling fights for points is still simulated gambling differs by country,
   and so does what may be recorded about a child.
4. **A way to tell who is who.** A registered provider could confirm that somebody is an adult, and the
   game would keep only that answer and its date. What tables with both adults and children play has to
   be decided too.

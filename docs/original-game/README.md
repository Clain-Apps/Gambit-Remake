# The Original Gambit: Reference

This folder describes the **old** Gambit game so that nobody has to read the old codebase again. It records what the old game actually does, including its bugs. It is not a plan for the remake.

**Open only the file you need.** Each one stands on its own.

| File                                                                   | Read it when you are working on                                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [1-game-overview.md](1-game-overview.md)                               | What the game is, how a week plays out, how you win                                   |
| [2-code-structure.md](2-code-structure.md)                             | How the old code is split up, and where each part belongs in the remake               |
| [3-week-loop-and-economy.md](3-week-loop-and-economy.md)               | Setup, stages, betting, contracts, wages, loans, job seekers, all tuning numbers      |
| [4-abilities.md](4-abilities.md)                                       | Every ability: cost, timing, targets, odds, effects, news; lawsuits; victory attempts |
| [5-fight-engine.md](5-fight-engine.md)                                 | Arena, fighter stats, attacks, movement, retreat, timers, final tournament            |
| [6-fighter-ai-formulas.md](6-fighter-ai-formulas.md)                   | The exact probability formulas behind each fighter decision                           |
| [7-client-ui-and-assets.md](7-client-ui-and-assets.md)                 | Screens, panels, modals, fight view, images, sounds, videos                           |
| [8-server-and-multiplayer.md](8-server-and-multiplayer.md)             | Lobby, socket events, state sent to clients, disconnects                              |
| [9-known-bugs.md](9-known-bugs.md)                                     | Where the old code does not do what it was meant to do                                |
| [10-unreleased-rework-and-ideas.md](10-unreleased-rework-and-ideas.md) | The later, unmerged rework branch and the idea backlog                                |

## Source

- Repository: <https://github.com/daniel-clain/gambit>
- Files 1 to 9 describe branch `main` at commit `e893a8d` (10 December 2024).
- File 10 describes branch `fight-update-rework` at commit `3119eac` (24 December 2024). It was never merged. It is newer and changes many numbers, so **check file 10 before copying a fight, payout, lawsuit or affliction number into the remake**.
- Paths are relative to `source-code/` in the old repository unless stated otherwise.

## How far to trust it

- All game logic on `main` was read in full. Images, videos and test bodies were not reviewed, and the rework branch was read for its main differences only.
- Claims marked **(run)** were confirmed by running the old code. Everything else comes from reading it.
- Where the old code disagrees with its own in-game text, the code is described and the difference is listed in file 9.

## Conventions

- `random(a..b)` is the old `randomNumber({from, to})`: `Math.round(Math.random() * (b - a) + a)`. It includes both ends, but **each end is half as likely** as the values between. So `random(1..3)` gives 1, 2, 3 at 25%, 50%, 25%.
- "Weighted pick" is the old `selectByProbability`: options with a zero or missing weight are dropped, then one is drawn in proportion to weight. It returns nothing if no option is left.
- `skill` is an employee's skill level, 1 to 3.
- "Manager" means a player.

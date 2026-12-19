# 10. The Unreleased Rework, and Ideas

## Part 1: the `fight-update-rework` branch

81 commits after `main`, ending 24 December 2024. Never merged. It holds the author's **latest intentions**, so prefer its numbers when the two disagree, but expect unfinished edges.

Only the main differences were read. Open the branch itself before relying on a detail not listed here.

### The fight is computed in advance

This is the most useful idea to carry over.

1. The server simulates the whole fight at once, on a virtual clock in 1 ms steps, using a queue of actions with a resolve time.
2. The result is a schedule: for each fighter, a list of `{startTimeStep, state}` entries, plus a commentary schedule, the last time step and the result.
3. It is sent **once**, with a start time 3 seconds ahead. Clients play it back by comparing the clock with the start time.
4. To pause, the server records the current time step. To resume, it sends a new start time plus that step.

Payload aim: under 100 KB, with a warning above 500 KB.

Lessons in the author's notes:

- Schedule every step from the start time, never from the previous timer, or clients drift.
- Late or reconnecting clients should skip to the current step.
- Device clocks still differed by about half a second.
- Preload every image before the fight.
- The client can see the result in advance, since it arrives with the schedule.

### Changed numbers

| Rule                               | `main`                                   | Rework                                             |
| ---------------------------------- | ---------------------------------------- | -------------------------------------------------- |
| Bet base winnings                  | 150                                      | 350                                                |
| Winning bet                        | 2 × bet                                  | 1.2 × bet, see below                               |
| Owning the winner                  | 100, then +20% of winnings per publicity | `400 + 400 × publicity / 2`, separate from the bet |
| Main Event                         | × 3 on everything                        | × 2 on bet winnings only                           |
| Fight limit                        | 120 s + 10 s per fighter                 | 120 s, or 180 s for a Main Event                   |
| 3 fighters from                    | Week 7                                   | Week 6                                             |
| 4 fighters from                    | Week 15                                  | Week 11                                            |
| Victory attempts from              | Week 20                                  | Week 15                                            |
| Sinister and Domination cost       | $10,000                                  | $5,000                                             |
| Fighter contract length            | 5 or 6 weeks                             | 7 or 8 weeks                                       |
| Talent Scout research              | 2 + skill                                | 3 + skill, and publicity can be learned            |
| Sell Drugs per skill               | $50                                      | $200                                               |
| Poison: death, hallucinating, sick | 10 / 30 / 60                             | 5 / 35 / 60                                        |

```text
bet winnings = (350 + 10 × total publicity + 1.2 × bet) × (1 + 0.2 × number of fighters)
               × 2 in a Main Event
```

**Sinister Victory** now compares total skill, `thug skill + 2 × hitman skill`, and needs more than the average of rivals who are neither retired nor in jail.

**Wealth Victory** fails only if a rival has at least as much total lawyer skill **and** more money.

**Lawsuits** now take a share of the rival's money. Each guilty verdict adds `15% × severity / (1 + earlier verdicts)` and `0.4 weeks × severity / (1 + earlier verdicts / 2)`. Severity: doping 0.8, assault 1, drugs 1, poison 1.2, murder 1.5. The prosecutor receives the whole fine, any sentence rounding to 1 week or more means jail, and the rival's lawyer skill counts 30 instead of 25.

**Investigate Manager** can also reveal a rival's 5 latest log entries.

### Afflictions with character

Sick, injured and hallucinating fighters now visibly act it.

| Affliction    | Configured effects                                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Injured       | Starting stamina -50%; strength and fitness -40%; takes 20% more damage; 40% chance to flinch for 1 s after hitting, being hit or blocking; rampage chance up by a fifth |
| Sick          | 10% chance per decision to stop and be sick for 1 s; aggression -60%; starting and maximum spirit -2; energy regain -50%; deals 20% less damage                          |
| Hallucinating | 10% chance per decision of a 5 s episode: intelligence 1, and swings at nothing; +10 rampage chance; 20% faster on a rampage; more desperate retreats                    |

Sick fighters also start with 30% energy. They are configured to lose 20% strength and fitness, but the code uses the injured value, 40%.

### Randomness

`randomNumber` no longer rounds on this branch. Whole numbers come from an explicit `round(...)` at each call, so chance rolls such as `random(0..100)` are now fractional unless rounded.

### Changed fighting

- The critical strike is renamed **kick**.
- `speed = round(3 + aggression × 0.2 - strength × 0.2 + fitness × 0.5)`, minimum 1, halved at low energy or when diving.
- Energy cost: punch 3, kick 4. Regain per second: `0.2 + fitness × 0.2 + aggression × 0.1`, plus 0.5 on a rampage.
- Recover gives `1 + fitness / 10` stamina.
- Attack timings (ms): punch 100 / 100, then 330 + 440 on a hit or 430 + 640 on a miss. Kick 200 / 240, then 440 + 530 or 540 + 730. All scale with speed.
- Rampage chance uses `aggression × spirit × 1.5`, with bonuses for a landed attack (+10) and a knockout (+15), and -5 at low energy.
- New 1-second memories: just landed an attack, just took a hit, just recovered. A target is dropped after 3 seconds.
- Fighters use less random retreating when trapped, and go around flankers instead of between them.
- Text commentary announces knockouts and the winner.

### Other changes

Backend moved to `source-code/backend/`, React 19, GitHub Actions deploy, asset preloader, new guarded news types, and no news repeats.

### Problems still open on the branch

From its `main.todo`:

- Strong fighters are too fast.
- Everyone circles when flanked; only clever fighters should.
- Lawsuits are too strong, but hard to get.
- Fighters start on a rampage.
- Reconnecting can create duplicate timers.
- The tournament board shows results before the match.

## Part 2: how fighters were meant to think

**Clever fighters** avoid being flanked, check behind them, recover when it is safe, let others fight it out, hit turned backs, block then counter, play safe when weak, and wait for rampages to burn out.

**Stupid fighters** miss who is targeting them, pick fights with stronger opponents, attack with no energy, rarely block or dodge, follow their emotions, and miss openings.

The author's verdict on the attack formula: "the logic is too complex, it could be a lot simpler."

## Part 3: idea backlog

Collected from `main.todo` and `notes/`. None of these exist in the old game.

**Betting and fights**

- Pay by odds, so backing an underdog pays more.
- Vary the number of fighters from week to week.
- Fights where a manager's next fighter enters when the last is knocked out, or where fighters of one manager team up.
- See next week's fighters in advance.
- In a Main Event, back 3 fighters.
- Cap publicity, and rest fighters after a fight.

**Fighters**

- Retire after 3 losses in a row.
- Injury and poisoning that last several weeks, or permanently harm intelligence.
- Happiness and recovery stats.
- Damage linked to aggression.

**Managers and crime**

- Blackmail: sell evidence, including back to the culprit.
- A thief who steals a share of a rival's money.
- Guards who may gather evidence, and who also prevent doping.
- Surveillance on yourself, to catch enemy agents and hitmen.
- Talent scouts who discover unknown fighters, and who help with contract offers.
- Wages that rise with staff numbers; unpaid staff leave.
- The loan shark kills fighters on a second offence, or removes broke players.
- Earn a little money with spare action points.

**Random events**: doping checks, fan attacks on famous fighters, food poisoning, a dealer arrested, training injuries.

**Presentation**

- Private messages between players.
- A commentator.
- Music that builds as time runs out or debt grows.
- Choose your manager picture.
- Explain why an option is unavailable.
- Generate rules text from the real configuration values.

**Technical**: save the game at the start of each round, so a crash can be recovered.

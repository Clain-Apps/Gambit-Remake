# 10. Ideas and Intent

What the author wanted from the game, beyond what was built. Sources: `main.todo`, `notes/`, and `probability-resolver/what does intelligent and stupid do`.

## Part 1: how fighters were meant to think

**Clever fighters** avoid being flanked, check behind them, recover when it is safe, let others fight it out, hit turned backs, block then counter, play safe when weak, and wait for rampages to burn out.

**Stupid fighters** miss who is targeting them, pick fights with stronger opponents, attack with no energy, rarely block or dodge, follow their emotions, and miss openings.

The author's verdict on the attack formula: "the logic is too complex, it could be a lot simpler."

**Afflictions** should show their impact, and be interesting and different from each other. The plan, from `notes/rework batch updates/brainstorming/sick, hallucinating, injured`, partly unbuilt:

| Affliction    | Planned effects                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Hallucinating | Intelligence -50%, stops to punch at anything, damage +10%, energy recovery +50%, desperate retreat +50%, rampage +50%         |
| Injured       | Starting and maximum stamina -2, damage taken +50%, does nothing while wincing in pain, rampage +50%                           |
| Sick          | Aggression down (by half, or to 1), starting and maximum stamina -2, damage dealt -50%, stops to be sick, energy recovery -50% |

## Part 2: what the author still wanted to fix

- Strong fighters are too fast.
- Everyone circles when flanked; only clever fighters should. Dumb, aggressive ones should go straight in.
- Fighters sometimes start on a rampage.
- Lawsuits are too strong, but hard to get.
- Late in the game, employee abilities are too cheap.
- Pausing and reconnecting during a fight is unreliable, and can create duplicate timers.
- Device clocks differ by half a second to a second.
- The tournament board shows results before the match.
- Phones are slow, and need images loaded before the game starts.

## Part 3: idea backlog

None of these exist in the old game.

**Betting and fights**

- Pay by odds, so backing an underdog pays more.
- Vary the number of fighters from week to week, instead of only growing.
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
- Music that builds as time runs out or debt grows.
- Choose your manager picture.
- Explain why an option is unavailable.
- Generate rules text from the real configuration values.

**Technical**: save the game at the start of each round, so a crash can be recovered.

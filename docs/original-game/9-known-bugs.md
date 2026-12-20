# 9. Known Bugs and Mismatches

Where the old code does not do what it was evidently meant to do. Decide for each one whether the remake should keep the actual behaviour or the intent. **(run)** means it was confirmed by running the old code; the rest come from reading it.

## Rules and economy

| Actual behaviour                                                                                                                                                                             | Likely intent                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| When any fighter dies, **every manager who does not own him loses the last fighter in their list**, and everyone loses one unrelated known fighter. The dead fighter stays in the known list | Remove only the dead fighter    |
| A draw takes the bet, then another 90% of it, while the log promises a 90% refund: $1,000 with a large bet becomes $50                                                                       | Refund 90% of the bet           |
| Any jail sentence lasts one week. The code has `weeksRemaining = 1` where it needed `==`                                                                                                     | 1 to many weeks                 |
| The loan shark's "injured" effect is cleared in the same update                                                                                                                              | Injured for the next fight      |
| Main Event fighters are picked as usual                                                                                                                                                      | Top 10 fighters                 |
| The Main Event announcement promises triple winnings; bets pay double                                                                                                                        | One or the other                |
| Failing a Sinister Victory only costs the money                                                                                                                                              | Lose the game, as its text says |
| One guilty verdict for doping, assault, drugs or poison never means jail, because the sentence rounds to 0                                                                                   | Unclear                         |
| The prosecution text says one doping offence costs 24%; the code takes 12%                                                                                                                   | -                               |
| Publicity never falls                                                                                                                                                                        | Unclear. Backlog asks for a cap |
| The profession maximums are ignored                                                                                                                                                          | Limit each profession           |
| Repeated assault, or poison with the same result, is wasted money                                                                                                                            | -                               |
| Money can go negative, with no penalty                                                                                                                                                       | Backlog: staff leave            |
| The doping text says it lowers intelligence; it does not                                                                                                                                     | Lower intelligence              |

## Fight

| Actual behaviour                                                                                                                       | Likely intent                  |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| If every fighter dies before the fight, the fight never reports that it finished, so the week appears to hang                          | A draw                         |
| The boundary check never returns its answer, so nothing stops a fighter walking out of the arena **(run)**                             | Stay inside                    |
| A moving fighter can never dodge or block, because the check looks for an action called `move`, which does not exist                   | Defend while moving            |
| A sick fighter **takes** 20% less damage                                                                                               | Deals 20% less                 |
| Sick fighters lose 40% strength and fitness; the setting says 20%                                                                      | 20%                            |
| Passive recovery of stamina and spirit stops for good after a fighter's first combat                                                   | Resume after a pause in combat |
| Having a target makes attacking less likely (`= +10` instead of `+=`)                                                                  | More likely                    |
| A fighter pinned in front, who has just learned of an enemy behind, always turns around (division by zero gives an infinite weight)    | A small chance                 |
| Flags for just blocked, just dodged and recent action are never set, so counter-attack logic is dead                                   | Counter-attacks                |
| Defend's +6I against a rampaging enemy has no effect (`+` instead of `+=`)                                                             | Hide from rampages             |
| A diving attacker is harder to block or dodge                                                                                          | The reverse                    |
| Walking fighters decide every 20 ms, so a "10% chance per decision" of being sick or hallucinating is close to certain                 | Now and then                   |
| Escaping from between two enemies reuses a direction from an earlier time                                                              | A fresh direction              |
| Rounding can put the random draw past the last option, which crashes the fight. 1 in 400 fights with a hallucinating fighter **(run)** | Pick the last option           |

## Client, server and crashes

| Problem                                                                 | Notes                                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------------ |
| No server-side checks at all                                            | A modified client can do anything                      |
| Rivals' queued abilities are sent to every manager                      | Readable in the browser                                |
| The fight's result arrives before the fight plays                       | Readable in the browser                                |
| Fight data is far larger than intended                                  | About 500 KB for 4 fighters **(run)**. See file 5      |
| Pausing and reconnecting in a fight can create duplicate timers         | Recorded in the author's notes                         |
| Rarely, everything happens several times (fast movement, repeated news) | Cause unknown; suspected duplicate timers or instances |
| Investigate Manager can crash                                           | Recorded in the author's bug notes                     |
| Device clocks differ, so clients play the fight up to a second apart    | Recorded in the author's notes                         |
| The news stage cannot pause                                             | -                                                      |

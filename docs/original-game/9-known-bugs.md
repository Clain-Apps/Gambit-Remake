# 9. Known Bugs and Mismatches

Where `main` does not do what it was evidently meant to do. Decide for each one whether the remake should keep the actual behaviour or the intent. **(run)** means it was confirmed by running the old code; the rest come from reading it.

"Fixed" means the rework branch corrected it.

## Rules and economy

| Actual behaviour                                                                                                                                                                                       | Likely intent                                    | Rework                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | --------------------------------------------------------- |
| When any fighter dies, **every manager who does not own him loses the last fighter in their list**, and everyone loses one unrelated known fighter. The dead fighter stays in the known list **(run)** | Remove only the dead fighter                     | Not fixed                                                 |
| A draw takes the bet plus another half: $1,000 with a large bet becomes $250 **(run)**                                                                                                                 | Refund half the bet                              | Not fixed: takes another 90% while promising a 90% refund |
| Any jail sentence lasts one week **(run)**. The code has `weeksRemaining = 1` where it needed `==`                                                                                                     | 1 to many weeks                                  | Not fixed                                                 |
| "Taking a dive" is never cleared, so it lasts for the rest of the game **(run)**                                                                                                                       | One fight                                        | Fixed                                                     |
| Taking a dive barely helps: the fighter still wins 43% of even fights **(run)**                                                                                                                        | Nearly always lose                               | Changed: he idles more often. Effect not tested           |
| The loan shark's "injured" effect is cleared in the same update **(run)**                                                                                                                              | Injured for the next fight                       | Not fixed                                                 |
| The final tournament takes the 8 **lowest** win rates **(run)**                                                                                                                                        | Top 8                                            | Fixed                                                     |
| Main Event fighters are picked as usual                                                                                                                                                                | Top 10 fighters                                  | Not fixed                                                 |
| Wealth Victory compares with rivals' total                                                                                                                                                             | Average, as its text says                        | Rewritten                                                 |
| Failing a victory only costs the $10,000                                                                                                                                                               | Lose the game (Sinister), or lose money (Wealth) | Not fixed                                                 |
| Publicity never falls                                                                                                                                                                                  | Unclear. Backlog asks for a cap                  | Not fixed                                                 |
| The profession maximums are ignored                                                                                                                                                                    | Limit each profession                            | Not fixed                                                 |
| Prosecution's description promises +$100 per accusation and accusations without evidence                                                                                                               | Never built                                      | Not built                                                 |
| Poison odds are 10/30/60; the text says 10/40/50                                                                                                                                                       | -                                                | Changed to 5/35/60                                        |
| Repeated assault or poisoning of a fighter is wasted money                                                                                                                                             | -                                                | Assault, sickness and hallucination now report "already"  |
| Money can go negative, with no penalty                                                                                                                                                                 | Backlog: staff leave                             | Not fixed                                                 |

## Fight

| Actual behaviour                                                                                                   | Likely intent                    | Rework                                                                                          |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Flags for just blocked, dodged, hit, attacked and recent action are never set, so all counter-attack logic is dead | Counter-attacks and openings     | Mostly fixed, using timers                                                                      |
| Passive recovery of stamina and spirit never runs                                                                  | Slow recovery out of combat      | Rewritten: 1 stamina every 2 s. Not tested                                                      |
| Attacks always use the longer "miss" timings                                                                       | Faster follow-up after a hit     | Fixed                                                                                           |
| "Do nothing" is only possible as a first action                                                                    | Patience for clever fighters     | Fixed                                                                                           |
| A movement direction of exactly 0 (straight up) counts as "no direction" and stops the move                        | -                                | Not checked                                                                                     |
| Defend's +6I against a rampaging enemy has no effect (`+` instead of `+=`)                                         | Hide from rampages               | Not fixed                                                                                       |
| A hallucinating attacker is **harder** to dodge, and a diving attacker harder to block                             | The reverse                      | Changed: the hallucinating rule is gone, and the diving rule still makes divers harder to block |
| `isFacingCoords` returns true when facing **away**                                                                 | Misnamed. Its callers rely on it | -                                                                                               |

## Client and crashes

| Problem                                                                 | Notes                                                             |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Researching your own fighter crashes                                    | The client offers it, but the server looks only in known fighters |
| Investigate Manager can crash                                           | Recorded in the author's bug notes                                |
| Poison can crash reading a missing employee's `skillLevel`              | Recorded in the author's bug notes                                |
| News about a guarded fighter has no picture, or the wrong one           | Fixed in the rework                                               |
| Failing a Wealth Victory plays the winning video                        | Fixed in the rework                                               |
| Fighter markers for "direction based on" never show                     | The value is never set                                            |
| Phones lag in fights                                                    | Full state every 60 ms. Fixed by the rework's design              |
| Rarely, everything happens several times (fast movement, repeated news) | Cause unknown; suspected duplicate timers or instances            |
| No server-side checks at all                                            | A modified client can do anything                                 |

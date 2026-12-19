# 1. Game Overview

## Premise

Gambit is a multiplayer game about an underground fight club. Players are **managers**, not fighters. Each week a few fighters brawl in an octagon, every fighter for themselves, and managers try to profit by:

- betting on the winner;
- signing fighters and earning when they win;
- hiring professionals to train, promote, guard, spy, poison, assault, murder or sue.

The fights run themselves. Players only influence who is in the fight and in what condition.

Players use their own phones or browsers. An optional shared big screen joins the lobby as a client named exactly `Game Display` and only shows public information. The game is real-time with a shared timer per stage. All state lives in server memory, with no saves.

## A week

1. **New week setup.** Job seekers appear, and the week's fighters are chosen.
2. **Manager options** (3 minutes or more). Everyone acts at once: spend action points, hire, bet, borrow. Ends on the timer, or when every manager ticks "Finished Turn?".
3. **Sabotage and training resolve.** Most abilities happen now.
4. **Victory attempts** play a video, and may end the game.
5. **Pre-fight news.** A newspaper reports what happened, without naming who did it.
6. **Fight day.** Countdown, live fight, money rain for the winners.
7. **End of week.** Contract offers, drug sales and lawsuits resolve, then wages, loan interest and expiring contracts.

Week 1 starts with 2 fighters per fight. Later fights have 3, then 4. From week 16, occasional 10-fighter "Main Events" triple all winnings.

## What a manager has

- **$750** and **3 action points** a week. Each employee adds 1 action point that only that employee can spend.
- Fighters and employees under contract, each with a weekly wage and a number of weeks left.
- Known fighters and rival managers. Their stats are hidden until researched or investigated, and show how many weeks old the information is.
- Evidence of rivals' crimes, a loan, an activity log, and one bet per week.

## Professions

| Profession    | Abilities                                                              |
| ------------- | ---------------------------------------------------------------------- |
| Trainer       | Train Fighter                                                          |
| Promoter      | Promote Fighter                                                        |
| Talent Scout  | Research Fighter, Offer Contract                                       |
| Thug          | Guard Fighter, Assault Fighter                                         |
| Private Agent | Poison Fighter, Do Surveillance, Research Fighter, Investigate Manager |
| Drug Dealer   | Sell Drugs; also needs to be employed before anyone can dope or poison |
| Hitman        | Poison Fighter, Murder Fighter                                         |
| Lawyer        | Prosecute Manager                                                      |

The manager personally can: Dope, Train, Research, Offer Contract, Take A Dive, Give Up, and attempt the three victories.

## Winning

| Victory        | How                                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sinister**   | Pay $10,000 from week 20. Wins if your thugs and hitmen are strong enough compared with rivals.                                                                                 |
| **Wealth**     | Pay $10,000 from week 20. Wins if your money and lawyers are large enough compared with rivals.                                                                                 |
| **Domination** | Pay $10,000 from week 20, with at least 8 fighters under contract across all managers. Starts an 8-fighter knockout tournament. Whoever owns the winning fighter wins the game. |
| **Default**    | Be the last manager who has not given up.                                                                                                                                       |

Exact checks are in [4-abilities.md](4-abilities.md).

## The core tension

- Information is scarce and goes stale, so research and spying compete with direct action for action points.
- Sabotage works, but a private agent may catch it and turn it into a lawsuit.
- Guards protect your fighter but cost thug action points that could be used to assault.
- Rivals see who you bet on and how big the bet is (small, medium, large), never the amount.
- Loans keep you alive early, at the cost of 10% weekly interest and violence against your fighters.

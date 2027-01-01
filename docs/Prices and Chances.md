# Prices and Chances

What every ability costs, how long it takes and how likely it is to work. The numbers live in `src/shared-game-rules/`: `ability-definitions.ts` (prices), `ability-outcomes.ts` (chances) and `long-jobs.ts` (durations). The original game's numbers are in [original-game/4-abilities.md](original-game/4-abilities.md).

## The idea

- **This week's fight stays quick.** Betting, training, doping, assault, poison and guarding are over within the week.
- **Bigger plans take weeks**, and everything with a date is on the schedule. Whoever does the work does nothing else until it is over.
- **Somebody who can be hurt by a plan gets a chance to answer it.** The one exception on purpose: a rival is never told that they are being watched.

## Long jobs

| Ability           | Price                            | How long                                                  | Chance                                                                                                                                      |
| ----------------- | -------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Do Surveillance   | $75                              | 3 weeks                                                   | 50 / 60 / 70% for each crime (skill 1 / 2 / 3)                                                                                              |
| Murder Fighter    | $500                             | Up to 3 weeks, each equally likely                        | 70 / 75 / 80% once, on any fighter who is not yours. Guards who are there that week bring it down to 20 / 25 / 30%, less 5% per guard skill |
| Prosecute Manager | $200                             | Trial 3 weeks later                                       | 50% for each crime, 15% more or less for each point of lawyer skill                                                                         |
| Sell Drugs        | $400                             | 2 weeks, or 3 when 3 or more dealers are selling anywhere | Always brings back $700 / $1,000 / $1,300, so $300 / $600 / $900 profit                                                                     |
| Any victory       | $8,000 (Wealth), $4,000 (others) | Decided 3 weeks later, from week 12                       | Follows from everybody's money, staff and fighters at that moment                                                                           |

If somebody's contract ends before the job does, they stay for it. The price goes up by their weekly pay for the missing weeks, and those weeks cost no wages. For a Wealth or Sinister Victory this keeps all Lawyers, or all Thugs and Hitmen.

**Being followed.** Every week that a Private Agent or a Hitman follows a fighter, that fighter's manager has a 40% chance of hearing about it, in the same words for both. About one murder in three is preceded by a warning.

**Selling drugs** is a crime in every week that the dealer is away. Two weeks bring in as much as two of the earlier one-week sales did, so a dealer is worth the same as before, but the money is out of reach until then. It is lost when the manager goes to jail, because the dealer leaves. More competition no longer lowers the income: it costs a week, which takes a third off the weekly profit.

**Answers.** While a lawsuit or a Wealth Victory is pending, a Lawyer is among the job seekers every week, as long as one is free. While a Sinister Victory is pending, a Thug or a Hitman is.

## Within the week

| Ability             | Price | Was  | Chance (skill 1 / 2 / 3) | Was            |
| ------------------- | ----- | ---- | ------------------------ | -------------- |
| Assault Fighter     | $40   | $10  | 65 / 70 / 75%            | 80 / 85 / 90%  |
| Poison Fighter      | $60   | $150 | 75 / 80 / 85%            | 90 / 95 / 100% |
| Investigate Manager | $30   | $50  | Always, 1 fact per skill |                |

Unchanged: Research $5, Train $5, Guard $5, Promote $30, Dope $40, Take A Dive $200.

An injured fighter wins only 11% of even fights and a poisoned one 19 to 26%, so an assault for $10 was by far the best deal in the game while poison was the worst.

## Learning skill

Every fighter starts with 1 to 5 skill. A training session that hurts nobody has a 5% chance to add 1 for good, whoever trains them, and a fight has a 10% chance for everybody in it, win or lose. The numbers are in `skill-rules.ts`. What skill does in a fight is in [Fight Simulation](Fight%20Simulation.md).

## Is a lawsuit worth it?

Three weeks of surveillance and a trial cost about $400 with wages. Against a rival who commits a crime every week and has no lawyer, the fine pays that back when they have roughly $3,500 or more. Against a poorer rival it is a way to hurt them, not to earn: with a skill 2 agent and lawyer they go to jail about half of the time, and lose their Thugs, Hitmen and Drug Dealers.

## Keeping staff

An employee cannot be asked to stay. In the final week of their contract 50% of them ask for a new one, for the usual pay. Each later week somebody who used to work for a manager has a 15% chance to come back to them, at most one a week, without anybody else hearing about it. Accepting takes no action.

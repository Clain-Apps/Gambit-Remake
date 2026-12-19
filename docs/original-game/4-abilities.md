# 4. Abilities

Sources: `game-components/abilities-general/` (effects), `client/client-abilities/client-abilities.ts` (targets), `client/front-end-service/ability-service-client.ts` (who can use what).

## Rules shared by all abilities

- Every ability costs **1 action point**, except Give Up (0).
- Money and action points are deducted **when selected**. There is no refund if it fails later.
- The **source** is the manager or an employee. By default the first employee with an action point is chosen, then the manager. Offer Contract prefers the manager.
- "Once per target" stops the same manager using it twice on the same target in a week.
- All limits (targets, costs, required staff, week) are checked **only in the client**.
- If a target died earlier in the same batch, the ability fails with "found dead".

**Timing**

| When         | Meaning                                                              |
| ------------ | -------------------------------------------------------------------- |
| Instant      | Straight away, during Manager Options                                |
| Before fight | When the Manager Options stage ends, so it affects this week's fight |
| End of week  | After the fight                                                      |

## Summary

| Ability             | Money  | When                | Who                                  | Valid target                                 | Once per target  |
| ------------------- | ------ | ------------------- | ------------------------------------ | -------------------------------------------- | ---------------- |
| Train Fighter       | 5      | Before fight        | Manager, Trainer                     | Any fighter                                  | Yes              |
| Research Fighter    | 5      | Instant             | Manager, Talent Scout, Private Agent | Any fighter                                  | No               |
| Offer Contract      | 0      | End of week         | Manager, Talent Scout                | Job seeker, or fighter asking for a contract | Yes              |
| Promote Fighter     | 30     | Before fight        | Promoter                             | Own fighter                                  | Yes              |
| Guard Fighter       | 5      | Instant             | Thug                                 | Own fighter                                  | No               |
| Assault Fighter     | 10     | Before fight        | Thug                                 | Other's fighter in the fight                 | No               |
| Poison Fighter      | 150    | Before fight        | Private Agent, Hitman                | Other's fighter in the fight                 | No               |
| Murder Fighter      | 500    | Before fight        | Hitman                               | Other's fighter in the fight                 | Yes              |
| Dope Fighter        | 40     | Before fight        | Manager                              | Any fighter in the fight                     | Yes              |
| Take A Dive         | 200    | Before fight        | Manager                              | Own fighter in the fight                     | Yes              |
| Do Surveillance     | 50     | Before fight, first | Private Agent                        | Other's fighter in the fight, or rival       | Yes              |
| Investigate Manager | 50     | Instant             | Private Agent                        | Rival                                        | No               |
| Sell Drugs          | 200    | End of week         | Drug Dealer                          | None                                         | -                |
| Prosecute Manager   | 500    | End of week         | Lawyer                               | Rival, plus chosen evidence                  | Yes              |
| Three victories     | 10,000 | Before fight        | Manager                              | None                                         | From week 20     |
| Give Up             | 0      | Instant             | Manager                              | None                                         | Needs $0 or less |

"Other's fighter" means any fighter you do not own, including unowned ones. **Poison and Dope** also need an employed Drug Dealer.

## Helping fighters

**Train Fighter.** Training progress rises by skill (1 for the manager). Every 2 points gives +1 strength or fitness, 50/50, permanently. Makes news if the fighter is in this week's fight.

**Promote Fighter.** Publicity rises by skill. It never falls. Publicity raises the chance of being picked to fight, the bonus on winning bets, and the owner's win bonus.

**Guard Fighter.** The thug guards for this week. Several guards add their skill together. Protects against assault, poison and murder, not doping.

**Dope Fighter.** 2% chance of death, or 10% if already doped this week. Otherwise the fighter is doped this week, and base aggression rises by 1 **permanently**.

**Take A Dive.** The fighter's aggression becomes 0 and speed halves, unless on a rampage. Never cleared afterwards. It makes little difference: in simulation a diving fighter still won 43% of even fights **(run)**.

## Sabotage

Success means `random(0..100)` is below the number shown:

| Attack  | Unguarded      | Guarded                                |
| ------- | -------------- | -------------------------------------- |
| Assault | 75 + 5 × skill | 15 - 5 × total guard skill + 5 × skill |
| Poison  | 85 + 5 × skill | 15 - 5 × total guard skill + 5 × skill |
| Murder  | 65 + 5 × skill | 15 - 5 × total guard skill + 5 × skill |

Assault makes the fighter injured this week.

Poison draws `random(0..100)` on success: below 10 the fighter dies, below 40 they hallucinate, otherwise they are sick. That is roughly 10%, 30%, 60%. The in-game text says 10%, 40%, 50%.

Murder removes the fighter from the game. So do death by poison and by overdose.

## Information

**Research Fighter** reveals hidden stats: 4 for the manager, `2 + skill` for a Talent Scout, `5 + skill` for a Private Agent. The 7 stats are strength, fitness, intelligence, aggression, number of fights, number of wins and manager. Stats already learned this week are skipped.

**Investigate Manager** reveals `skill` random items from: money, loan, employees, fighters, evidence.

Revealed values are snapshots. The UI shows them with the number of weeks since they were learned.

**Do Surveillance** marks one fighter or rival as watched for the week. It runs before all other abilities.

- When an illegal ability runs **by a watched manager** (or their staff) or **on a watched fighter**, the agent notices if `70 + 10 × skill` is above `random(0..100)`.
- Noticing creates a piece of evidence that the watcher keeps.
- Illegal abilities: assault, dope, poison, murder, and selling drugs. Selling drugs can only be caught by watching the manager.
- Only the latest watcher counts if several watch the same target. If both the manager and the fighter are watched, both checks run.

| Ability    | Name of the crime                         |
| ---------- | ----------------------------------------- |
| Sell Drugs | supplying illegal substances              |
| Dope       | administering performance enhancing drugs |
| Poison     | administering with intent to harm         |
| Murder     | solicitation to commit homicide           |
| Assault    | solicited assault                         |

## Money

**Sell Drugs** returns `(50 × skill + 250) - (50 × sellers - 1)`, where `sellers` counts every dealer selling this week, including this one. Alone that is $251, $301 or $351, a profit of $51, $101 or $151 after the $200 cost.

## Lawsuits: Prosecute Manager

1. The lawyer picks a rival and pieces of evidence. News of the lawsuit appears the same week. The trial resolves at the end of the week.
2. Each piece of evidence is tried separately. Guilty if `random(0..100)` is below `50 + 30 × your total lawyer skill - 25 × their total lawyer skill`.
3. Each guilty verdict adds a sentence and fine, where `n` is the number of pieces submitted **for that crime**, so repeated evidence multiplies quickly:

| Crime           | Weeks       | Fine       |
| --------------- | ----------- | ---------- |
| Doping          | 0.3         | $600       |
| Poison          | 0.4 × n     | $600 × n   |
| Assault         | 0.5 × n     | $500 × n   |
| Supplying drugs | 1 + 0.6 × n | $2,000 × n |
| Murder          | 3 × n       | $7,000 × n |

4. The rival loses the full fine (money can go below zero). The prosecutor gets half.
5. The evidence is used up.
6. If the total is **over 1 week**, the rival is jailed and all their Drug Dealers, Hitmen and Thugs leave.

## Victory attempts

Each costs $10,000, deducted when selected, and is available from week 20. Only one manager can attempt a given victory in the same week. Trying again in a later week is allowed.

**Sinister Victory.** The client requires at least one Hitman. Strength is `thugs + 2 × hitmen`. You win if yours is **more than half the average** of the other managers.

**Wealth Victory.** The client requires at least one Lawyer. You win if both are true:

- your money (after paying the $10,000) is at least half of the other managers' money **added together**;
- your number of lawyers is at least half of the other managers' lawyers added together.

The code calls these averages, but they are totals.

**Domination Victory.** The client requires at least 8 contracted fighters across **all** managers. It starts the final tournament described in [5-fight-engine.md](5-fight-engine.md). The winner is the owner of the winning fighter, who may not be the manager who paid.

Failing Sinister or Wealth plays a failure video and loses the $10,000. The descriptions threaten more (losing the game, or losing money), but nothing else happens.

**Give Up** retires the manager and makes news. They then watch as if they were the Game Display.

## News types

`fighter was assaulted`, `guards protect fighter from being assaulted`, `fighter died from poison`, `guards protect fighter from being poisoned`, `fighter murdered`, `fighter` (used for guarded murder attempts), `fighter has gone up in strength or fitness`, `fighter is doped up`, `fighter died of overdose`, `fighter is sick`, `fighter is hallucinating`, `fight event next week`, `manager prosecuted`, `manager retired`.

News never names the manager behind an attack.

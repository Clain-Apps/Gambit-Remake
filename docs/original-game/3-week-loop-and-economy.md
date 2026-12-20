# 3. Week Loop and Economy

Sources: `game-settings/game-configuration.ts`, `game-setup.ts`, `week-controller/`.

## Starting a game

- The game begins 1 second after it is created, at week 1.
- Each manager starts with **$750** and **3 action points**, and a random image (Fat Man or Moustache Man).
- **30 fighters**: strength `random(1..4)`, fitness `random(1..4)`, aggression `random(1..5)`, intelligence `random(1..10)`, publicity 0.
- **Fake history**: 90 simulated past fights of 2 to 4 fighters. The winner is a weighted pick using `round(fitness + strength + aggression / 2 + intelligence)`. This only fills in fights and wins.
- **40 professionals**, skill `random(1..3)`. First the minimum of each profession, then weighted picks up to 40. The configured maximums are never enforced.

| Profession    | Minimum | Maximum (unused) | Weight |
| ------------- | ------- | ---------------- | ------ |
| Lawyer        | 2       | 5                | 1      |
| Thug          | 5       | 9                | 4      |
| Drug Dealer   | 4       | 7                | 2      |
| Talent Scout  | 6       | 9                | 5      |
| Private Agent | 2       | 7                | 2      |
| Hitman        | 2       | 5                | 1      |
| Promoter      | 3       | 6                | 3      |
| Trainer       | 4       | 7                | 4      |

Names come from a list of 98 male first names, shuffled, with player names removed. "Jake" is in the list twice, so two people can share a name.

## Exact order of a week

`WeekController.startWeek`:

1. New week setup.
2. **Manager Options** stage.
3. Run abilities marked "End Of Manager Options Stage". Surveillance first.
4. Play a victory or failed-victory video, if any.
5. Run the final tournament, if one was started, then its video.
6. If someone has won: show the post-game screen, and delete the game after 20 seconds. Otherwise continue.
7. **Pre Fight News** stage.
8. If more than one manager started and only one has not given up, that manager wins by Default Victory.
9. **Fight Day** stage, including paying out bets.
10. Run abilities marked "End Of Week". Contract offers first.
11. End of week updates.
12. Next week.

## 1. New week setup

### Main event

If this week and next week are not events, and the week is later than 15, there is a 20% chance that **next** week is a Main Event. It is announced as news for 5 seconds. A Main Event has 10 fighters, and bet winnings are doubled. The announcement says "top 10 fighters" and "tripled", but they are picked like any other week, and the code doubles.

### Job seekers

Each week: `3 + (players - 2)` professionals and `2 + (players - 2)` fighters.

Professionals leave the pool while seeking work, and return at the end of the week if not hired. Their terms are fixed by profession:

| Profession    | Weeks              | Weekly cost |
| ------------- | ------------------ | ----------- |
| Drug Dealer   | 2 + `random(1..4)` | $20 × skill |
| Hitman        | 1 + `random(1..2)` | $30 × skill |
| Private Agent | 2 + `random(1..3)` | $20 × skill |
| Lawyer        | 1 + `random(1..2)` | $20 × skill |
| Promoter      | 2 + `random(1..4)` | $10 × skill |
| Talent Scout  | 1 + `random(1..6)` | $5 × skill  |
| Thug          | 5 + `random(1..4)` | $10         |
| Trainer       | 6 + `random(1..5)` | $5 × skill  |

Fighter job seekers are random living fighters without a contract. Their weekly cost: let `half = round((strength + fitness + intelligence + aggression) / 2)`; cost is `half + random(0..half)`. They ask for 7 or 8 weeks.

### This week's fighters

| Week       | Fighters |
| ---------- | -------- |
| 1 to 5     | 2        |
| 6 to 10    | 3        |
| 11 onwards | 4        |
| Main Event | 10       |

Weighted pick by `1 + publicity`, excluding dead fighters and last week's fighters.

### What managers learn

Every manager adds this week's fighters and the fighter job seekers to their known fighters, with all stats hidden.

## 2. Manager Options stage

Seconds = 180 plus all that apply (one value per column):

| Week    | Extra | Fighters | Extra | Players | Extra |
| ------- | ----- | -------- | ----- | ------- | ----- |
| over 10 | 10    | 3        | 10    | 3       | 10    |
| over 15 | 20    | 4        | 30    | 4       | 30    |
| over 20 | 40    | over 4   | 60    | over 4  | 50    |

Ends at zero, or on the next one-second tick once every manager who has not given up is ready.

## 3. Pre Fight News stage

Shows each news item for 3 seconds, or its own duration. It cannot be paused.

## 4. Fight Day and payouts

The fight lasts at most 120 seconds, or 180 in a Main Event, after a 3 second countdown. See [5-fight-engine.md](5-fight-engine.md).

### Bets

One bet per manager per week, on one fighter. It can be changed or removed until the stage ends.

| Size   | Share of money |
| ------ | -------------- |
| Small  | 10%            |
| Medium | 30%            |
| Large  | 50%            |

The amount is worked out and deducted **when the fight ends**, from whatever money the manager has then.

### Winnings

```text
winnings = 0
if your bet won:
    winnings += (350 + 10 × total publicity of all fighters in the fight + 1.2 × bet amount)
                × (1 + 0.2 × number of fighters)
                × 2 in a Main Event
if you own the winner:
    winnings += 400 + 400 × winner's publicity / 2
```

The owner's share does not depend on betting, and is not doubled in a Main Event.

Examples, starting from $1,000 with a large bet in a 2-fighter week:

| Situation                                      | Money afterwards                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| Bet wins, no publicity                         | $1,830                                                                          |
| Bet wins on your own fighter with publicity 3  | $2,872                                                                          |
| Same, in a Main Event (10 fighters)            | $7,380                                                                          |
| No bet, your own fighter with publicity 3 wins | $2,000                                                                          |
| Draw                                           | $50 (bug: the message promises 90% of the bet back, the code takes another 90%) |

Afterwards the winnings screen shows for 8 seconds if anybody won money, otherwise 2 seconds.

## 5. End of week updates

For each manager, in this order:

1. Clear bet, ready flag, "being prosecuted" and surveillance.
2. Set action points to 3, or 0 if in jail.
3. Release people whose contract is at 0 weeks. Employees return to the pool. Fighters become free, and the manager keeps full knowledge of them.
4. Take 1 week off every contract. Any that reach 0 are announced as expiring after the coming week. Expiring fighters can be recontracted during it; employees cannot.
5. Pay all wages. Money can go below zero.
6. Reset each employee to 1 action point.
7. Age all known information by one week.
8. Update the loan.
9. Update jail.

Then for the game:

1. Roll the event flag forward.
2. Return unhired job seekers.
3. Clear fighter effects: guards, injured, doping, sick, hallucinating, surveillance, taking a dive. **Publicity is never cleared.**
4. Shrink extreme stats. Each of strength, fitness and aggression above 8 has a 25% chance to drop: from 8 to 10, `round(stat - (stat - 8) × 0.2)`; above 10, `round(stat - (stat - 10) × 0.5)`. Strength and fitness are checked on their effective value, aggression on its base value.
5. Clear old news.

## Contracts

- You offer a weekly cost. The number of weeks is fixed by the candidate.
- Offers resolve at the end of the week, before the updates above, so **the first wage is paid the same week they join**. A contract of N weeks gives N weeks of use and N payments.
- An offer is rejected if it is below `goal cost × t`, where `t = (random(0..5) + 5) / 10`, so between 50% and 100% of the asking price. Offering the full price always passes.
- If several managers pass, the highest weekly cost wins. Ties are random.
- Recontracting a fighter replaces the current contract.

## Loan shark

- The client limits debt to $500. The server does not check.
- 10% interest a week, rounded.
- Pay back at least $50 a week. A loan taken this week is excused.
- Missing 1 week gives a warning.
- From the 2nd missed week on, each week one random fighter you own permanently loses 2 strength, fitness or intelligence. He is also marked injured, but that is cleared in the same update, so it has no effect. With no fighters, nothing happens.
- Borrowing again lowers the "paid back this week" counter by the amount borrowed.

## Jail

While in jail a manager has 0 action points; employees can still act. Sentences are meant to last several weeks, but always last exactly one. See [9-known-bugs.md](9-known-bugs.md).

# 5. Fight Engine

Sources: `game-components/fight/`, `game-components/fighter/fighter-fighting/`, `week-controller/final-tournament/`.

## Flow of a fight

1. Each fighter is set up: full stats, random facing direction.
2. Fighters are placed evenly on a circle of radius 150 around (372, 177.5). The first is on the right; the rest go clockwise.
3. 3 second countdown.
4. Each fighter repeatedly decides and performs an action. The full UI state is sent every 60 ms.
5. The last fighter not knocked out wins. If `120 + 10 × fighters` seconds pass, it is a **draw**. In the final tournament the fighter with the most stamina wins instead.
6. Two seconds later the result is final. Everyone gains a fight, the winner gains a win.

## Arena

The arena is 782 × 355 units. `x` grows to the right, `y` grows **upwards** from the bottom. Angles: 0 is up, 90 is right, 180 is down, 270 is left.

Corners, clockwise from the left: leftTop (16, 261), topLeft (248, 355), topRight (535, 355), rightTop (760, 265), rightBottom (793, 113), bottomRight (567, 0), bottomLeft (223, 0), leftBottom (0, 113).

A fighter's coordinates are the middle of their feet. Distance to an edge is measured from a shifted point: half the Idle image width for left and right edges, 0.4 of it for diagonals, 10 units up for the top diagonals and 20 units up for the top edge.

## Stats

Base stats are strength, fitness, aggression and intelligence. Publicity is separate.

**Effective stats in a fight**, with changes applied in the order listed:

| Stat         | Changes                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| Strength     | Sick × 0.4; injured × 0.4; doped × 1.3 + 1; rounded                        |
| Fitness      | Sick × 0.4; injured × 0.4; doped × 1.25 + 1; rounded                       |
| Intelligence | Hallucinating × 0.5; doped × 0.8; rounded                                  |
| Aggression   | Taking a dive: 0 unless on a rampage; doped + 3; rampage × 1.6; sick × 0.6 |

**Derived**

```text
speed       = round(2 + aggression × 0.5 - strength × 0.3 + fitness × 0.9 - (5 if sick))
              halved if energy <= 1, or if taking a dive and not on a rampage; minimum 0
max stamina = round(2 + base strength × 0.8 + base fitness × 0.5 + base aggression × 0.2
              - (2 if sick or injured))
max spirit  = 5
max energy  = 10
```

**Starting values**: full stamina, spirit 3, energy 10. If sick or injured: 80% stamina, spirit 2, energy 8.

**Skin**: Muscle if strength is above 5 and at least equal to fitness. Fast if fitness is above 5 and higher than strength. Otherwise Default. Skin changes image size, and so reach.

**What each resource does**

- **Stamina** is health. At 0 the fighter is knocked out.
- **Spirit** is morale, 0 to 5, shown as a face beside the name. It drives attack, retreat, defence and rampages.
- **Energy** pays for attacks and fast movement. It regains `0.1 + fitness × 0.025` a second, plus 0.5 on a rampage.

"Low" stamina or spirit means under half of maximum. Low energy means 2 or less.

## Actions

| Action                         | Duration (ms)                                    | Result                                                  |
| ------------------------------ | ------------------------------------------------ | ------------------------------------------------------- |
| Punch                          | See below                                        | Energy -2, damage `0.5 + strength × 0.3`                |
| Critical strike (a kick)       | See below                                        | Energy -3, damage `1 + strength × 0.6`                  |
| Defend                         | 1000                                             | Much better chance to block or dodge                    |
| Move to attack, or any retreat | 1000, then decide again                          | Moves                                                   |
| Recover                        | `2500 - fitness × 150`, +1000 if sick or injured | At the end: stamina +1, energy +3, spirit +1 if below 3 |
| Check flank                    | 200                                              | Turns around                                            |
| Do nothing                     | 1000, +1000 if hallucinating                     |                                                         |

Damage is rounded to 1 decimal. Turning takes 100 ms before and 100 ms after. Attacking or defending turns to face the enemy first if needed.

### Attack timing (ms)

`fast(x)` means `x × (1 - speed × 0.017)`.

| Step                                 | Punch     | Critical strike |
| ------------------------------------ | --------- | --------------- |
| Warm-up                              | fast(20)  | fast(50)        |
| Strike pose, then the hit is decided | fast(150) | fast(350)       |
| After (meant for a hit)              | fast(400) | fast(500)       |
| After (miss)                         | fast(500) | fast(600)       |
| Cooldown (meant for a hit)           | 300       | 400             |
| Cooldown (miss)                      | 500       | 600             |

Low energy adds 200 to the cooldown. Because the steps are built before the attack happens, **the miss timings are always used**.

### Being attacked

The target must still be in striking range, or the attack misses. Otherwise the target makes a weighted pick of dodge, block or take hit ([6-fighter-ai-formulas.md](6-fighter-ai-formulas.md)). Being attacked interrupts whatever the target was doing.

| Response | Duration              | Target's spirit | Attacker's spirit |
| -------- | --------------------- | --------------- | ----------------- |
| Dodge    | fast(500) + fast(300) | +1              | -1                |
| Block    | fast(500) + fast(300) | +1              | -1                |
| Take hit | 600 + 400             | -1              | +1                |

### Rampage

Checked for the target after each hit taken, and for the attacker after each critical strike landed. A rampage starts if `random(0..100)` is below:

```text
aggression × spirit - energy missing - stamina missing
```

It lasts 5 seconds: aggression × 1.6, very fast movement, quick energy regain, no defending and no retreating. The code has a +10 bonus for knocking an enemy out, but it effectively never applies, because the attacker's own check does not pass the enemy in.

## Awareness

- A fighter sees every enemy on the side they are facing.
- They remember at most **one** enemy behind. The memory has three states: an enemy, "nobody there" (checked), or "unknown".
- Turning around stores the closest enemy they were just facing as the one behind.
- Being hit from behind, or passing another fighter, also updates the memory, for both fighters when passing.
- **Closest enemy** in all decisions means the closer of the one in front and the one remembered behind. An unseen attacker is not considered.
- **Flanked** means an enemy in front and a remembered one behind, both at "nearby" or closer.

### Distances

Measured between striking centres: a point 0.4 of the Idle image width in front of the fighter, and 0.7 of its height up.

| Name           | Distance                                  |
| -------------- | ----------------------------------------- |
| Striking range | Overlapping boxes of ±8 across and ±10 up |
| Close          | Up to 70                                  |
| Nearby         | Up to 150                                 |
| Far            | Up to 240                                 |
| Very far       | More                                      |

### Threat of an enemy

1 within 8 units, 0 beyond 240. In between, with `d` from 0 to 1 across that range: `1 - d^1.3`, or `1 - d^1.6` if that enemy is targeting this fighter.

### Opportunities

- **Attack opportunity**: the enemy is not targeting me, or is facing away, taking a hit, recovering or doing nothing.
- **Retreat opportunity**: the same, or the enemy is defending.
- **Defend opportunity**: I am facing the attacker, and am moving, recovering, defending or doing nothing. Otherwise dodge and block are impossible.

## Movement

- Each step is 2 units. Time between steps: `100 - speed × 4` ms, minimum 10.
- Speed modes:

| Mode      | Used for                                     | Step time | Energy per step |
| --------- | -------------------------------------------- | --------- | --------------- |
| Very fast | Desperate retreat, or any move on a rampage  | × 0.45    | 0.1             |
| Fast      | Strategic retreat                            | × 0.95    | 0.05            |
| Normal    | Move to attack                               | × 1       | 0               |
| Slow      | Cautious retreat (walks backwards, guard up) | × 1.25    | 0               |

With no energy left, the fast modes lose their bonus.

- **Move to attack** heads for the closest enemy's striking centre, and stops in striking range. If flanked by two enemies less than 50 units apart, it heads straight left or right for 2 seconds.
- Steps that would leave the arena are not taken. After 3 in a row the fighter turns away from the edge.
- Fighters do not collide with each other.

### Choosing a retreat direction

"Against an edge" is within 8 units. "In a corner" is within 12 units of two edges. A chosen edge direction is kept for 2 seconds while still possible.

| Situation                                         | Direction                                                                                                                       |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Not flanked, in the open                          | Straight away from the closest enemy                                                                                            |
| Flanked, in the open                              | Away from both, weighted by threat                                                                                              |
| Either of the above, with an edge within 70 ahead | Bent to run along that edge                                                                                                     |
| Not flanked, against an edge                      | Along the edge, whichever way is closest to "away"; if blocked, towards the corner furthest from the enemy; if blocked, trapped |
| In a corner                                       | Along the edge that leads furthest from the enemy; if blocked, trapped                                                          |
| Flanked, against an edge                          | Along the edge past one flanker; if blocked, between them; if blocked, trapped                                                  |

A direction is blocked if an enemy is within this angle of it: any angle in striking range, 70° when close, 50° nearby, 30° far. **Trapped** fighters cannot retreat and decide again at once, with extra weight on attacking and defending.

## Timers

| Timer                  | Length               |
| ---------------------- | -------------------- |
| On a rampage           | 5 s                  |
| Move action            | 3 s                  |
| Persist direction      | 2 s                  |
| Last combat action     | No limit (counts up) |
| Memory of enemy behind | No limit (counts up) |

They tick every 50 ms. "Move action" restarts with every new move, so it is normally about 1 second old when the next decision is made.

## Final tournament

1. Takes 8 fighters under contract, sorted by win rate. With more than 8 it takes the **worst** 8 by mistake **(run)**.
2. Quarter finals, numbering from 0 for the lowest win rate: 7 v 3, 5 v 1, 6 v 2, 4 v 0.
3. Semi finals: winners of matches 1 and 2, then 3 and 4. Then the final.
4. The bracket shows for 3 seconds before each fight, and 5 seconds at the end. Then the Domination Victory video plays.
5. A timeout goes to the fighter with the most stamina, so there are no draws.

## How original fights actually turn out

From running the old engine on a simulated clock, 400 fights per row **(run)**. Use this to check that the remake "feels" the same. Expect differences of a few percent between samples.

**Random starting fighters**

| Fighters | Median time to a winner | Middle 80% of fights | Draws |
| -------- | ----------------------- | -------------------- | ----- |
| 2        | 24 s                    | 13 to 55 s           | 1%    |
| 3        | 36 s                    | 20 to 84 s           | 3%    |
| 4        | 56 s                    | 31 to 114 s          | 5%    |

Rampages are rare with starting fighters: 0.2 to 0.5 per fight.

**Share of decisions, in 4-fighter fights**: move to attack 43%, strategic retreat 15%, punch 11%, defend 10%, critical strike 8%, cautious retreat 5%, check flank 5%, recover 3%, desperate retreat 1%.

**What wins a one-on-one fight.** The opponent has strength 3, fitness 3, aggression 3, intelligence 5. The fighter is identical except for the change shown.

| Change          | Wins     |
| --------------- | -------- |
| None            | 50%      |
| Strength 5      | 75%      |
| Fitness 5       | 58%      |
| Aggression 5    | 44%      |
| Aggression 1    | 52%      |
| Intelligence 10 | 62%      |
| Intelligence 1  | 27%      |
| Doped           | 63%      |
| Hallucinating   | 40%      |
| Taking a dive   | 43%      |
| Injured         | 6%       |
| Sick            | Under 1% |

So strength and intelligence matter most, aggression is a slight handicap, and a single assault, or poisoning that makes a fighter sick, almost decides a duel.

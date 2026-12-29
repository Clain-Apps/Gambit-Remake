# 5. Fight Engine

Sources: `game-components/fight/`, `game-components/fighter/fighter-fighting/`, `week-controller/final-tournament/`.

## The fight is computed in advance

This is the most useful idea to carry over.

1. The server simulates the whole fight at once, on a virtual clock in 1 ms steps. Each action sits in a queue with a time at which it resolves. A fighter with nothing in the queue decides what to do next.
2. The result is a **schedule**: for each fighter, a list of `{startTimeStep, actionName, soundMade, uiFighterState}` entries, plus a commentary schedule, the last time step and the result.
3. It is sent **once**, with a start time 3 seconds ahead. Clients play it back by comparing their clock with the start time.
4. The server keeps its own count in steps of 100 ms, and ends the fight at the last time step.
5. To pause, the server records the current step. To resume, it sends a new start time, again 3 seconds ahead, plus that step.

Lessons from the author's notes:

- Schedule every step from the start time, never from the previous timer, or clients drift.
- Late or reconnecting clients should skip to the current step.
- Device clocks still differed by about half a second.
- Preload every image before the fight.
- The client can see the result in advance, since it arrives with the schedule.

**The schedule is too big.** The aim was under 100 KB, but every 20 ms of walking adds an entry. In simulation a 4-fighter fight is typically about 500 KB of JSON, and one in ten is over 850 KB **(run)**. Send the start and end of each movement instead.

## Flow of a fight

1. Each fighter is set up: stamina, spirit, energy, random facing direction.
2. Fighters are placed evenly on a circle of radius 150 around (372, 177.5). The first is on the right; the rest go clockwise.
3. The fight is simulated and sent, then starts after 3 seconds.
4. Each fighter repeatedly decides and performs an action. One action per fighter resolves per step; being hit, blocking or dodging takes priority.
5. The last fighter not knocked out wins, idles for 1 second, then strikes a victory pose.
6. If 120 seconds pass (180 in a Main Event), it is a **draw**. In the final tournament the fighter with the most stamina wins instead.
7. Everyone gains a fight, the winner gains a win.

If every fighter is dead before the fight, the game sets a draw but never reports the fight as finished, so the week appears to hang.

## Arena

The arena is 782 × 355 units. `x` grows to the right, `y` grows **upwards** from the bottom. Angles: 0 is up, 90 is right, 180 is down, 270 is left.

Corners, clockwise from the left: leftTop (16, 261), topLeft (248, 355), topRight (535, 355), rightTop (760, 265), rightBottom (793, 113), bottomRight (567, 0), bottomLeft (223, 0), leftBottom (0, 113).

A fighter's coordinates are the middle of their feet. Distance to an edge is measured from a shifted point: half the Idle image width for left and right edges, 0.4 of it for diagonals, 10 units up for the top diagonals and 20 units up for the top edge.

## Stats

Base stats are strength, fitness, aggression and intelligence. Publicity is separate.

**Effective stats in a fight**, with changes applied in the order listed, then rounded:

| Stat         | Changes                                                                         |
| ------------ | ------------------------------------------------------------------------------- |
| Strength     | Sick × 0.6; injured × 0.6; doped × 1.3 + 1                                      |
| Fitness      | Sick × 0.6; injured × 0.6; doped × 1.2 + 0.8                                    |
| Intelligence | 1 during a hallucination episode, otherwise unchanged                           |
| Aggression   | Taking a dive: 0 unless on a rampage. Doped + 3; on a rampage × 1.6; sick × 0.4 |

Sick fighters were configured to lose only 20% strength and fitness, but the code reads the injured setting, 40%.

**Derived**

```text
speed       = round(3 + aggression × 0.2 - strength × 0.2 + fitness × 0.5), minimum 1
              halved at low energy, or when taking a dive and not on a rampage
max stamina = round(2 + base strength × 0.8 + base fitness × 0.5 + base aggression × 0.2)
max spirit  = 5 (3 if sick)
max energy  = 10
```

**Starting values**

|         | Normal | Injured | Sick |
| ------- | ------ | ------- | ---- |
| Stamina | Full   | 50%     | Full |
| Spirit  | 3      | 3       | 1    |
| Energy  | 10     | 10      | 3    |

**Skin**: Muscle if strength is above 5 and at least equal to fitness. Fast if fitness is above 5 and higher than strength. Otherwise Default. Skin changes image size, and so reach.

**What each resource does**

- **Stamina** is health. At 0 the fighter is knocked out.
- **Spirit** is morale, 0 to 5, shown as a face beside the name. It drives attack, retreat, defence and rampages.
- **Energy** pays for attacks and fast movement, and makes everything slower when low.

"Low" stamina or spirit means under half of maximum. Low energy means 2 or less. High energy means above 8.

**Passive recovery** runs every 2 seconds:

- Energy: `0.2 + fitness × 0.2 + aggression × 0.1`, plus 0.5 on a rampage. Halved when sick.
- Stamina + 1, and spirit moves 1 towards 3. These two only happen **until the fighter first attacks or is attacked**, because the timer that blocks them never expires.

## Actions

Most durations are scaled by this factor, written `fast(x)`:

```text
x × 1.5 × (1 - speed × 0.014)
  × 0.8 on a rampage
  × 1.3 at low energy and not on a rampage
  × 0.8 on a rampage during a hallucination episode
```

| Action                         | Duration (ms)          | Result                                                                  |
| ------------------------------ | ---------------------- | ----------------------------------------------------------------------- |
| Punch                          | See below              | Energy -3, damage `0.5 + strength × 0.3`                                |
| Kick                           | See below              | Energy -4, damage `1 + strength × 0.6`                                  |
| Defend                         | 1000                   | Much better chance to block or dodge                                    |
| Move to attack, or any retreat | 20, then decide again  | One small step                                                          |
| Recover                        | `2500 - fitness × 150` | At the end: stamina `1 + fitness / 10`, energy +3, spirit +1 if below 3 |
| Check flank                    | 200                    | Turns around                                                            |
| Do nothing                     | 1000                   |                                                                         |

The kick is called "critical strike" in the sound file and in some older text. Turning takes 100 ms before and 100 ms after. Attacking or defending turns to face the enemy first if needed.

### Attack timing (ms)

| Step                                 | Punch     | Kick      |
| ------------------------------------ | --------- | --------- |
| Warm-up                              | fast(100) | fast(200) |
| Strike pose, then the hit is decided | fast(100) | fast(240) |
| After a hit                          | fast(330) | fast(440) |
| Cooldown after a hit                 | fast(440) | fast(530) |
| After a miss, block or dodge         | fast(430) | fast(540) |
| Cooldown after those                 | fast(640) | fast(730) |

### Being attacked

The target must still be in striking range, or the attack misses. Otherwise the target makes a weighted pick of dodge, block or take hit ([6-fighter-ai-formulas.md](6-fighter-ai-formulas.md)). Being attacked interrupts whatever the target was doing.

| Response     | Duration              | Target's spirit | Attacker's spirit |
| ------------ | --------------------- | --------------- | ----------------- |
| Dodge        | fast(500) + fast(300) | +1              | -1                |
| Block        | fast(500) + fast(300) | +1              | -1                |
| Take hit     | fast(500) + fast(500) | -1              | +1                |
| Out of range | -                     | No change       | No change         |

Base damage is rounded to 1 decimal. An **injured target** takes 20% more. A **sick target** takes 20% less, by mistake: sick fighters were meant to deal 20% less.

### Rampage

Checked for the target after each hit taken, and for the attacker after each kick landed. A rampage starts if `random(0..100)` is below:

```text
aggression × spirit × 1.5 - missing stamina
  + 10 if they landed an attack in the last second
  + 10 during a hallucination episode
  + 15 if the enemy is now knocked out
  - 5 at low energy
all × 1.2 if injured
```

It lasts 5 seconds: aggression × 1.6, very fast movement, faster actions, quicker energy regain, no defending and no retreating.

## Afflictions with character

Injured, sick and hallucinating fighters visibly act it. These are extra options at each decision, sized to the chance shown.

| Affliction    | Chance per decision | When                                                              | What happens                                                                                                    |
| ------------- | ------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Injured       | 40%                 | Within 1 s of taking a hit or landing an attack, not on a rampage | Flinches for 1 s                                                                                                |
| Sick          | 10%                 | Not within 5 s of the last time                                   | Stops to be sick for 1 s                                                                                        |
| Hallucinating | 10%                 | Not already in an episode                                         | A 5 s episode: intelligence 1, can swing at nothing, more desperate retreats, and easier to send into a rampage |

A walking fighter decides every 20 ms, so "10% per decision" happens almost at once. Use a chance per second in the remake.

**During a hallucination episode** (5 s):

- Punch, kick and defend are offered even with nobody in reach, but their weight is × 0.1, also against an enemy who is in reach and also on a rampage.
- An attack on an enemy out of range misses: it costs its energy and makes the miss sound.
- Intelligence is 1. The setting says 50% less, but the code does not read it.
- The fighter is tinted (hue turned 240°) and has a 😱 face. There is no pose of its own.

## Awareness

- A fighter sees every enemy on the side they are facing.
- They remember at most **one** enemy behind. The memory has three states: an enemy, "nobody there" (checked), or "unknown".
- Turning around stores the closest enemy they were just facing as the one behind.
- Being hit from behind, or passing another fighter, also updates the memory, for both fighters when passing.
- **Closest enemy** in all decisions means the closer of the one in front and the one remembered behind, measured between feet. An unseen attacker is not considered.
- **Flanked** means an enemy in front and a remembered one behind, both at "nearby" or closer.

### Distances

Measured between striking centres: a point 0.4 of the Idle image width in front of the fighter, and 0.7 of its height up. In striking range means these points are close and have not passed each other: the gap between them is 0 to 16 units across, and about 10 up or down. So two fighters standing too close cannot hit each other until they separate. A target facing away has its point behind it.

| Name           | Distance                                  |
| -------------- | ----------------------------------------- |
| Striking range | Overlapping boxes of ±8 across and ±10 up |
| Close          | Up to 70                                  |
| Nearby         | Up to 150                                 |
| Far            | Up to 240                                 |
| Very far       | More                                      |

### Threat of an enemy

Measured between feet. 1 within 8 units, 0 beyond 240. In between, with `d` from 0 to 1 across that range: `1 - d^1.3`, or `1 - d^1.6` if that enemy is targeting this fighter.

### Targeting

Choosing to punch, kick or move to attack targets the closest enemy for up to 3 seconds. Choosing anything else drops the target.

### Opportunities

- **Attack opportunity**: the enemy is not targeting me, or is facing away, in the cooldown of an attack, taking a hit, recovering or doing nothing.
- **Retreat opportunity**: the same, or the enemy is defending.
- **Defend opportunity**: I am facing the attacker, and am recovering, defending or doing nothing. Otherwise dodge and block are impossible. The code also lists `"move"`, but no action has that name, so **a moving fighter can never dodge or block**.

## Movement

Each move is one 20 ms step of `moveSpeed × 0.5` units, after which the fighter decides again.

| Mode      | Used for                                     | `moveSpeed` | Energy per step |
| --------- | -------------------------------------------- | ----------- | --------------- |
| Very fast | Desperate retreat, or any move on a rampage  | speed × 1.3 | 0.3             |
| Fast      | Strategic retreat                            | speed × 0.7 | 0.1             |
| Normal    | Move to attack                               | speed × 0.6 | 0               |
| Slow      | Cautious retreat (walks backwards, guard up) | speed × 0.5 | 0               |

With no energy left, the two fast modes drop to normal, except on a rampage.

- **Move to attack** heads for the closest enemy's striking centre. If flanked and not at an edge, it heads straight left or right, past the target, to get out from between them. The stored direction is never cleared, so later flanked attacks can reuse an old one.
- **Nothing stops a fighter leaving the arena.** The boundary check finds the problem but forgets to return its answer. The retreat rules keep fighters inside nearly always: 6 of 400 four-fighter fights had a step outside **(run)**.
- Fighters do not collide with each other.

### Choosing a retreat direction

"Against an edge" is within 8 units. "In a corner" is within 12 units of two edges. A direction chosen along an edge, or between flankers, is kept for as long as the fighter keeps moving (up to 20 seconds) and it does not lead into an edge.

| Situation                                         | Direction                                                                                                                       |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Not flanked, in the open                          | Straight away from the closest enemy                                                                                            |
| Flanked, in the open                              | Away from both, weighted by threat                                                                                              |
| Either of the above, with an edge within 70 ahead | Bent to run along that edge                                                                                                     |
| Not flanked, against an edge                      | Along the edge, whichever way is closest to "away"; if blocked, towards the corner furthest from the enemy; if blocked, trapped |
| In a corner                                       | Along the edge that leads furthest from the enemy; if blocked, trapped                                                          |
| Flanked, against an edge                          | Along the edge past one flanker; if blocked, between them; if blocked, trapped                                                  |

A direction is blocked if an enemy is within this angle of it: any angle in striking range, 70° when close, 50° nearby, 30° far. **Trapped** is worked out before every decision. Trapped fighters cannot retreat, and have extra weight on attacking and defending.

## Timers

| Timer                                              | Length               |
| -------------------------------------------------- | -------------------- |
| On a rampage, hallucination episode, was just sick | 5 s                  |
| Move action, targeted for attack                   | 3 s                  |
| Persist direction                                  | 20 s                 |
| Passive recovery                                   | 2 s                  |
| Just recovered, just landed attack, just took hit  | 1 s                  |
| Last combat action, memory of enemy behind         | No limit (counts up) |

"Move action" starts with the first step, keeps running through later steps, and is cancelled by any other action.

## Final tournament

1. Takes the 8 fighters under contract with the highest win rates.
2. Quarter finals, numbering from 0 for the highest win rate: 7 v 3, 5 v 1, 6 v 2, 4 v 0.
3. Semi finals: winners of matches 1 and 2, then 3 and 4. Then the final.
4. The bracket shows for 3 seconds before each fight, and 5 seconds at the end. Then the Domination Victory video plays.
5. A timeout goes to the fighter with the most stamina, so there are no draws.

## How original fights actually turn out

From running the old engine, 400 fights per row **(run)**. Use this to check that the remake "feels" the same. Expect differences of a few percent between samples.

**Random starting fighters**

| Fighters | Median time to a winner | Middle 80% of fights | Draws | Rampages per fight |
| -------- | ----------------------- | -------------------- | ----- | ------------------ |
| 2        | 26 s                    | 8 to 76 s            | 6%    | 0.7                |
| 3        | 39 s                    | 19 to 86 s           | 9%    | 1.2                |
| 4        | 50 s                    | 28 to 90 s           | 13%   | 1.9                |

93% of decisions are single steps of movement. In 4-fighter fights:

- Steps: move to attack 72%, strategic retreat 11%, desperate retreat 9%, cautious retreat 8%.
- Everything else: check flank 25%, punch 24%, recover 15%, kick 13%, do nothing 13%, defend 10%.

**What wins a one-on-one fight.** The opponent has strength 3, fitness 3, aggression 3, intelligence 5. The fighter is identical except for the change shown.

| Change          | Wins     | Draws |
| --------------- | -------- | ----- |
| None            | 52%      | 2%    |
| Strength 5      | 74%      | 3%    |
| Fitness 5       | 64%      | 8%    |
| Aggression 5    | 52%      | 1%    |
| Aggression 1    | 41%      | 11%   |
| Intelligence 10 | 58%      | 7%    |
| Intelligence 1  | 22%      | 0%    |
| Doped           | 58%      | 0%    |
| Hallucinating   | 45%      | 0%    |
| Injured         | 23%      | 2%    |
| Taking a dive   | 11%      | 12%   |
| Sick            | Under 1% | 8%    |

So strength matters most, and very low intelligence is crippling. Taking a dive usually works. Poisoning that makes a fighter sick decides a duel almost by itself, far more than an assault does.

One of the 400 fights with a hallucinating fighter crashed: rounding can put the random draw just past the last option, and the code then reads a missing option.

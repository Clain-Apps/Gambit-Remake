# 6. Fighter AI Formulas

Sources: `fighter/fighter-fighting/probability-resolver/*.ts`, `attack-response-probability.ts`, `fighter-actions.ts`.

Transcribed from `main`. The rework branch simplified several of these; see [10-unreleased-rework-and-ideas.md](10-unreleased-rework-and-ideas.md).

## How a decision is made

Every time a fighter finishes an action, each available action gets a weight, and one is chosen by weighted pick.

| Group  | Actions                                                                | Considered when                                                     |
| ------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Combat | punch, critical strike, defend                                         | Closest enemy is in striking range, or the fighter is hallucinating |
| Move   | move to attack, cautious retreat, strategic retreat, desperate retreat | Any enemy is known                                                  |
| Other  | check flank, recover, do nothing                                       | Always                                                              |

If nothing has a weight, the fighter does nothing for 1 second.

## Notation

- `I` intelligence, `A` aggression, `S` strength, `V` speed. All are **effective** values.
- "enemy" is the closest remembered enemy. Distance names, opportunities and threat are defined in [5-fight-engine.md](5-fight-engine.md).
- "Targeting me" means the enemy's current target is this fighter.
- Weights below 0 become 0. "Not allowed" means weight 0.
- `persist(T) = T × (1 - elapsed / 3000) ^ 1.3`, where `elapsed` is the age of the "move action" timer in ms. As that timer restarts with each move, the value at the next decision is usually about 295 for `T = 500`. This strongly favours continuing the same kind of move.

Conditions in the code that depend on "just blocked", "just dodged", "just took a hit", "just attacked" or "had action recently" **never trigger**, because those flags are never set. They are left out below, or shown as always applied where they were negated. What they were meant to do is listed at the end.

## General attack

Used by punch, critical strike and move to attack.

```text
20 + 4A
on a rampage:                                  +10
otherwise:
  currently in a desperate retreat:            -200
  enemy in striking range and defending:       -6I
last combat more than 5 s ago:                 +10 × seconds - 5
trapped:                                       +12 + 2A
low energy:                                    -(4 + I)
flanked: for each flanker                      -I × threat × (3 if targeting me, else 1)
not flanked:
  enemy faster:      -I        otherwise       +6 + I + A
  enemy stronger:    -I        otherwise       +6 + I + A
always:                                        -0.5 × I × (missing stamina)
always:                                        -0.5 × I × (missing spirit)
low stamina:                                   -(2 + 4I)
low spirit:                                    -(2 + 3I)
enemy low stamina:                             +2 + 2I + 2A
enemy low spirit:                              +2 + I + 2A
always ("no recent action"):                   +5 + 2A
full stamina:                                  +4 + 2I + A
```

## General retreat

Used by all three retreats. Not allowed when trapped or on a rampage.

```text
-A
last combat more than 6 s ago:                 -(10 × seconds - 6)
only one enemy left:                           -50
enemy targeting me:                            +2I

If low stamina or low spirit:
  enemy close or nearby:
    low stamina:                               +3I - A
    low spirit:                                +2I + A
  enemy in striking range:                     -2A
    with a retreat opportunity:                +I
      low stamina:                             +I - A
      low spirit:                              +I + A
  enemy close or in striking range:
    enemy targeting me:                        +2I
    low stamina:                               +5 + 4I - A
    low spirit:                                +5 + 4I
    retreat opportunity:                       +2I
    otherwise: enemy faster -2I, else          +2I
  enemy far or further:
    low stamina:                               -(5 + 4I)
    low spirit:                                -(5 + 4I)

Otherwise:
  always:                                      -A - 5
  not full stamina:                            +I + 6 - 2A
  not full spirit:                             +missing spirit
  full spirit:                                 -3A
  enemy far or further:                        -(4 + I + A)
  attack opportunity:
    enemy close or in striking range:          -2I - A
    enemy further away:                        -2A
  enemy facing away:                           -(5 + 4I)

flanked: for each flanker                      +I × threat × (3 if targeting me, else 1)
```

## Punch

If hallucinating, the weight is simply 1.

```text
20 + general attack
attack opportunity:                            +3I + A
  enemy recovering:                            +2I + A
  enemy facing away:                           +2I + A
enemy not on low stamina:                      +5 + I
```

## Critical strike

```text
general attack
attack opportunity:                            +3I + A
  enemy recovering:                            +2I + A
  enemy facing away:                           +2I + A
enemy recovering:                              +I + A
enemy facing away:                             +I + A
enemy low spirit:                              +I
enemy low stamina:                             +6 + I + A
on a rampage:                                  +3
full spirit:                                   +1 + I + A
hallucinating and enemy out of range:          × 0.1
```

## Defend

Not allowed when facing away from the enemy or on a rampage.

```text
10 - 3A
always:                                        +5I
trapped:                                       +4 + I
enemy facing away:                             -8I
enemy targeting me:                            +4I
not full stamina:                              +4I
enemy aggression above 5:                      +4I
enemy slower:                                  -I
  enemy on a rampage:                          -I
  low stamina:                                 -2I
    enemy slower by more than 3:               -2I
enemy same speed or faster:                    +2I
  enemy faster by more than 3:                 +3I
nobody or unknown behind:                      +2I
enemy in the strike pose of an attack:         +4I
otherwise:                                     -2I
  enemy recovering:                            -(10 + 6I)
flanked:                                       -4I
nobody or unknown behind:                      -3I
```

The two "nobody or unknown behind" lines come from loose comparisons (`== null` and `== undefined` match both values), so together they always give `-I`. The code also has a line meant to add `6I` against a rampaging enemy, but it has no effect.

## Move to attack

Not allowed when the enemy is already in striking range.

```text
5 + general attack
already moving to attack:                      +persist(500)
on a rampage:                                  +20
always:                                        +4A
full stamina:                                  +2I
full spirit:                                   +2I
low stamina:                                   -(5 + 2I)
low spirit:                                    -(5 + 2I)
enemy facing away:                             +5 + 4I + A
always ("no recent action"):                   +10 + 2A
enemy low stamina:                             +A + 2I
  full spirit:                                 +5
enemy recovering:                              +2A + 4I
  full spirit:                                 +5
  enemy low stamina:                           +2I
  low spirit:                                  -2I
  low stamina:                                 -2I
trapped:                                       +10 + A + 2 × spirit
otherwise, flanked:                            -4I
```

## Cautious retreat

Not allowed if general retreat is not allowed, the enemy is nearby or further, the enemy is facing away, or the enemy is not targeting me.

```text
general retreat
no retreat opportunity:                        -2A
enemy in striking range:
  retreat opportunity:                         -1.5I × (V - enemy V) + 0.5I × (S - enemy S)
  otherwise:                                   -0.5I × (V - enemy V) + 1.5I × (S - enemy S)
enemy close:
  retreat opportunity:                         -I × (V - enemy V)
  otherwise:                                   +I × (S - enemy S)
```

## Strategic retreat

Not allowed if general retreat is not allowed, the enemy is in striking range, or the fighter has full stamina and is not flanked.

```text
general retreat
already in a strategic retreat:                +persist(500)
not full stamina:                              +2I
low stamina:                                   +4I
enemy targeting me:                            +4I
flanked:                                       +4I
```

## Desperate retreat

Not allowed if general retreat is not allowed, the enemy is nearby or further, energy is low, or spirit is 2 or more.

```text
general retreat
already in a desperate retreat:                +persist(500)
always:                                        +60 - 20 × spirit
low stamina:                                   +6 + 4I
enemy in striking range:
  retreat opportunity:                         +I
  otherwise:                                   -4I
enemy close, with a retreat opportunity:       +4I
```

## Check flank

Not allowed if the fighter has checked and nobody is behind.

```text
on a rampage: enemy in front -6, otherwise +6

If it is unknown who is behind:
  every remaining enemy is in front:           not allowed
  enemy in front:                              +4 + I
    in striking range, no retreat opportunity: -I
    not in striking range:                     +I
  nobody in front:                             +6 + 2I

If an enemy is remembered behind:
  base = 6 + I
  he is targeting me, or only 1 enemy is out of view:   base + I
  he is nearby or closer:                               +6
  enemy in front:
    in striking range, no retreat opportunity:          base - I
    not in striking range:                              +I
  nobody in front:                                      base + 2I
  + base ^ (seconds since memory updated × (0.25 + 0.005I) - 0.2)
```

## Do nothing

Only possible before the fighter's first action of a fight, because the "current action" it checks is never cleared afterwards. Not allowed on a rampage.

```text
30 - 3A
taking a dive:    +20
otherwise:        -3I
hallucinating:    +20
```

## Recover

Not allowed at full stamina or on a rampage. Starts at **10**.

If enemies in front **and** behind are both known and both further than close:

```text
against an edge (within 10):                   +4
low energy:                                    +4, and +4 more if the last move was a desperate retreat
in a desperate retreat now:                    +400 - persist(500)
```

Then exactly one row applies. `LSt` low stamina, `LSp` low spirit, `NSt` not full stamina (always true here), `NSp` not full spirit, `RF` / `RB` retreat opportunity from the enemy in front / behind, `Ramp F` / `Ramp B` that enemy is on a rampage, `E` energy. "Free" means the enemy in front is not targeting me. "Far" includes very far.

**Nobody behind** (checked, or every remaining enemy is in view)

| In front | Change                                                                                   |
| -------- | ---------------------------------------------------------------------------------------- |
| Far      | (10 - E) + 10 + 3I; LSt +6 + 3I; LSp +6 + 3I; Free +4I; NSt +6 + 4I; NSp +6 + 4I; RF +3I |
| Nearby   | LSt +6 + 2I; LSp +6 + 2I; Free +4I; NSt +4 + 2I; NSp +4 + 2I                             |
| Close    | -2I; LSt +2; LSp +2; Free +4I; no RF -2I                                                 |
| Striking | -6                                                                                       |

**Unknown who is behind**

| In front | Change                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------ |
| Far      | 6 - 4I; LSt +6 - 4I; LSp +6 - 4I; NSt +2 - 4I; NSp +2 - 4I; RF +2 - 4I, otherwise -4I; Ramp F -I |
| Nearby   | 4 - 5I; LSt +4 - 5I; LSp +4 - 5I; RF +2 - 5I, otherwise -5I; Ramp F -5I                          |
| Close    | -(4 + 8I); Ramp F -6I                                                                            |
| Striking | -(4 + 10I)                                                                                       |

**Enemy behind is far**

| In front | Change                                                                                 |
| -------- | -------------------------------------------------------------------------------------- |
| Nobody   | (10 - E) + 2 + 4I; LSt +2 + 4I; LSp +2 + 4I; +4I; NSt +2 + 3I; NSp +2 + 3I             |
| Far      | (10 - E); LSt +6 + 3I; LSp +6 + 3I; NSt +3I; NSp +3I; RF +3I; RB +3I                   |
| Nearby   | LSt +4 + 2I; LSp +4 + 2I; NSt +2I; NSp +2I; RF +2 + 2I; RB +2I; Ramp F -2I; Ramp B -2I |
| Close    | LSt +2I; LSp +2I; NSt +I; NSp +I; Ramp F -2I; Ramp B -I                                |
| Striking | -(7 + 2I)                                                                              |

**Enemy behind is nearby**

| In front | Change                                                                                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nobody   | -(2 + I); LSt -(2 + I); LSp -(2 + I); +4I; RB: LSt +2, LSp +2; no RB: -2I, not LSt -2I, not LSp -2I                                                                 |
| Far      | LSt +2; LSp +2; RB with enemy speed below 5 and own fitness above 5: LSt +I, LSp +I; no RB -4I; Ramp F -(2 + I); Ramp B -2I                                         |
| Nearby   | -2I; LSt +2; LSp +2; no RF -2I; no RB -2I; neither -2I more; both, with enemy step time above 60 ms and own fitness above 5: LSt +I, LSp +I; Ramp F -2I; Ramp B -2I |
| Close    | -(4 + 2I); no RF -2I; no RB -2I; neither -2I more; Ramp F -2I; Ramp B -2I                                                                                           |
| Striking | -(8 + 4I)                                                                                                                                                           |

**Enemy behind is close**

| In front | Change                                                           |
| -------- | ---------------------------------------------------------------- |
| Nobody   | -(6 + 4I); no RB -(2 + 4I)                                       |
| Far      | -(4 + 3I); LSt +2; LSp +2; no RF -I; no RB -2I; neither -2I more |
| Nearby   | -(4 + 3I); no RF -2I; no RB -2I; neither -2I more                |
| Close    | -(6 + 4I); no RF -(2 + 2I); no RB -2I; neither -2I more          |
| Striking | -(9 + 6I)                                                        |

**Enemy behind is in striking range**

| In front | Change      |
| -------- | ----------- |
| Nobody   | -(5 + I)    |
| Far      | -(6 + 6I)   |
| Nearby   | -(7 + 6I)   |
| Close    | -(8 + 6I)   |
| Striking | -(10 + 10I) |

## Being attacked: dodge, block or take the hit

**Take hit** is always 5. Dodge and block are 0 without a defend opportunity.

```text
Dodge
  1 + I
  attacker hallucinating:                      -6   (looks backwards: it makes them easier to be hit by)
  defending:                                   +4 + I
  in a cautious retreat:                       +2 + I
  +3 × (V - attacker V) + (spirit - attacker spirit)
  against a critical strike:                   +1
  low stamina:                                 +1
  recovering:                                  × 0.3, then + 0.4 × spirit

Block
  I
  defending:                                   +10 + I
  in a cautious retreat:                       +8
  +3 × (S - attacker S) + (V - attacker V) + (spirit - attacker spirit)
  against a punch:                             +1
  full stamina:                                +1
  attacker taking a dive:                      -6   (also looks backwards)
  recovering:                                  × 0.2, then + 0.5 × spirit
```

## What the dead conditions were meant to do

Useful as design intent, since the flags behind them were never set:

- **General attack**, in striking range. Just took a hit or just attacked: `-2I + 2A` each. Enemy just attacked: `+4I`. Just blocked or dodged: `+4I`, or `-4I` on low stamina. So clever fighters counter-attack, and aggressive ones keep swinging.
- **Defend.** Just blocked or dodged: `-2I` instead of `+5I`, so stop defending and counter. Just attacked or took a hit: `+4I`. Against an enemy with aggression above 5, just blocked or dodged: `-I`, or `-3I` if the enemy has low energy, instead of `+4I`.
- **Recover.** Just took a hit: `+20 - 2 × spirit`. Enemy in front further than close, nobody behind: the same `+4` edge and low energy bonuses as the two-enemy case. This one is lost to a typo, `Closeness['Close']`.
- **Attack and retreat opportunity.** An enemy who just attacked should count as an opening.
- **"No recent action"** bonuses were meant to fade after fighting.

# 6. Fighter AI Formulas

Sources: `fighter/fighter-fighting/probability-resolver/*.ts`, `attack-response-probability.ts`, `fighter-actions.ts`, `logistics.ts`.

## How a decision is made

Every time a fighter finishes an action, each available action gets a weight, and one is chosen by weighted pick. While walking, that is every 20 ms.

| Group       | Actions                                                                | Considered when                                                                                                |
| ----------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Combat      | punch, kick, defend                                                    | Closest enemy is in striking range, or the fighter is in a hallucination episode (which also makes them × 0.1) |
| Move        | move to attack, cautious retreat, strategic retreat, desperate retreat | Any enemy is known                                                                                             |
| Other       | check flank, recover, do nothing                                       | Always                                                                                                         |
| Afflictions | flinch, be sick, hallucinations                                        | See "Afflictions with character" in [5-fight-engine.md](5-fight-engine.md)                                     |

If the weights add up to less than 1, the fighter does nothing for 1 second.

## Notation

- `I` intelligence, `A` aggression, `S` strength, `V` speed. All are **effective** values.
- "enemy" is the closest remembered enemy. Distance names, opportunities and threat are defined in [5-fight-engine.md](5-fight-engine.md).
- "Targeting me" means the enemy's current target is this fighter. "Enemy just attacked" means the enemy is in the cooldown of a punch or kick.
- Weights below 0 become 0. "Not allowed" means weight 0.
- `persist(T) = T × (1 - elapsed / 3000) ^ 1.3`, where `elapsed` is how long the fighter has been moving, in ms. It falls from `T` to 0 over 3 seconds, then starts again. It stops a fighter changing its mind every 20 ms.

Conditions that depend on "just blocked", "just dodged" or "had action recently" **never trigger**, because those flags are never set. They are left out below, or shown as always applied where they were negated. What they were meant to do is listed at the end.

## General attack

Used by punch, kick and move to attack.

```text
no current target:                             10 + 6A + 4 × spirit
already has a target:                          10 + 2A, and +10 on a rampage

on a rampage:                                  +10
otherwise:
  moving, and last move a desperate retreat:   -200
  enemy in striking range:
    just took a hit:                           +2A
    enemy defending:                           -6I
    no attack opportunity:                     -4I
    attack opportunity with high energy:       +2A, then -4I on low stamina, otherwise +4I
more than 5 s since the last combat:           +10 × seconds - 5
trapped:                                       +20 + 2A
not trapped:                                   -2I × missing stamina, and -4I on low stamina
low energy:                                    -4I
flanked: for each flanker                      -I × threat × (3 if targeting me, else 1)
not flanked:
  enemy faster:      -2I       otherwise       +2I
  enemy stronger:    -4 × missing spirit
low spirit:                                    -10
enemy low stamina:                             +2I + 2A
enemy low spirit:                              +2 + I + 2A
always ("no recent action"):                   +5 + 2A
full stamina:                                  +10 + A
```

The target line is a typing slip: `probability = +10` was meant to be `+=`. Having a target was supposed to make attacking **more** likely, but it throws away the starting weight instead.

## General retreat

Used by all three retreats. Not allowed when trapped or on a rampage.

```text
-4A
more than 6 s since the last combat:           -(10 × seconds - 6)
only one enemy left:                           -50
enemy targeting me:                            +2I
low energy:                                    +2I
low spirit:                                    +10

Low stamina:
  always:                                      +3I
  enemy close or nearby:                       +4I
  enemy in striking range, retreat opportunity: +3I, and +2I more on low spirit

Otherwise:
  not full stamina:                            +I
  always:                                      +4 × missing spirit
  enemy far or further:                        -(4 + I + A)
  enemy close or in striking range:
    attack opportunity:                        -2I - A
    enemy facing away:                         -(5 + 4I)

flanked: for each flanker                      +I × threat × (3 if targeting me, else 1)
```

## Punch

```text
20 + general attack
attack opportunity:
  enemy not on low stamina:                    +4I
  enemy not facing away:                       +4I
```

## Kick

```text
general attack
attack opportunity:
  enemy recovering:                            +2I
  enemy facing away:                           +4I
  enemy low stamina:                           +4I
  enemy low spirit:                            +2I
enemy recovering:                              +4 + 2A
enemy low spirit:                              +2A
```

So clever fighters jab at a ready opponent, and save the slow, heavy kick for one who is exposed.

## Defend

Not allowed when facing away from the enemy or on a rampage.

```text
10 - 3A
always:                                        +5I
trapped:                                       +10 + 2I
not trapped:
  low stamina:                                 -4I
  low spirit: -4 × missing spirit, otherwise   +2 × spirit
  enemy slower:                                -2I
    low stamina:                               -2I
      enemy slower by more than 3:             -2I
  enemy same speed or faster:                  +2I
    enemy faster by more than 3:               +3I
enemy just attacked:                           -4I
  enemy low energy:                            -4I
enemy facing away:                             -8I
enemy targeting me:                            +4I
full stamina:                                  -4I
low energy:                                    +5 + 6I
high energy:                                   -(5 + 2A + 4I)
enemy aggression above 5:                      +4I
enemy stronger, with no attack opportunity:    +4I
nobody behind (checked): +2I, otherwise        -4I
enemy in the strike pose of an attack:         +4I
otherwise:                                     -2I
  enemy recovering:                            -6I
flanked:                                       -4I
unknown who is behind:                         -4I
```

A line meant to add `6I` against a rampaging enemy has no effect (`+` instead of `+=`).

## Move to attack

Not allowed when the enemy is already in striking range.

```text
5 + general attack
moving, and last move was also to attack:      +persist(500)
on a rampage:                                  +20
always:                                        +4A
full stamina:                                  +2I
full spirit:                                   +2I
low stamina:                                   -(5 + 2I)
  enemy far or further: -6I    nearby:         -4I
low spirit:                                    -(5 + 2I)
  enemy far or further: -5I    nearby:         -3I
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

Not allowed if general retreat is not allowed, the enemy is nearby or further, either fighter is facing away from the other, or the enemy is not targeting me.

```text
general retreat
low energy, low spirit, low stamina:           +4 + 6I for each
already in a cautious retreat:                 +persist(2000)
no retreat opportunity:                        -2A
enemy just attacked:                           -4I
  enemy low energy:                            -4I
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
enemy targeting me:                            -2I
not full stamina:                              +2I
low stamina:                                   +4I
low spirit:                                    +max spirit - 2 × spirit
flanked:                                       +8I
```

## Desperate retreat

Not allowed if general retreat is not allowed, or on low energy.

```text
general retreat
enemy on a rampage:                            +10 × missing spirit
in a hallucination episode:                    +40
already in a desperate retreat:                +persist(2000)
always:                                        +60 - 20 × spirit - 2A
high energy:                                   +6
low stamina:                                   +6 + 4I
  high energy:                                 +4I
  enemy in striking range:
    retreat opportunity: +4I    otherwise:     -4I
  enemy close, with a retreat opportunity:     +4I
```

## Check flank

Not allowed if the fighter has checked and nobody is behind, if every remaining enemy is in front, or on a rampage with an enemy in front.

```text
on a rampage:                                  +10
low energy:                                    +3I

If it is unknown who is behind:
  nobody in front:                             +10 + 6I
  enemy in front, in striking range:           +2I with a retreat opportunity, otherwise 0
  enemy in front, further away:                +4I

If an enemy is remembered behind:
  low energy, and he is nearby or further:     +5I
  base = 3I with nobody in front
         2I with an enemy in front, further away than striking range
         I  with an enemy in striking range and a retreat opportunity, otherwise 0
  + base ^ (seconds since memory updated × 0.05I - 0.1)
```

Two slips here:

- The low energy bonuses were meant only for a desperate retreat, but a comma instead of `&&` drops that condition.
- When `base` is 0, the last line divides by zero for the first `2 / I` seconds after the memory is updated, which gives an **infinite** weight. So a fighter pinned in front, who has just learned of an enemy behind, always turns his back on the one in front.

## Do nothing

Not allowed on a rampage.

```text
20 - 3A
taking a dive:                                 +20
otherwise:
  checked that nobody is behind, more than one enemy left, full stamina, and an enemy in front:
    further than close:                        +3I
    close, with an attack opportunity:         -3I
  in every other case, including an enemy in striking range:
                                               -3I
```

## Recover

Not allowed at full energy or on a rampage.

```text
just recovered:                                10, otherwise 0
low stamina, low spirit, low energy:           +10 for each
full stamina:                                  -20
just took a hit:                               +40 - 5 × spirit
enemy in front on a rampage:                   -6I
enemy behind on a rampage:                     -6I
nobody behind (checked), enemy in front further than close:
  against an edge (within 10):                 +4
  low energy:                                  +4, and +4 more if the last move was a desperate retreat
```

Then exactly one row applies. `LSt` low stamina, `LSp` low spirit, `LE` low energy, `RF` / `RB` retreat opportunity from the enemy in front / behind. "Far" includes very far.

**Nobody behind** (checked, or every remaining enemy is in view)

| In front | Change                                                               |
| -------- | -------------------------------------------------------------------- |
| Far      | +4I; LSt +6I; LSp +4I; LE +2I                                        |
| Nearby   | +2I; LSt +3I; LSp +2I; LE +I. Then RF: all of that again. No RF: -2I |
| Close    | RF: +2I, LSt +3I, LSp +2I, LE +I. No RF: -4I                         |
| Striking | -12I                                                                 |

**Unknown who is behind**

| In front | Change |
| -------- | ------ |
| Nobody   | -6I    |
| Far      | -12I   |
| Nearby   | -14I   |
| Close    | -16I   |
| Striking | -18I   |

**Enemy behind is far**

| In front | Change                                              |
| -------- | --------------------------------------------------- |
| Nobody   | -2I. RB: LSt +4I, LSp +2I, LE +I. No RB: -4I        |
| Far      | +4I; LSt +4I; LSp +2I; LE +I; RF +2I; RB +2I        |
| Nearby   | +2I; LSt +4I; LSp +2I; LE +I; RF +2I, otherwise -2I |
| Close    | RF: LSt +5I, LSp +3I, LE +I. No RF: -4I             |
| Striking | -12I                                                |

**Enemy behind is nearby**

| In front | Change                                                            |
| -------- | ----------------------------------------------------------------- |
| Nobody   | -4I. RB: LSt +6I, LSp +4I, LE +2I. No RB: -4I                     |
| Far      | Same as nobody                                                    |
| Nearby   | -4I. Both RF and RB: +4I, LSt +6I, LSp +4I, LE +2I. Otherwise -4I |
| Close    | -4I; no RF -2I; no RB -2I                                         |
| Striking | -14I                                                              |

**Enemy behind is close**

| In front | Change | If the one behind is targeting me |
| -------- | ------ | --------------------------------- |
| Nobody   | -8I    | -8I more                          |
| Far      | -6I    | -8I more                          |
| Nearby   | -8I    | -8I more                          |
| Close    | -10I   | -10I more                         |
| Striking | -16I   |                                   |

**Enemy behind is in striking range**: -16I, or -18I if the one in front is too.

## Being attacked: dodge, block or take the hit

**Take hit** is always 5. Dodge and block are 0 without a defend opportunity.

```text
General defend
  defending:                                   +6 + I
  last move was a cautious retreat:            +4 + I
  low energy:                                  -10
  high energy:                                 +2
  always:                                      +3I + V + 3 × (spirit - attacker spirit)
  attacker taking a dive:                      × 0.2

Dodge
  general defend + 3 × (V - attacker V)
  last move was a strategic retreat:           +2
  last move was a desperate retreat:           +4
  against a kick:                              +4
  low stamina:                                 +4
  low energy:                                  -6
  high energy:                                 +6
  recovering:                                  × 0.2, then + spirit

Block
  general defend + 3 × (S - attacker S)
  defending:                                   +10
  last move was a cautious retreat:            +8
  against a punch:                             +4
  full stamina:                                +4
  recovering:                                  × 0.2, then + spirit
```

A diving attacker is **harder** to defend against, because × 0.2 shrinks the defence. The opposite was surely meant.

## What the dead conditions were meant to do

Useful as design intent, since the flags behind them were never set:

- **General attack**, in striking range, just blocked or dodged: `+4I`, or `-4I` on low stamina. So clever fighters counter-attack.
- **Defend**, just blocked or dodged: lose the standing `+5I`, and `-2I` more with high energy, so stop defending and counter. Against an enemy with aggression above 5: `-I`, or `-3I` if the enemy has low energy, instead of `+4I`.
- **Flinching** was also meant to follow a block.
- **"No recent action"** bonuses were meant to fade after fighting.

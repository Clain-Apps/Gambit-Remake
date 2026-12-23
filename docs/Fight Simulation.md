# Fight Simulation

How the remake decides a fight, and how to change it safely. For the original game's fights, see [original-game/5-fight-engine.md](original-game/5-fight-engine.md).

## The idea

- A fight is worked out in full before it is shown. Everybody watches the same recording.
- The same set-up (seed, fighters, conditions, time limit) always gives the same fight.
- No winner is picked in advance, and nothing is adjusted to make a fight closer or more dramatic.
- A better fighter should usually win. When they lose, somebody watching should be able to see why.

## Where things are

Everything is in `src/fight-simulation/`. It is pure code: the server runs it for real fights, and the fight lab runs it in the browser.

| Question                                               | File                                                      |
| ------------------------------------------------------ | --------------------------------------------------------- |
| What happens when, and when is it over?                | `simulate-fight.ts`, `enter-arena.ts`                     |
| What do stats and conditions do to a fighter's body?   | `fighter-capabilities.ts`, the only place                 |
| What does a fighter know?                              | `fighter-awareness.ts`                                    |
| What do they make of it?                               | `read-situation.ts`                                       |
| What do they want?                                     | `choose-intention.ts`                                     |
| What do they do next about it?                         | `choose-action.ts`                                        |
| How long does it take, and what does it cost?          | `perform-action.ts`                                       |
| Did the attack land?                                   | `land-strikes.ts`, `rampage.ts`                           |
| Which way do they go?                                  | `choose-direction.ts`, `move-fighters.ts`, `arena.ts`     |
| What do injury, sickness and hallucinations look like? | `afflictions.ts`                                          |
| What is sent to the browser?                           | `record-fight.ts`, `shared-types/game/fight-recording.ts` |

## How a fighter thinks

1. **Know.** They see everybody on the side they face, and remember where they last saw the rest. Decisions only use this memory, so a fighter can be wrong about what is behind them. Clever fighters remember for longer.
2. **Judge.** That becomes a few shares from 0 to 1: danger, surrounded, risk from behind, the opponent's opening, the odds, how much they need a rest, and how safe one is. They can see how much energy, spirit and stamina an opponent has left, and how long they need to recover. Low intelligence makes dangers and chances look smaller. It never adds random mistakes.
3. **Want.** They pick an intention: engage, defend, observe, reposition, escape or recover. It lasts about a second, or until something important happens, and being set on it makes picking it again more likely.
4. **Act.** They pick an action that serves the intention and is physically possible.

Both picks are weighted chances, as in the original. Each weight is a list of named reasons, and better judgement favours the best option more strongly.

## What intelligence does

Players bet on fighters they have watched, so a clever fighter and a stupid one must look different. `fighter-intelligence.test.ts` has a test for nearly every row.

| Moment                                 | Clever                                                                                                              | Stupid                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Facing somebody who is ready           | Guards, waits for the attack, then counters                                                                         | Attacks anyway, even into a guard             |
| An opponent is recovering              | Strikes, and only kicks if there is time for one                                                                    | Barely notices                                |
| Worn out, hurt or discouraged          | Guards or makes room, and rests only where it is safe                                                               | Fights on, or kneels down in front of someone |
| Resting                                | Turns to face the danger first, and gets up when somebody comes                                                     | Kneels facing any way, and stays down         |
| Opponent is strong, fresh or rampaging | Keeps away, and goes for whoever is worn out                                                                        | Takes whoever is nearest                      |
| Others are fighting                    | Runs in when one of them turns their back, and otherwise stands back until they are worn out                        | Joins in                                      |
| Somebody is far stronger than the rest | Will not face them alone. While somebody else keeps them busy, helps to bring them down and leaves the helper alone | Does not notice                               |
| Somebody else goes for their opponent  | Slips away and leaves them to it                                                                                    | Stays                                         |
| Opponents on both sides                | Moves until everybody is on one side                                                                                | Stays, or wanders into the middle             |
| Getting away                           | Backs off facing the opponent, and turns to run only when nobody can punish it                                      | Turns their back and runs                     |
| Somebody may be behind                 | Looks often                                                                                                         | Rarely looks                                  |

Countering works because of the original's timings. At average speed an attack that is stopped leaves the attacker open for longer than the block or dodge took, just long enough for a punch after a punch, or a kick after a kick. Stopping an attack also lifts the spirit of whoever stopped it.

## Rules for moments that decide bets

- Attacks that land at the same instant are all judged by how things stood just before, and then all take effect.
- A fighter's last attack still counts if it lands as they are knocked out.
- If the last two knock each other out, it is a draw. So is reaching the time limit.
- Being hit, blocking and dodging all interrupt what the target was doing.
- Nobody can block or dodge an attack from behind, or while attacking.
- Movement and decisions are worked out for everybody before anybody acts, so the order of the list never matters.

## What differs from the original on purpose

The arena, attack timings, attack damage, attack energy costs, maximum stamina and rampage formula are the original's. These are not:

| Change                                                                                                                          | Why                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Intentions, instead of one weighting of every action every 20 ms                                                                | Fighters lost track of what they were doing                               |
| One reading of the situation, instead of a table of cases in each action                                                        | The recovery rules had become impossible to reason about                  |
| Weights are new, and there are far fewer                                                                                        | Same influences, simpler sums. The original author called his too complex |
| Stats and times are not rounded                                                                                                 | Every point of training matters                                           |
| Running costs less energy, and an exhausted fighter still flees, only slower                                                    | A desperate retreat used to end after a second                            |
| Moving fighters can block and dodge, less well                                                                                  | They never could, by mistake                                              |
| Injury costs 25% of strength and fitness (was 40%), sickness 10% (was 40%), and sick fighters start with more energy and spirit | Sickness alone used to decide a duel                                      |
| Being sick and hallucinating are chances per second                                                                             | A chance per decision was close to certain                                |
| Somebody taking a dive stays down at about half stamina, and barely defends                                                     | The original made divers harder to hit                                    |
| Attacking with too little energy works, with up to half the damage                                                              | Tired fighters should look tired                                          |
| Fitness adds less speed, energy and recovery, and a rest gives back about half as much stamina                                  | Fitness won too often, and rests dragged fights out                       |
| Intelligence adds less to the chance of a block or dodge itself                                                                 | Its value should come from choices that can be seen                       |
| Nobody can leave the arena                                                                                                      | The original check never worked                                           |

## The fight lab

Open `/fight-lab` on the site. Nothing in the game links to it.

- **Watch** any match-up. Pause, wind back or slow down, pick a fighter, and read what they knew, wanted and weighed up. Open an option to see every reason behind its number.
- **Run 1,000 fights** to see win rates, attacks, counters, hits taken from behind or while resting, time spent flanked, looks behind, rampages and how each fighter spent their time. Compare **Ordinary but clever** with **Ordinary but stupid**.

To change behaviour, change one number, run the lab before and after, then run `pnpm test`. `winning-chances.test.ts` fails if stats stop mattering, or start deciding everything, and `fighter-behaviour.test.ts` if they stop showing.

## Win rates

Measured in the lab's simulation in December 2026, against ordinary fighters (strength 3, fitness 3, aggression 3, intelligence 5). They are accurate to about 4 points.

| Fighter           | Wins one on one | Wins against three |
| ----------------- | --------------- | ------------------ |
| Ordinary          | 47%             | 24%                |
| Strength 5        | 59%             | 32%                |
| Fitness 5         | 76%             | 34%                |
| Aggression 1      | 37%             | 27%                |
| Aggression 5 or 6 | 53%             | 19%                |
| Intelligence 10   | 72%             | 46%                |
| Intelligence 7    | 59%             | -                  |
| Intelligence 3    | 27%             | -                  |
| Intelligence 1    | 11%             | 6%                 |
| 5 / 5 / 3 / 8     | 96%             | 62%                |
| Doped             | 65%             | -                  |
| Hallucinating     | 28%             | -                  |
| Sick              | 17%             | -                  |
| Injured           | 9%              | -                  |
| Taking a dive     | 3%              | -                  |

Aggression 5 was measured one on one, and aggression 6 against three. Half of the one-on-one fights end within 30 seconds, and half of the four-way fights within 58. Draws are about 1 or 2%.

Advantages multiply one on one, where a fighter two or three points ahead in several stats almost never loses. In a crowd the others gang up on them, clever ones most of all.

With one stat at 8 and the rest at 3, fit wins about 39% of a four-way fight, strong 29%, smart 26% and aggressive 7%. Cleverness beats plain aggression.

A clever fighter with the lowest stats of four (3 / 3 / 3 / 10, against 7 / 7 / 4 / 4 and two ordinary ones) wins about 20%, where a stupid one wins 2%.

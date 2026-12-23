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
2. **Judge.** That becomes a few shares from 0 to 1: danger, surrounded, risk from behind, the opponent's opening, the odds, how much they need a rest, and how safe one is. Low intelligence makes dangers and chances look smaller. It never adds random mistakes.
3. **Want.** They pick an intention: engage, defend, observe, reposition, escape or recover. It lasts about a second, or until something important happens, and being set on it makes picking it again more likely.
4. **Act.** They pick an action that serves the intention and is physically possible.

Both picks are weighted chances, as in the original. Each weight is a list of named reasons, and better judgement favours the best option more strongly.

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
| Nobody can leave the arena                                                                                                      | The original check never worked                                           |

## The fight lab

Open `/fight-lab` on the site. Nothing in the game links to it.

- **Watch** any match-up. Pause, wind back or slow down, pick a fighter, and read what they knew, wanted and weighed up. Open an option to see every reason behind its number.
- **Run 1,000 fights** to see win rates, attacks, looks behind, rampages and how each fighter spent their time.

To change behaviour, change one number, run the lab before and after, then run `pnpm test`. `fighter-behaviour.test.ts` fails if stats stop mattering, or start deciding everything.

## Win rates

Measured in the lab's simulation in December 2026, against ordinary fighters (strength 3, fitness 3, aggression 3, intelligence 5). They are accurate to about 3 points.

| Fighter           | Wins one on one | Wins against three |
| ----------------- | --------------- | ------------------ |
| Ordinary          | 49%             | 25%                |
| Strength 5        | 69%             | 47%                |
| Fitness 5         | 73%             | 51%                |
| Aggression 1      | 40%             | 21%                |
| Aggression 5 or 6 | 54%             | 28%                |
| Intelligence 10   | 60%             | 31%                |
| Intelligence 1    | 18%             | 9%                 |
| 5 / 5 / 3 / 8     | 90%             | 74%                |
| Doped             | 66%             | -                  |
| Hallucinating     | 37%             | -                  |
| Sick              | 19%             | -                  |
| Injured           | 14%             | -                  |
| Taking a dive     | 2%              | -                  |

Aggression 5 was measured one on one, and aggression 6 against three. Half of the one-on-one fights end within 21 seconds, and half of the four-way fights within 45. Draws are about 1%, and 4% when a very timid fighter is involved.

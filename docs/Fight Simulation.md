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
| Worn out, and nobody is after them     | Rests right there, even with others close by, as long as those are busy with each other                             | Rests or fights on, whoever is coming         |
| A turned back close by                 | In good shape, takes the cheap shot. Low on stamina, energy or spirit, would rather recover                         | Barely notices                                |
| Resting                                | Turns to face the danger first, and gets up when somebody comes                                                     | Kneels facing any way, and stays down         |
| Opponent is strong, fresh or rampaging | Keeps away, and goes for whoever is worn out                                                                        | Takes whoever is nearest                      |
| Others are fighting                    | Runs in when one of them turns their back, and otherwise stands back until they are worn out                        | Joins in                                      |
| Somebody is far stronger than the rest | Will not face them alone. While somebody else keeps them busy, helps to bring them down and leaves the helper alone | Does not notice                               |
| Pressed by somebody with more energy   | Guards, and lets them tire themselves out                                                                           | Fights on, or kneels down                     |
| Has more energy than somebody better   | Runs far enough away to rest, while they cannot keep up                                                             | Barely notices                                |
| Stopped an attack from somebody better | Uses the opening to get away                                                                                        | Often strikes back                            |
| Somebody else goes for their opponent  | Slips away and leaves them to it                                                                                    | Stays                                         |
| Opponents on both sides                | Moves until everybody is on one side                                                                                | Stays, or wanders into the middle             |
| Getting away                           | Backs off facing the opponent, and turns to run only when nobody can punish it                                      | Turns their back and runs                     |
| Somebody may be behind                 | Looks often                                                                                                         | Rarely looks                                  |

Countering works because of the original's timings. At average speed an attack that is stopped leaves the attacker open for longer than the block or dodge took, just long enough for a punch after a punch, or a kick after a kick. Stopping an attack also lifts the spirit of whoever stopped it.

## What aggression does

3 is ordinary. More of it is a trade: strong one on one, and no help in a crowd. Less of it is only ever a weakness.

- **Above 3**, a fighter hits harder (a quarter of what the same strength would add), moves faster and attacks 2% faster a point. They get no extra stamina or recovery. They attack more, go on more rampages, and seldom guard, retreat or look behind.
- **Below 3**, a fighter hits less hard and is slower. When it is time to attack they often just stand there (`do-nothing`). Everything else they decide exactly as an ordinary fighter would. Weights are relative, so making them want to attack less would make them guard, look around and rest more, which looks clever and saves energy. That once won them 42% of four-way fights.

In a four-way fight, with everything else ordinary:

| Aggression | Attacks a fight | Looks behind | Rampages | Damage a hit |
| ---------- | --------------- | ------------ | -------- | ------------ |
| 0          | 3.9             | 7.3          | 0.1      | 1.30         |
| 1          | 6.7             | 8.2          | 0.3      | 1.35         |
| 3          | 9.7             | 8.0          | 0.6      | 1.38         |
| 8          | 10.0            | 2.9          | 1.1      | 1.68         |
| 10         | 10.4            | 1.8          | 1.3      | 1.85         |

## Blocking and dodging

`weighAnswers` in `land-strikes.ts` decides it. The chance of being hit is `4 / (4 + dodge + block)`.

- **Fitness decides dodges and strength decides blocks**, both compared with the attacker: 2 for every point of difference. Intelligence only adds 0.3 a point. Its real job is choosing when to guard.
- Guarding counts in full. Backing away counts for 45%, standing 18%, moving 10% and resting 8%.
- Kicks are easier to dodge, and punches easier to block. Spirit helps, and having almost no energy hurts.
- After a block a fighter is more likely to counter, and after a dodge more likely to retreat.

| Guarding against a punch, facing it | Hit | Blocked | Dodged |
| ----------------------------------- | --- | ------- | ------ |
| Equal                               | 15% | 57%     | 28%    |
| 3 points fitter                     | 12% | 47%     | 41%    |
| 3 points stronger                   | 12% | 65%     | 23%    |
| 3 points behind in both             | 27% | 63%     | 10%    |
| Equal, but only standing there      | 54% | 28%     | 18%    |

## Rules for moments that decide bets

- Attacks that land at the same instant are all judged by how things stood just before, and then all take effect.
- A fighter's last attack still counts if it lands as they are knocked out.
- If the last two knock each other out, it is a draw. So is reaching the time limit.
- Being hit, blocking and dodging all interrupt what the target was doing.
- Nobody can block or dodge an attack from behind, or while attacking.
- No move takes exactly the same time twice: it varies by up to 10%. Without that, whoever is a hair faster lands first every time, and 0.01 of speed used to win 69% of duels.
- Movement and decisions are worked out for everybody before anybody acts, so the order of the list never matters.

## What differs from the original on purpose

The arena, attack timings, attack energy costs and rampage formula are the original's. These are not:

| Change                                                                                                                                                        | Why                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Intentions, instead of one weighting of every action every 20 ms                                                                                              | Fighters lost track of what they were doing                               |
| One reading of the situation, instead of a table of cases in each action                                                                                      | The recovery rules had become impossible to reason about                  |
| Weights are new, and there are far fewer                                                                                                                      | Same influences, simpler sums. The original author called his too complex |
| Stats and times are not rounded                                                                                                                               | Every point of training matters                                           |
| Running costs less energy, and an exhausted fighter still flees, only slower                                                                                  | A desperate retreat used to end after a second                            |
| Moving fighters can block and dodge, less well                                                                                                                | They never could, by mistake                                              |
| Injury costs 25% of strength and fitness (was 40%) and 35% of stamina (was half), sickness 10% (was 40%), and sick fighters start with more energy and spirit | Sickness alone used to decide a duel                                      |
| Being sick and hallucinating are chances per second                                                                                                           | A chance per decision was close to certain                                |
| Somebody taking a dive stays down at about half stamina, and barely defends                                                                                   | The original made divers harder to hit                                    |
| Attacking with too little energy works, with up to half the damage                                                                                            | Tired fighters should look tired                                          |
| Fitness adds less speed, energy and recovery, and a rest gives back about half as much stamina                                                                | Fitness won too often, and rests dragged fights out                       |
| Aggression adds damage and faster attacks, and no longer adds stamina or energy. Passive fighters do nothing instead of attacking                             | It should be a trade, and lacking it should never help                    |
| Moves vary in length by up to 10%                                                                                                                             | The slightest edge in speed decided fights                                |
| Strength decides blocks and fitness decides dodges, with intelligence adding little                                                                           | Intelligence should show in choices, and the body in how well they work   |
| Nobody can leave the arena                                                                                                                                    | The original check never worked                                           |

## How a fighter looks

In the game and the lab, strength sets one of five sizes and fitness one of five tones, with 5 in the middle of both. `shared-game-rules/fighter-physique.ts` decides it. There are two kinds of fighters:

- **Rook is only a head.** It goes on any of 25 painted bodies, one for every size and tone (stats of 0–2, 3–4, 5–6, 7–8 and 9 or more), and his face shows his spirit from 0 to 5. A rampage or a blow takes over his face for as long as it lasts. He stays Rook for life, while training or an injury for good changes his body. One new fighter in four is him. This is how new fighters should be made: a new man only needs a folder of heads, and a line in `anyBodyPortraits`. The bodies have Rook's skin.
- **The other six were painted whole**, with one body each. Everybody who is not Rook gets the closest of them, by the table in the same file, and becomes another man when his stats change enough. Fighters start with 1 to 4 in both, where five of the six appear; the most muscular one takes training.

Rook's bodies are painted once each, standing and seen from the front. `fighter-art/jointed-fighter` cuts that picture at the joints and turns the limbs: `body-joints.ts` has where each body bends, and `jointed-poses.ts` the angles of every frame. So he fights with his chest towards us, while the others are seen from the side.

Everybody can see a body, so it hints at stats that are otherwise secret, and training can change it. The fight itself never looks at it. Everybody has the same height, so only the body tells them apart. How large that height looks depends only on where they stand: `measureScaleOnFloor` in `venues/place-on-painted-floor.ts` makes everybody a little smaller towards the back of the room and a little larger towards the front, about as gently as the posts of the painted fence. Whoever is right at the back looks almost three quarters as tall as whoever is right in front. It is the same for every fighter, and also covers their shadow, their reach on the screen and the opening in the fence. The pictures were painted in groups at different scales, and `fighter-art/fighter-frames.ts` evens them out, so nobody grows or shrinks when they change pose. They are all test faces, and more will follow.

Ash is the sixth of the men painted whole. All his pictures share one scale, so `fighter-art/fighter-ash/frame-sizes.json` has their exact sizes.

Every fighter follows the same animation rules. During a wind-up they stay in their guard, so nothing gives the attack away. The punch or kick is shown from when the arm or leg goes out until the attack arrives. After that they are back in their guard, or doubled over when they are low on energy, whether it landed or not. A hit, a block and a dodge are each held for as long as they last. `step-to-contact.ts` draws an attacker a little nearer or further while the arm or leg is out, so that the blow meets the other fighter, while the simulated fight stays the same.

During a fight nothing on the screen measures the fighters: no bars, numbers or faces beside the arena. How they are doing shows in their bodies. When they stand or rest with under 40% stamina they hold their ribs, and with under 30% energy they double over. Whoever stands with too little of both doubles over. `choose-fighter-frame.ts` decides it.

## The fight lab

Press **Dev** on the landing page, then **Fight lab**, or open `/fight-lab`.

- **Watch** any match-up. Pause, wind back or slow down, pick a fighter, and read what they knew, wanted and weighed up. Open an option to see every reason behind its number.
- **Plain figures**, under a fight, swaps the painted fighters for the simple ones, to compare them.
- **Drawn as**, under a fighter's stats, chooses who that fighter is: Rook, Ash or the closest painted man. Everybody starts as Rook, so their stats show in their bodies.
- **Fighter art** shows every painted man, and Rook on all 25 bodies, in any pose, mood and spirit. Nothing in it is simulated.
- **Run 1,000 fights** to see win rates, attacks, counters, hits taken from behind or while resting, time spent flanked, looks behind, rampages and how each fighter spent their time. It starts with eight fighters who are average (5) in everything but one stat, so each stat can be compared.

To change behaviour, change one number, run the lab before and after, then run `pnpm test`. `winning-chances.test.ts` fails if stats stop mattering, or start deciding everything, and `fighter-behaviour.test.ts` if they stop showing.

## Win rates

Measured in the lab's simulation in December 2026, against ordinary fighters (strength 3, fitness 3, aggression 3, intelligence 5). They are accurate to about 4 points.

| Fighter         | Wins one on one | Wins against three |
| --------------- | --------------- | ------------------ |
| Ordinary        | 51%             | 24%                |
| Strength 5      | 76%             | 35%                |
| Fitness 5       | 66%             | 35%                |
| Aggression 0    | 3%              | 12%                |
| Aggression 1    | 17%             | 14%                |
| Aggression 2    | 34%             | 20%                |
| Aggression 5    | 57%             | 23%                |
| Aggression 8    | 58%             | 23%                |
| Aggression 10   | 63%             | 25%                |
| Intelligence 10 | 66%             | 45%                |
| Intelligence 7  | 55%             | -                  |
| Intelligence 3  | 24%             | -                  |
| Intelligence 1  | 9%              | 3%                 |
| 5 / 5 / 3 / 8   | 95%             | 61%                |
| Doped           | 81%             | -                  |
| Hallucinating   | 25%             | -                  |
| Sick            | 20%             | -                  |
| Injured         | 11%             | -                  |
| Taking a dive   | 0%              | -                  |

Half of the one-on-one fights end within 45 seconds, and half of the four-way fights within 72. Draws are rare.

Advantages multiply one on one, where a fighter two or three points ahead in several stats almost never loses. In a crowd the others gang up on them, clever ones most of all.

With one stat at 8 and the rest at 3, strong wins about 42% of a four-way fight, fit 28%, smart 24% and aggressive 6%.

A clever fighter with the lowest stats of four (3 / 3 / 3 / 10, against 7 / 7 / 4 / 4 and two ordinary ones) wins about 20%, where a stupid one wins 1%.

Between random fighters with the game's starting stats, four at a time, these are the wins at the lowest and highest value of each: intelligence 8% and 38%, strength 12% and 37%, fitness 19% and 30%, aggression 19% and 29%.

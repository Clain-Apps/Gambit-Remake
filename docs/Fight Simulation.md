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

**The opening.** Everybody starts facing the middle, and as impatient as a fighter can be, so they go for each other as soon as the fight is called. A fighter’s first exchange resets this, and the wait builds again from there, as in the original.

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
| An opponent is spent or stunned        | Goes for a kick                                                                                                     | Carries on as before                          |
| Somebody may be behind                 | Looks often                                                                                                         | Rarely looks                                  |

Countering works because of the original's timings. At average speed an attack that is stopped leaves the attacker open for longer than the block or dodge took, just long enough for a punch after a punch, or a kick after a kick. Stopping an attack also lifts the spirit of whoever stopped it.

## Closing in and getting away

- **A punch apart.** Fighters trade blows from the length of a drawn punch (`strikingDistance` in `fighter-reach.ts`), so that fists meet jaws. Everybody is drawn equally tall, so every pair has the same reach. A kick is longer, so the kicker is drawn a short step back as they swing.
- **No room to swing.** Fighters almost on top of each other step apart to side by side before either attacks, as the hit areas of the original made them.
- **A swing comes with a step.** While winding up, an attacker keeps coming at their target, straight in and never past them. So backing away only works for somebody quick enough. Speed comes from fitness, aggression and energy, less strength.
- **Judging it.** A clever fighter weighs how quick they are and how much breath they have against whoever is after them. If they would only be hit in the back, they stay and cover up.
- **Rampage.** A clever fighter keeps clear of one, but once it is on top of them they guard until it wears off.
- **Going by feel.** The stupider a fighter, the more their spirit decides: low spirit sends them running, high spirit sends them in.

Between two ordinary fighters about half the attacks on somebody backing away miss, and about three quarters of those on somebody running.

## What aggression does

3 is ordinary. More of it is a trade: strong one on one, and much less help in a crowd. Less of it is only ever a weakness.

- **Above 3**, a fighter hits harder (a quarter of what the same strength would add), moves faster and attacks 2% faster a point. They get no extra stamina or recovery. They attack more, go on more rampages, and seldom guard, retreat or look behind.
- **Below 3**, a fighter hits less hard and is slower. When it is time to attack they often just stand there (`do-nothing`). Everything else they decide exactly as an ordinary fighter would. Weights are relative, so making them want to attack less would make them guard, look around and rest more, which looks clever and saves energy. That once won them 42% of four-way fights.

In a four-way fight, with everything else ordinary (measured before attackers followed through):

| Aggression | Attacks a fight | Looks behind | Rampages | Damage a hit |
| ---------- | --------------- | ------------ | -------- | ------------ |
| 0          | 3.9             | 7.3          | 0.1      | 1.30         |
| 1          | 6.7             | 8.2          | 0.3      | 1.35         |
| 3          | 9.7             | 8.0          | 0.6      | 1.38         |
| 8          | 10.0            | 2.9          | 1.1      | 1.68         |
| 10         | 10.4            | 1.8          | 1.3      | 1.85         |

## What skill does

Any punch, kick, block or dodge can turn out **skillful**: 4% of them for every point, and never more than 60%. `skillfulMoves` in `fighter-capabilities.ts` holds the numbers. It changes no decisions.

| Skillful      | What it gives                                                                                | How it looks                        |
| ------------- | -------------------------------------------------------------------------------------------- | ----------------------------------- |
| Punch or kick | 50% more damage if it lands. It is no harder to stop                                         | They leap into it                   |
| Block         | The attacker staggers for half a second before they can recover, so there is time for a kick | They shove the attacker's blow away |
| Dodge         | The same                                                                                     | A backflip                          |

All of it glows gold. `read-flourish.ts` moves the whole body, so it works for every generation of fighter and needs no art of its own. A skillful attack is decided as it starts, so that the wind-up glows too. Somebody taking a dive does nothing skillful.

At the 1 to 5 points fighters start with that is about one skillful move in a fight. How skill grows is in [Prices and Chances](Prices%20and%20Chances.md).

## Blocking and dodging

`weighAnswers` in `land-strikes.ts` decides it. The chance of being hit is `4 / (4 + dodge + block)`.

- **Fitness decides dodges and strength decides blocks**, both compared with the attacker: 2 for every point of difference. Intelligence only adds 0.3 a point. Its real job is choosing when to guard.
- Guarding counts in full. Backing away counts for 45%, standing 18% and moving 10%. Resting counts for 7% plus 0.5% a point of intelligence: about half of standing there.
- Kicks are easier to dodge, and punches easier to block, even against a guard. Spirit helps, and having almost no energy hurts.
- After a block a fighter is more likely to counter, and after a dodge more likely to retreat.

| Guarding against a punch, facing it | Hit | Blocked | Dodged |
| ----------------------------------- | --- | ------- | ------ |
| Equal                               | 15% | 57%     | 28%    |
| 3 points fitter                     | 12% | 47%     | 41%    |
| 3 points stronger                   | 12% | 65%     | 23%    |
| 3 points behind in both             | 27% | 63%     | 10%    |
| Equal, but only standing there      | 54% | 28%     | 18%    |

## Punches and kicks

- A punch is quick and cheap, and does half a kick's damage or so. A kick has about twice the wind-up and leaves the kicker open longer.
- **Choosing.** Better judgement kicks an opponent who cannot answer, and punches one who can. A clever fighter also kicks somebody nearly spent (little energy, spirit and stamina) before they get away to rest.
- **Stun.** A punch that lands stuns 4 times in 100, or 7 when the target is below 35% stamina. Between the two halves of taking the hit they stagger for half a second, and cannot block or dodge. Whoever sees it, clever or aggressive, is much likelier to kick. Kicks never stun.
- **Injury.** A kick that lands can injure whoever it lands on, there and then. See [Injuries](#injuries).
- **Barrage.** A very fast, aggressive fighter, above all on a rampage, can punch again before a slow one has got over the last punch. The target can then only block or dodge. `land-strikes.test.ts` keeps it possible, and not between equals.

## Rules for moments that decide bets

- Attacks that land at the same instant are all judged by how things stood just before, and then all take effect.
- A fighter's last attack still counts if it lands as they are knocked out.
- If the last two knock each other out, it is a draw. So is reaching the time limit.
- Being hit, blocking and dodging all interrupt what the target was doing.
- Nobody can block or dodge an attack from behind, while attacking, or while stunned.
- No move takes exactly the same time twice: it varies by up to 10%. Without that, whoever is a hair faster lands first every time, and 0.01 of speed used to win 69% of duels.
- Movement and decisions are worked out for everybody before anybody acts, so the order of the list never matters.

## Injuries

A fighter is either injured or not: there are no degrees, and no treatment. The odds for a kick are `kickInjuryRules` in `land-strikes.ts`. How long an injury lasts, and the odds outside a fight, are in `injury-rules.ts`, `training-rules.ts` and `ability-outcomes.ts`, all in `shared-game-rules/`.

### What causes one

| Cause                                     | If healthy           | If already injured | When it happens  |
| ----------------------------------------- | -------------------- | ------------------ | ---------------- |
| A kick that lands, to whoever it lands on | 6%                   | 30%                | During the fight |
| A training session                        | 2% to 74%, see below | 3 times as likely  | Before the fight |
| A Thug's assault                          | See below            | Nothing happens    | Before the fight |

- **Kicks.** Only one that lands counts: a blocked, dodged or missed kick, and any punch, cannot injure. Skillful kicks and kicks from behind are no likelier to. A fighter picks up at most one injury in a fight, so later kicks change nothing. Somebody who came in injured and is hurt again starts their weeks over. It applies to every fighter in the fight, including one knocked out by that kick.
- **How often that is.** Ordinary fighters take about 0.6 landed kicks each in a fight one on one and 1.0 in a four-way fight, so roughly 4 in 100 and 6 in 100 of them are injured.
- **Training.** The chance is 2% plus 0.3 for each point of exhaustion the fighter had before the session, rounded, and three times that if injured. A session adds 25 exhaustion and a week takes 20 away. Somebody at 100 cannot train. A session that injures gains nothing, but still exhausts.
- **Assault.** It succeeds 60% of the time plus 5 for each point of the Thug's skill (65% to 75%). Against a guard it is 15% plus 5 for each point the Thug's skill is above the guards'. Somebody already injured cannot be injured again this way: the attempt is wasted, and nobody watching can notice it.

| Exhaustion before training | Healthy | Already injured |
| -------------------------- | ------- | --------------- |
| 0                          | 2%      | 6%              |
| 25                         | 10%     | 29%             |
| 50                         | 17%     | 51%             |
| 75                         | 25%     | 74%             |

### How long it lasts

For the week it happens in and the two after it, then they are healthy. Training and assault come before that week's fight, so all three of its fights are affected. A kick's injury affects the rest of that fight and the two weeks after.

Being hurt again does not add weeks or make it worse. It starts the count again: the week of the new injury and two more.

### What it does in a fight

- They can never have more than 70% of their stamina. One picked up mid-fight takes away at once any stamina above that.
- They count as hurt for the whole time: 10% slower, and more careful.
- After taking a hit they flinch 30% of the time, unless on a rampage: 0.9 seconds of backing away, unable to do anything else.

Against an equal, somebody who comes in injured wins about a third of the time.

### Who hears of it

Their manager is told, and sees on the fighter's page until when it lasts. Everybody watching sees an injury in the arena: an icon, bruises, and a call when a kick causes it. The newspapers report an assault, and an injury in training to somebody fighting that week. Each one counts towards the manager's injuries in the results at the end.

## What differs from the original on purpose

The arena, attack timings, attack energy costs and rampage formula are the original's. These are not:

| Change                                                                                                                                          | Why                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Intentions, instead of one weighting of every action every 20 ms                                                                                | Fighters lost track of what they were doing                               |
| One reading of the situation, instead of a table of cases in each action                                                                        | The recovery rules had become impossible to reason about                  |
| Weights are new, and there are far fewer                                                                                                        | Same influences, simpler sums. The original author called his too complex |
| Stats and times are not rounded                                                                                                                 | Every point of training matters                                           |
| Running costs less energy, and an exhausted fighter still flees, only slower                                                                    | A desperate retreat used to end after a second                            |
| An attacker steps in while swinging                                                                                                             | Nearly every attack on somebody backing away missed                       |
| Moving fighters can block and dodge, less well                                                                                                  | They never could, by mistake                                              |
| An injury caps stamina at 70% and costs 10% of speed (see [Injuries](#injuries)). Too much training caps energy at 70%. Sickness costs no stats | What a player can see is what they are told                               |
| Somebody sick feels it coming, may get clear if they have the sense, then is helpless for 2.5 seconds                                           | A moment that can be watched, in place of hidden penalties                |
| A rampage opens with a roar, once they finish what they were doing. An attack on them cuts it short                                             | Everybody can see that it has started                                     |
| Somebody who starts seeing things with nobody close stops and holds their head                                                                  | A moment that can be watched                                              |
| Somebody seeing things punches, kicks, guards and ducks at nobody; a real exchange can start a rampage in which they do not tire                | The one affliction that can backfire on the poisoner                      |
| Being sick and hallucinating are chances per second                                                                                             | A chance per decision was close to certain                                |
| Somebody taking a dive pulls their punches, never presses, and stays down at about 20% stamina, except while on a rampage                       | Losing control is the one way the plan can fail                           |
| Attacking with too little energy works, with up to half the damage                                                                              | Tired fighters should look tired                                          |
| Fitness adds less speed, energy and recovery, and a rest gives back about half as much stamina                                                  | Fitness won too often, and rests dragged fights out                       |
| Aggression adds damage and faster attacks, and no longer adds stamina or energy. Passive fighters do nothing instead of attacking               | It should be a trade, and lacking it should never help                    |
| A punch can stun, and finishing kicks are chosen on purpose                                                                                     | New: it rewards timing, and watching                                      |
| Resting defends at about half of standing (the original kept a fifth)                                                                           | Kneeling down should be a risk, not a sentence                            |
| Moves vary in length by up to 10%                                                                                                               | The slightest edge in speed decided fights                                |
| Strength decides blocks and fitness decides dodges, with intelligence adding little                                                             | Intelligence should show in choices, and the body in how well they work   |
| Nobody can leave the arena                                                                                                                      | The original check never worked                                           |

## How a fighter looks

In the game and the lab, strength sets one of five amounts of muscle and fitness one of five tones, with 5 in the middle of both. All 25 bodies are painted; `shared-game-rules/fighter-physique.ts` picks one. The 3D fighters show three of each: a stat up to 3, from 4 to 7, and 8 or more. The neighbours look much alike, and even the ends are closer together than they should be: more distinct bodies are to come. Everybody can see a body, so it hints at stats that are otherwise secret, and training can change it. The fight itself never looks at it. Everybody has the same height, so only the body and what they wear tell them apart. How large that height looks depends only on where they stand: `measureScaleOnFloor` in `venues/place-on-painted-floor.ts` makes everybody a little smaller towards the back of the room and a little larger towards the front, about as gently as the posts of the painted fence. Whoever is right at the back looks almost three quarters as tall as whoever is right in front. It is the same for every fighter, and also covers their shadow, their reach on the screen and the opening in the fence. Whoever is knocked out near the fence falls away from it, so that the whole body lies inside the cage: `fall-inside-cage.ts` moves only the drawing, never the fight. Every picture shares one canvas and scale, and `scripts/prepare-fighter-art.mjs` corrects the poses that were painted larger, so nobody grows or shrinks when they change pose.

Every fighter is put together from pieces that they keep all game: one of two faces, bald or with a pink mohawk, one of four pairs of shorts, and hand wraps or none. Standing shows all of it, with seven expressions. The other poses (stepping back, a block, a punch, an uppercut, a kick, a hit, hands on knees, a stagger and a victory) are finished pictures of the average body in plain shorts, with either haircut. The broadest bodies have a punch of their own, and the older face only its own hit and hands on knees. So a fighter loses their clothes, and often their body, while they are in one of those poses. Walking, running, dodging, being sick, falling and lying down have not been painted at all. A small hollow amber diamond marks everything that stands in for missing art, in the arena, the news and the films. **Fighter art** in the fight lab says in words what is missing. Lying down is the hit, turned on its back and made a little flatter, because the floors are seen from low down. One punch in three is shown as an uppercut, which the fight itself knows nothing about.

A fighter's condition shows on the standing body. Sweat starts below half energy, is all there at 30%, and dries again when they have rested. Somebody exhausted by training is sweaty for the whole fight, however much energy they have: one session is enough for all of it, and what is left weeks later shows less. Bruises appear the first time they have less than a quarter of their stamina left, and stay for the rest of the fight. Somebody who was assaulted comes in with the heavy marks of it, which nothing else causes. Any other injury shows as the milder bruises, from the start of every fight until it has healed, and from the moment of the kick for one picked up in the fight. `FightCondition.wasAssaulted` is only for show. Everything but exhaustion and an injury is gone in the next week. The face shows whatever is most the matter, as listed under "Faces" in [3D Fighter Model Specification.md](3D%20Fighter%20Model%20Specification.md). The painted fighters have fewer faces, and show the nearest one. `read-visible-condition.ts` has these rules.

Every fighter follows the same animation rules. The punch or kick is shown from when the arm or leg goes out, and stays out well after the attack arrives: a punch for about 0.6 seconds and a kick for about 0.9, which is the first part of the time they stand open after it. Being hit cuts it short. After that they are standing again, or doubled over when they are low on energy, whether it landed or not. A hit, a block and a dodge are each held for as long as they last. `step-to-contact.ts` draws an attacker a little nearer or further while the arm or leg is out, so that the blow meets the other fighter, while the simulated fight stays the same.

`read-body-motion.ts` moves the painted picture between those frames, a little differently in every frame of the screen. They pull back before a strike and lunge into it, are jolted back by a hit, and bob with every step. The faster they move, the further they lean into it and the higher they bounce. When they go backwards, away from where they face, they lean back and the walking pictures play in the opposite order.

During a fight nothing on the screen measures the fighters: no bars, numbers or faces beside the arena. How they are doing shows in their bodies. When they stand or rest with under 40% stamina they hold their ribs (not painted yet), and with under 30% energy they double over. Whoever stands with too little of both doubles over. `choose-fighter-frame.ts` decides it.

## The fight lab

Press **Dev** on the landing page, then **Fight lab**, or open `/fight-lab`.

- **Watch** any match-up. Pause, wind back or slow down, pick a fighter, and read what they knew, wanted and weighed up. Open an option to see every reason behind its number.
- **Plain figures**, under a fight, swaps the painted fighters for the simple ones, to compare them.
- **Strength and fitness**, among a fighter's stats, change the body above them straight away.
- **Fighter art** shows a few looks in any pose, mood, spirit and condition. Nothing in it is simulated.
- **Run 1,000 fights** to see win rates, attacks, counters, hits taken from behind or while resting, time spent flanked, looks behind, rampages and how each fighter spent their time. It starts with ten fighters who are average (5) in everything but one stat, so each stat can be compared.

To change behaviour, change one number, run the lab before and after, then run `pnpm test`. `winning-chances.test.ts` fails if stats stop mattering, or start deciding everything, and `fighter-behaviour.test.ts` if they stop showing.

## Win rates

Measured in the lab's simulation in December 2026, against ordinary fighters (strength 3, fitness 3, aggression 3, intelligence 5, skill 0). They are accurate to about 4 points.

| Fighter         | Wins one on one | Wins against three |
| --------------- | --------------- | ------------------ |
| Ordinary        | 49%             | 28%                |
| Strength 5      | 80%             | 44%                |
| Fitness 5       | 68%             | 37%                |
| Aggression 0    | 4%              | 10%                |
| Aggression 1    | 19%             | 14%                |
| Aggression 2    | 37%             | 18%                |
| Aggression 5    | 60%             | 29%                |
| Aggression 8    | 66%             | 34%                |
| Aggression 10   | 72%             | 43%                |
| Intelligence 10 | 61%             | 42%                |
| Intelligence 7  | 57%             | 34%                |
| Intelligence 3  | 42%             | 16%                |
| Intelligence 1  | 12%             | 3%                 |
| Skill 3         | 54%             | 30%                |
| Skill 5         | 56%             | 29%                |
| Skill 10        | 64%             | 33%                |
| 5 / 5 / 3 / 8   | 93%             | 69%                |
| Exhausted       | 46%             | -                  |
| Doped           | 80%             | -                  |
| Hallucinating   | 35%             | -                  |
| Sick            | 27%             | -                  |
| Injured         | 32%             | -                  |
| Taking a dive   | 2%              | -                  |

The figures in the rest of this section were measured before attackers followed through.

Half of the one-on-one fights end within 42 seconds, and half of the four-way fights within 72. Draws are rare.

Advantages multiply one on one, where a fighter two or three points ahead in several stats almost never loses. In a crowd the others gang up on them, clever ones most of all.

With one stat at 8 and the rest at 3, strong wins about 42% of a four-way fight, fit 28%, smart 24% and aggressive 6%.

A clever fighter with the lowest stats of four (3 / 3 / 3 / 10, against 7 / 7 / 4 / 4 and two ordinary ones) wins about 20%, where a stupid one wins 1%.

Between random fighters with the game's starting stats, four at a time, these are the wins at the lowest and highest value of each: intelligence 8% and 38%, strength 12% and 37%, fitness 19% and 30%, aggression 19% and 29%.

# 3D Fighter Specification

The brief for making 3D fighters and getting them into the game. A new session should be able to work
from this document alone. Keep it true: record every decision and every number that a test changes.

**Status (27 December 2026): nothing built for the game yet.** One detailed fighter exists in Blender.
The game cannot show 3D models. The numbers here are starting targets that no phone has tested.

## The goal: version 1

**One complete fighter, usable in real fights:**

- the existing man, with the same face, mohawk, shorts and hand wraps,
- in 9 physiques: 3 levels of strength by 3 levels of fitness,
- with clothes that fit every physique,
- with every animation in the list below, looking right on every physique,
- drawn in the game's fight scene, smoothly, on a phone.

## What matters most

The user's priorities, in order. Use them to settle anything this document does not.

1. **The game comes first.** Looks never change its design, balance or mechanics. The fight is decided
   by `src/fight-simulation`, and the screen only plays it back.
2. **What is seen explains what happens.** A blow that lands visibly connects, strong and fit fighters
   can be told apart at a glance, and a fighter's state shows in their body.
3. **Consistent rather than realistic.** The mechanics are simple, so the art need not be
   hyper-realistic. It must hang together with the painted rooms and keep the game's fun, gritty feel.
4. **Nothing that does not contribute.** If a detail cannot be seen on a phone, leave it out.
5. **Spend the performance budget.** Aim for the best looks that stay comfortably smooth, about 90%
   of the way to the limit. Do not optimise what makes no difference the player can feel.

## Where to start

| What                  | Where                                                              |
| --------------------- | ------------------------------------------------------------------ |
| The fighter           | `Desktop\Gambit assets and notes\first figher.blend` (Blender 5.3) |
| Likeness references   | `reference\` beside it. The user judges against the angled picture |
| Earlier build scripts | `fighter build scripts\` beside it                                 |
| Safety copies         | `old versions\` beside it                                          |
| Pictures in use today | `src/client/ui/in-game/fighter-art`                                |
| The fight scene       | `src/client/ui/in-game/fight-arena`, starting at `fight-scene.tsx` |

What the model is now:

- About 400,000 triangles: body 107,000, mohawk 189,000, wraps 74,000, shorts 38,000.
- Two 4096 px skin maps, and 158 shape keys on the body.
- A 52 bone skeleton with **Mixamo bone names**, so Mixamo animations should fit it directly.
- A corrective smooth, a mask and a subdivision modifier, none of which carry over to the game.
- Actions "Hero stance", "Hero stance matched" and "Reference T pose".
- Shape keys named "Reference ..." hold the likeness to the user's pictures.

Rules for the Blender file:

- Work in that one file. Put a safety copy in `old versions\` before anything hard to undo, and say so.
- Do not re-run the old fit scripts over the likeness keys. They have hard-coded paths and pixel sizes.
- Keep the skin bump strength near 0.22. Higher reads as gravel.
- Check the body from the side and all round, not only from the front.

## Order of work

Each stage ends with something the user can look at. **Get their approval before the next one**, and
never build on art that is missing or incomplete without saying so first.

1. **Choose the look.** Put the current fighter in a test page in the game, over a fight room, in two
   looks: a simplified smooth one and a faceted low-triangle one. The user judges both on their phone.
2. **Prove the route with one physique.** Slim the model, bake its maps, export it, and play a guard,
   a walk and a punch in the test page. Match the Blender view to the game. Everything after this
   depends on it, so fix problems here.
3. **Nine physiques.** Show them side by side.
4. **Clothes, hair and wraps** on all nine.
5. **Animations**, in the two batches below.
6. **Into the fight.** Show recorded fights with 3D fighters, then test eight at once.

## Nine physiques

Strength sets how much muscle, and fitness how lean and defined. **Everybody is the same height**, and
is never scaled to look bigger or smaller.

| Strength \ Fitness | Low              | Middle   | High             |
| ------------------ | ---------------- | -------- | ---------------- |
| **High**           | Heavy, big, soft | Powerful | Big and shredded |
| **Middle**         | Soft, some belly | Average  | Athletic         |
| **Low**            | Slight and unfit | Slim     | Lean and wiry    |

- One body mesh and one skeleton. The nine are settings of sliders, not nine models.
- Each corner and middle must read differently **at phone size, in a fighting stance, from the side**.
  Avoid comic extremes.
- The face stays the same man in all nine.
- Muscle definition also needs a soft and a toned relief map, blended by fitness.
- The game has five steps of each stat (`shared-game-rules/fighter-physique.ts`). Low, middle and high
  are steps 1, 3 and 5. Steps 2 and 4 are blends halfway between, which costs no new art.

## Clothes, hair and wraps

- Separate meshes on the shared skeleton, with the same size and tone sliders as the body.
- Checked on all nine physiques, in a high kick, a deep duck and lying down, for skin showing through.
- The body underneath is hidden where it can never be seen.
- Hair is flat strips with hair painted on, not strands, with as few overlaps as will look right.

## Animations

Made once on the shared skeleton and used by every physique. Check each on the slightest and the
biggest, for arms passing through the body.

- **In place**: the game moves the fighter, so walks and runs do not travel.
- **Stretchable**: how long an action lasts follows from the fighter's speed and energy. Mark the
  moment of contact in each attack, and expect playing speeds from about 0.7 to 1.5 times.
- **Attacks**: a short wind-up, a very fast strike, a brief hold on contact, a slower recovery. At jaw
  height, the fist or foot reaches about 0.45 of body height in front of the feet. The game slides the
  attacker to make it meet.
- **Sources**: Mixamo first, adjusted by hand where needed. Check its licence terms before shipping.

Times are for an ordinary fighter.

| First batch, enough for a fight | Plays                                          |
| ------------------------------- | ---------------------------------------------- |
| Guard (standing)                | Loop                                           |
| Walk, run                       | Loop                                           |
| Back away with guard up         | Loop                                           |
| Punch                           | 0.14 s wind-up, contact at 0.28 s, 0.6 s out   |
| Uppercut                        | As the punch                                   |
| Kick                            | 0.28 s wind-up, contact at 0.62 s, 0.9 s out   |
| Cover up (defending)            | Into the pose and hold                         |
| Block                           | About 1 s                                      |
| Dodge                           | About 1 s                                      |
| Taking a hit                    | About 1.3 s                                    |
| Knocked out                     | 0.35 s from hit to knees to falling, then lies |
| Victory                         | About 1.2 s, ending arms up                    |

| Second batch, showing condition | Plays                  |
| ------------------------------- | ---------------------- |
| Hands on knees (resting)        | Loop, about 2 s        |
| Exhausted, barely standing      | Loop                   |
| Hurt, holding ribs              | Loop                   |
| Being sick                      | Loop, hand to mouth    |
| Hallucinating                   | Loop, holding the head |
| Rampage roar                    | 0.4 s                  |
| Flinch from an old injury       | 0.7 s                  |

**Faces**, as shape keys: neutral, focus, exertion, pain, exhausted, stunned, victory.

**Marks**, as layers over the skin: sweat, bruises, and the heavier marks of an assault.
`read-visible-condition.ts` says when each shows.

An animation that does not exist yet borrows the nearest one and shows the small amber diamond that
marks missing art today.

## The look

- Settled at stage 1. Until then: gritty, not cartoon, no coloured rim light painted on the body.
- **Blender must show what the game shows.** Make a "game view" in the file: the Standard view
  transform, EEVEE, the game's camera angle and its lights, and only materials that export. Record its
  settings here. The test page has the final word.
- The camera looks side-on from low down, as the painted floors are seen.
- Materials are plain image maps: colour, relief (normal) and roughness. Bake anything procedural.
- Colour maps may carry soft shading in creases, but no light from any direction.
- The game lights the fighter with two lights, and puts a soft shadow under the feet.

## Performance limits

| Goal                       | Target                                      |
| -------------------------- | ------------------------------------------- |
| Weakest phone supported    | About four years old, mid-range             |
| Smoothness                 | 60 frames a second wanted, never under 30   |
| Everything 3D, to download | 8 MB or less                                |
| Graphics memory in a fight | 200 MB or less, the room and crowd included |
| Largest fight              | 8 fighters                                  |

For one fighter with hair, shorts and wraps, **for the detailed look**:

| Part                        | Ordinary fight (2 to 4) | Battle royale (8) |
| --------------------------- | ----------------------- | ----------------- |
| Triangles                   | 30,000                  | 12,000            |
| of which hair               | 6,000                   | 2,000             |
| Skin colour and relief maps | 2048 px                 | 1024 px           |
| Shorts, wraps, hair maps    | 1024 px                 | 512 px            |
| Materials                   | 4 or fewer              | 4 or fewer        |
| Bones                       | 60 or fewer, 4 a point  | The same          |

A faceted look would need roughly 5,000 triangles and very small maps.

- Keep two versions: the detailed **master** in the Blender file, never loaded by the game, and the
  slimmed **game version** made from it. Never damage the master to meet a limit.
- Export 16 shape keys or fewer. A fighter's physique does not change during a fight, so apply it once
  as they are loaded.
- Export glTF (`.glb`) with meshopt geometry and KTX2 textures. A file that is small on disk can
  still be large in memory.

## In the game

- Keep the painted rooms. Draw 3D fighters between the room and the near fence and crowd, following
  the same camera (`follow-fight.ts`) and the same floor positions and depth scale.
- Turn a fighter to face left rather than mirroring them, so that marks stay on the same side.
- Load fighters before the first week, as pictures are loaded now (`src/client/asset-preloading`).
- The TV and phones show the same fight. Keep the painted fighters as the fallback until the 3D ones
  are approved.
- Read `docs/Repo Organisation & Separation of Concerns.md` and the Next.js guides first.

## Done means

- [ ] All nine physiques tell apart at phone size, and are the same man
- [ ] No skin through clothes in any animation, on any physique
- [ ] Every animation in the first batch is there, and missing ones are marked
- [ ] Blows visibly meet, between the slightest and the biggest too
- [ ] Looks right in the game, not only in Blender
- [ ] Within the download and memory targets
- [ ] Smooth with 8 fighters on a real phone, after several minutes
- [ ] The user has seen it on their own phone and approved it

## Progress

Add a line for each stage approved, with what was decided.

# 3D Fighter Specification

The brief for making 3D fighters and getting them into the game. A new session should be able to work
from this document alone. Keep it true: record every decision and every number that a test changes.

**Status (31 December 2026): the latest generation is the fifteen fighters saved in the Blender file**, each
with a model of their own (`public/fighter-model/fighters`). No phone has tested the numbers here.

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

| What                  | Where                                                                      |
| --------------------- | -------------------------------------------------------------------------- |
| The fighter           | `Gambit fighters.blend` (Blender 5.3) in the private repo `Gambit-Blender` |
| Likeness references   | `reference\` beside it. The user judges against the angled picture         |
| Earlier build scripts | `fighter build scripts\` beside it                                         |
| Safety copies         | `old versions\` beside it                                                  |
| Pictures in use today | `src/client/ui/in-game/fighter-art`                                        |
| The fight scene       | `src/client/ui/in-game/fight-arena`, starting at `fight-scene.tsx`         |

What the model is now:

- About 400,000 triangles: body 107,000, mohawk 189,000, wraps 74,000, shorts 38,000.
- Two 4096 px skin maps, and 158 shape keys on the body.
- A 52 bone skeleton with **Mixamo bone names**, so Mixamo animations should fit it directly.
- A corrective smooth, a mask and a subdivision modifier, none of which carry over to the game.
- Actions "Hero stance", "Hero stance matched" and "Reference T pose".
- Shape keys named "Reference ..." hold the likeness to the user's pictures.

Rules for the Blender file:

- Work in that one file. Press **Back up now** in the Gambit tab before anything hard to undo, and say so.
- The file and its reference pictures stay out of this public repository.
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

| First batch, enough for a fight | Plays                                              |
| ------------------------------- | -------------------------------------------------- |
| Guard (standing)                | Loop                                               |
| Walk, run                       | Loop                                               |
| Back away with guard up         | Loop                                               |
| Punch                           | 0.14 s wind-up, contact at 0.28 s, 0.6 s out       |
| Kick                            | 0.28 s wind-up, contact at 0.62 s, 0.9 s out       |
| Cover up (defending)            | Into the pose and hold                             |
| Block                           | About 1 s                                          |
| Dodge                           | About 1 s                                          |
| Taking a hit                    | About 1.3 s                                        |
| Knocked out                     | 0.35 s from hit to knees to falling, then lies     |
| Victory                         | A 1.4 s stare and one fist up, then held, repeated |

| Second batch, showing condition | Plays                  |
| ------------------------------- | ---------------------- |
| Hands on knees (resting)        | Loop, about 2 s        |
| Exhausted, barely standing      | Loop                   |
| Hurt, holding ribs              | Loop                   |
| Hurt walk, limping              | Loop, 1.3 s            |
| Feeling sick, hand to mouth     | 0.6 s                  |
| Being sick                      | 2.5 s                  |
| Hallucinating                   | Loop, holding the head |
| Flinch: driven back, side held  | 0.9 s                  |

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
- The TV and phones show the same fight. No 2D art stands in for the 3D fighter: a stick figure shows
  for the moment it takes the model to load.
- Read `docs/Repo Organisation & Separation of Concerns.md` and the Next.js guides first.

## Putting it in the game

The user asked for the model to be finished in one go, so stages 1 to 5 were built without stopping for
approval. Show them the fighter in a test page on their phone first, then carry on into the fight.

### Retiring a version

A big rework of the model never overwrites the one players have seen. Small fixes do not count.
Before exporting the rework:

1. Copy the model, manifest and skin textures from `public/fighter-model` into
   `public/fighter-model/version-N`, where N is the next number.
2. Add `blender-model-N` to `fighterGenerations` in `fighter-look.ts`, just before `blender-model`,
   which stays last and so stays the latest.
3. Add it to `versions` in `model-3d/model-files.ts`, and to the characters in the model lab.

A retired version's files are never exported over. `version-1` is the 3D fighter as it first was,
before the waist and chest were reshaped. `version-2` is the one with the tattoos and scars painted into
its skin, before the jaw, thighs and hands were reshaped. `version-3` is the last single fighter, retired
on 31 December 2026 when the saved fighters took its place.

### What exists

`public/fighter-model`. Files are loaded by address; their textures are not game pictures, so they stay out
of `src/client` and its picture preloader.

| File                    | What it is                                                                   |
| ----------------------- | ---------------------------------------------------------------------------- |
| `fighter.glb`           | The 52 bone skeleton and the animations every saved fighter shares, 1.5 MB   |
| `fighters/<name>.glb`   | One saved fighter as the Gambit panel dresses them, about 2 MB               |
| `fighter-manifest.json` | Height, animation lengths, contact moments and points, walking speeds        |
| `skin-normal-soft.webp` | The relief of an unfit body. The one inside each model is the toned one      |
| `skin-bruises.webp`     | Marks, laid over the skin colour by their alpha                              |
| `skin-assault.webp`     | The heavier marks of an assault, the same way                                |
| `skin-sweat.webp`       | A mask, white where the skin gets wet. Make those places glossier and darker |

- **Who is who:** `blenderFighters` in `shared-types/game/fighter-look.ts` lists them. The server shares
  them evenly over the pool. A new saved fighter needs publishing and adding to that list.
- **Loading:** only the animations and the shared textures are preloaded. A fighter's own model is fetched
  when somebody first needs to see them, and a stick figure stands in until then. All share one WebGL
  renderer.
- **Size of a fighter:** 35,000 to 49,000 triangles, over the 30,000 aimed for. Hair, legwear, footwear,
  wraps and the mouth are slimmed as they are exported (`TRIANGLE_LIMITS`). Colours, tattoos, scars, paint
  and skin tone are worked into the pictures: skin at 1024 px, everything else at 512 or less.
- **The files need** `EXT_meshopt_compression`, `KHR_mesh_quantization` and `EXT_texture_webp`. In three.js,
  set `MeshoptDecoder` on the `GLTFLoader`.
- **Space:** metres, y up, origin on the floor between the feet, facing +z. Every fighter is the same
  height. Turn the fighter to face left or right; do not mirror.

### Physique

Every part a fighter wears has morphs named `physique_s{1,3,5}_f{1,3,5}` (strength, fitness); `s3_f3` is the
base shape and has no morph. The game has five steps of each stat, and the 3D models show them in pairs
(`model-3d/model-physique.ts`): a stat of 0 to 3 is shape 1, 4 to 7 is shape 3, and 8 or more is shape 5. Set
it once when the fighter is loaded. A fitness shape of 1 takes the soft skin relief.

### Faces

`Body` has a `face_*` morph for every expression in `fighter-expressions.ts` except neutral, which is no
morph; `knocked-out` is `face_knocked_out`. `read-visible-condition.ts` says which shows. The first that
applies wins:

| Recorded pose or state            | Face                                                    |
| --------------------------------- | ------------------------------------------------------- |
| `knocked-out`                     | knocked out (eyes closed)                               |
| `victorious`                      | victory                                                 |
| rampaging                         | rampage, for as long as the rampage lasts               |
| hallucinating                     | hallucinating, for as long as the hallucination lasts   |
| `feeling-sick`, `being-sick`      | sick                                                    |
| `stunned`                         | stunned                                                 |
| `taking-hit`, `flinching`         | pain                                                    |
| winding up, punching, kicking     | exertion                                                |
| hardly any energy, then stamina   | exhausted, then pain                                    |
| anything else, defending included | by spirit: scared, worried, neutral, confident or amped |

Sick turns the face green, by the `_FACEFLUSH` attribute of the body's skin, which says how
much of each place is face. Hallucinating also lays the `Eyes.Spiral` meshes over
the eyes. A rampage colours nothing on the model: the arena gives the fighter a red glow. A winner wears
the focus face, not the victory one. A retired model has only the first six faces, and shows the nearest of them.

### Animations

Clips are named `fighter.<name>`, keyed at 50 frames a second, and all stay in place. Play an action so
that it lasts as long as the recording says it did. The manifest gives each contact moment.

| Recorded pose or state               | Clip                                                               |
| ------------------------------------ | ------------------------------------------------------------------ |
| `standing`                           | `guard`                                                            |
| `walking`, `running`, `backing-away` | `walk`, `run`, `back-away`, sped to the ground covered             |
| `punch-wind-up` and `punching`       | `punch` as one clip                                                |
| `kick-wind-up` and `kicking`         | `kick` as one clip                                                 |
| `defending`                          | `cover-up`, held on its last frame                                 |
| `blocking`, `dodging`, `taking-hit`  | `block`, `dodge`, `take-hit`                                       |
| `flinching`                          | `flinch`                                                           |
| `recovering`                         | `rest`, or `exhausted` with low energy, or `hurt` with low stamina |
| `standing`, tired or hurt            | `exhausted`, `hurt`                                                |
| `walking`, hurt                      | `hurt-walk`, sped to the ground covered                            |
| `feeling-sick`                       | `feel-sick`, held on its last frame                                |
| `being-sick`                         | `be-sick`, once, with vomit from the mouth on each retch           |
| `stunned`                            | `hallucinate`                                                      |
| `roaring`, as a rampage takes hold   | `guard`                                                            |
| `knocked-out`                        | `knocked-out`, held on its last frame                              |
| `victorious`                         | `victory`, then repeated from 1.4 s while they are shown           |

`stand` is the pose for outside a fight, the Portrait Stance: feet wide, head lowered, fists held low. `model-3d/choose-clips.ts` holds the rules in use today.

- A strike is one clip with its wind-up inside it. The recording splits them into two poses, so start the
  clip at the wind-up and line its contact moment up with the recorded one.
- Cross-fade between clips over about 90 ms. The body movement in `drawn-2d/read-body-motion.ts` is for the
  painted pictures: the clips already lunge, recoil and bob.
- **Making blows meet:** the manifest gives where the fist or foot is at contact and where a jaw is in
  guard, both as `[left, up, forwards]`. The fighters should stand the sum of the two forwards values
  apart, which replaces `distanceAtContact` in `step-to-contact.ts`. The arena's standing height
  corresponds to `heightMetres`.

### Changing the model

To put the Blender file as it stands into the game, run `publish_fighter.py` in a Blender of its own, from
the project folder:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\blender-fighter\publish_fighter.py
```

It writes the animations and every saved fighter, then `shrink-fighter-models.mjs` stores the shapes in
fewer bits, and it never saves the file. `make_fighter.py` rebuilds the model from the master instead, which
loses the shaping done by hand; publish afterwards. The `Fighters` scene shows the model with a side-on
orthographic camera 0.95 m up, two suns (warm 3.2, cool 1.1), EEVEE and the Standard view transform.

### Portraits

Outside the arena a saved fighter is pictured from the waist up with their fists raised, in
`src/client/ui/in-game/portraits/fighters`. `render_portraits.py` draws them from the Blender file at its
full quality, so they are not limited by the game models' budget. Run it like `publish_fighter.py`, after
publishing a change to how a fighter looks. A portrait shows the middle physique, so it does not follow
strength, fitness or injuries. A new saved fighter also needs adding to `portrait-pictures.ts`.

### Extra looks

`build_looks.py` makes the other hairstyles, shorts, pants and fingerless cycling gloves for the Gambit panel. They
sit in the `Fighter looks` collection, which the export leaves alone, so **the game does not have them
yet**. The body keeps the skin under every garment: a mask hides it while the garment is worn, and the
export drops what the game's own shorts and wraps cover. Tattoos and scars are never painted into the
skin picture; each is a see-through layer in the `tattoos` or `scars` folder of `Gambit-Blender`.

Every physique has the same hands (decided 29 December 2026).

**Faces** (30 December 2026). The panel has three: White, Asian and Black, and each allows only the skin
tones that go with it (`FACES` in `gambit_panel.py`). `build_faces.py` makes the Asian and Black ones from
pictures in `reference/faces` of `Gambit-Blender`: a `head_*` shape on the body, mouth and beards, and a
see-through picture of brows and lips in the `faces` folder. White is the head as it was. They await the
user’s verdict and are **not in the game**. Run the script again after a rebuild or a change to the head.

The same day `build_face_hair.py` made fourteen hairstyles and five beards from the user’s fifteen pictures in
that folder. Both faces were refined against the later eight. They too await the verdict and are **not in the
game**. Run it after `build_hair.py`, then `build_faces.py`, which gives the new beards the face shapes. Each
is 1,500 to 13,700 triangles, so several need slimming before the game can use them.

Colours are picked with a colour picker and saved as `#rrggbb`; a picked colour keeps the light and
dark of what it goes on. In the panel **Hair colour** is the hair itself, beards included, and **Dye colour** goes only on the dyed
part of the styles in `TWO_PART_HAIR`. Painted stubble keeps its own colours.

Two pairs of fighting gloves (`build_fighting_gloves.py`) and six pairs of shoes (`build_fighting_shoes.py`)
are modelled after the pictures in the art repository's `reference/gear`. They await a verdict and are not in
the game. A pair of gloves is about 6,000 triangles and a pair of shoes 10,000 to 13,500, so both need slimming first.
Every glove, the cycling pair too, is made by `glove_shell.py`: cut along exact lines and hemmed down onto
the skin, with skin hidden only where a whole face of it lies inside.

Six kinds of legwear (`build_fighting_legwear.py`) and four kinds of wraps (`build_fighting_wraps.py`) follow
the pictures in the art repository's `reference/legwear`. Muay Thai shorts took the place of the boxing
trunks (now built by `build_muay_thai_shorts.py`), and the first wraps are now called Mixed hand wraps. None is in the game yet. The same builders later replaced the plainer jeans, gi trousers, fight shorts,
stitched joggers, nylon cargos, boots, sneakers and maroon wraps under their old names.

The fighter "Moth" was made on 30 December 2026 from the user's three views in `reference/moth` of
`Gambit-Blender`, and awaits their verdict. `paint_moth_skin.py` lifts the chest tattoo out of the front
view and paints the dark eyes and black nails; `build_moth_parts.py` makes the leopard crop, nylon
cargos, sneakers, forearm bandage, rings and the **Piercings** choices. Hair of two colours takes the
panel's dye colour and keeps its black.

The same day the user found the hands too big and the waist too small on him. Every fighter's hands,
with the finger bones, were made 12% smaller, and the waist above the pants of the strength 1, fitness 5
body alone was made fuller, up to 17% wider. Both live only in `Gambit fighters.blend`.

The fighter "Spider" was made on 30 December 2026 from the user's three views in `reference/spider` of
`Gambit-Blender`, and awaits their verdict. `build_spider_parts.py` makes the side-swept hair and the slit
shorts over tights, and `paint_spider_skin.py` draws the broken record tattoo and the scars. What Moth's
and Spider's scripts share is in `part_building.py` and `skin_painting.py`.

The fighter "Brawler" was made on 30 December 2026 from the user's three views in `reference/brawler`, and
awaits their verdict. `build_brawler_parts.py` makes the braided mohawk, the pointed beard (which follows
every expression), the dark red wraps, the torn three-quarter cargos and the laced boots;
`paint_brawler_skin.py` paints the furnace tattoo, the scars and the body hair. The panel gained **Facial
hair** and **Body hair** choices; body hair is a see-through picture in the `bodyHairs` folder.

The fighter "Feral" was made on 30 December 2026 from the user's three views in `reference/feral`, and awaits
their verdict. `paint_feral_skin.py`
paints the rat tattoo and the scars. What the hair and trouser scripts share is in
`part_building.py`.

`build_wardrobe_parts.py` makes clothes for any fighter from `reference/wardrobe`: ripped jeans, cargo
joggers, work boots and low sneakers. Trousers and laced shoes are built by shared functions in
`part_building.py`.

The same day two faults that drew hard-edged lines on the chest were fixed. Blender's cast shadows are off,
as the game has none. `mend_chest_relief.py` fills a blank patch that the bake had left across the pecs of
both relief pictures; run it after `bake_textures.py`. The published model still carries the old pictures.

`soften_unfit_bodies.py` shapes the three fitness 1 bodies. Strength 3 and 5 are fat: muscle outlines
smoothed away, a slack chest, a soft belly and love handles. Strength 1 is thin and soft: the lean strength 1,
fitness 3 body with its muscle smoothed off, a small pot belly and a little flesh over the hips. The panel
paints no muscle on any of them. `round_gut.py`, run straight after it, gives the strength 3 and 5 ones one round
gut that hangs over the waistband; what is worn does not swell with it. It then draws their waists in, so that
fitness 1 stands about as far from fitness 3 as the neighbouring bodies do from each other. It awaits the user’s verdict and is **not yet in the game**.
`make_fighter.py` does not run it: after a rebuild, run it last, after the scripts below and the three next.

`fit_seat.py` takes the square ledge out of the back of every pair of shorts and trousers.
`build_muay_thai_shorts.py` cuts the Muay Thai shorts after their picture. `dress_black_jeans.py` turns the
two pairs of black jeans into ripped, faded punk denim, with the rips listed in `jeans_rips.py`.

The fighter "Centipede" was made on 30 December 2026 from the user's three views in `reference/centipede` of
`Gambit-Blender`, and awaits their verdict. He is meant for strength 1, fitness 1. `build_face_hair.py` makes
the streaked crop, `build_fighting_legwear.py` the zipped trousers, and `paint_centipede_skin.py` the tattoo
and scars. The smoked eyes in `paint_moth_skin.py` were deepened for him, so Moth wears the new ones too.

`paint_dragon_tattoo.py` lifts a dragon from `reference/dragon` onto the right chest, shoulder and arm. The
top knot is made of fine strands by `build_face_hair.py`.

On 30 December 2026 the user found the hips, buttocks and thighs out of shape. `shape_hips_and_thighs.py`
refits all nine to a man’s girths (the table at its top), tapers each thigh into the knee, stretches every
pair of shorts across the seat and moves the seat’s weighting toward the pelvis. It is **not yet in the
game** either. Run it first on a rebuilt file.

The same day `carry_shoulders.py` tied the top of each shoulder to its collarbone, so that a punching
shoulder rises with the arm, and the jab lifts that shoulder further. The movement is in the game; the
skin weights go with the new bodies. Run it after the hips script on a rebuilt file.

The user then found the buttocks flat. `shape_buttocks.py` makes them high and round on fit fighters, lower
and slacker on unfit ones, and fuller with strength. It awaits their verdict and is **not yet in the
game**. Run it after the hips script on a rebuilt file.

Hyena's spikes, Spider's side sweep, Feral's mullet and goatee and Brawler's beard were remade on the same day
as see-through cards of fine strands (`build_hair.py`, with the technique in `hair_cards.py`), which awaits
the user's verdict. Each is 4,000 to 6,300 triangles, against 16,000 to 55,000 for the solid locks before; a
game version of a fighter still needs hair and beard together slimmed to the 6,000 allowed above, and the
braided mohawk (18,800) rebuilt.

The user rejected that goatee. Feral's moustache and stubble are now painted on a soft second skin, with no
loose strands, and his hair takes its colour from the artwork.

The user then found fitness 5 skinny, and less impressive than fitness 3, when fitness is meant to show
as definition. `define_fittest.py` gives the strength 1 and 3 fitness 5 bodies fuller muscle with furrows
between it (from `muscle_shapes.py`), and the panel now paints a fitness 3 body with much less muscle
detail than a fitness 5 one. Both are **not yet in the game**, which also still needs the same difference
in its relief maps. Run it after the shoulder script on a rebuilt file.

The fighter "Hyena" was started from artwork the user chose (29 December 2026). They liked its tattoo,
scars, hand wraps and ankle wraps, and rejected its hair, face and reshaped body as nothing like the
artwork. The body and faces were put back as they were. These parts live only in `Gambit fighters.blend`:
`build_looks.py` keeps them but cannot remake them.

The strength 5, fitness 5 shape alone was remade on 29 December 2026, from the middle body, against the
user’s artwork in `reference/brawler` of `Gambit-Blender`, and awaits their verdict. It too lives only in
the file, so a rebuild with `make_fighter.py` loses it.

The strength 5, fitness 1 shape was put back on 30 December 2026 to how it stood before the corner
fighters were reshaped on 29 December, which the user rejected. The waist and hips, hidden under clothes in
that older copy, are smoothed rather than copied.

On 30 December 2026 every fighter was given one new head structure, the `Face structure` key, fitted
to `reference/hyena/head.png` in the art repository, with ordinary adult skull proportions. It is the
same for all fighters and physiques and is baked into the exported body. The hairstyles were moved to
fit it. Hyena differs by his hair and face paint only. It awaits the user’s verdict.

The inside of the mouth was added the same day by `scripts/blender-fighter/build_mouth.py`: a deep,
dark cavity in the body (`Mouth cavity` key and `Mouth lining` material) and an object `Mouth` of
teeth, gums and tongue, about 6,000 triangles, with the same `face_*` shapes as the body so that it
follows every expression. The `Face structure` key lives only in the art file, so a full rebuild with
`make_fighter.py` would lose it.

`scripts/blender-fighter/shape_faces.py` then reshaped every expression, and is now where a face is
tuned: it replaces the `face_*` shapes that the build and mouth scripts make, so run it after them. It
also adds a `Resting face` key under all of them, turns the eyeballs to look ahead, lifts the eye
colours, and repaints in the .blend the shut eyelids and the creases between the brows. These are
**not in the game**: the published model has the older head and no teeth.

Later that day the user gave a front picture of the head they want, `reference/hyena/head-front.png` in
the art repository. `shape_skull.py` fits every fighter to it with a `Skull shape` key on the body and on
whatever is worn on the head: a longer lower face, ears lower and closer, rounder eyes, a straighter
nose and a thinner lower lip. It awaits the user's verdict and is **not in the game**. On a rebuild run
`build_mouth.py`, then `shape_skull.py`, then `shape_faces.py`. Fewer teeth now show, those at the sides
in shadow, and the disc that takes a picked eye colour is an iris only, the size of the one under it.
Where a hairstyle built for an earlier head has sunk into this one, `lift_hair.py` lifts it clear; only
the styles listed at its top are done.

The punch was made one unbroken movement, and `scripts/blender-fighter/soften_shoulders.py` handed
most of the skin below each armpit back to the torso, so that a reaching arm no longer drags a point
out of the side of the chest. The weights are a compromise with the arms-overhead poses.

### Blaze

Blaze (31 December 2026) is not built by the panel. They are a finished model the user made with
Meshy, kept in `reference/blaze` of `Gambit-Blender`, and the user asked for them exactly as that model is,
on a new skeleton of their own. `build_finished_model.py -- blaze` thins the mesh to about 49,000 triangles, fits a skeleton
with the Mixamo bone names to their joints, poses the shared movements again for it, paints sweat, bruises
and assault marks for their skin picture, and writes `Blaze.blend`, `fighters/blaze.glb` and
`public/fighter-model/blaze`. `render_portraits.py` draws their portrait. Run the script again after a
change to `animate_fighter.py`, because `publish_fighter.py` does not touch Blaze.

Blaze is one mesh with one picture, so **they look the same in all nine physiques and have no facial
expressions**. Their model is 3.4 MB and their skin picture 2048 px, both over what the others use.

Blaze was tried on the shared skeleton the same day, then moved back to their own, which the user prefers.
`put_finished_models_in.py`, run inside the fighters file after a build, adds their model, skeleton and
animations to it, and the Gambit panel lists them with the others, to look at and animate but not to dress.

The user also asked for the build of strength 3 and fitness 5 to be Blaze's body and skeleton. So anybody of that
build, in the game and in the Gambit panel, is drawn as Blaze, with Blaze's face, hair and clothes, and their
portrait in the game is Blaze's too. The rule is `readBlenderCharacter` in `model-files.ts` and `BLAZE_BUILD`
in `gambit_panel.py`.

On 1 January 2027 the user asked for the build of strength 1 and fitness 5 to have Blaze's body shape while
keeping each fighter's own face, hair and clothes. `shape_like_blaze.py`, run inside the fighters file, scales
that build's trunk, arms and shins to Blaze's measures and moves everything worn with them. It reaches the game
only when the fighters are published again.

Later that day the user asked for the build of strength 1 and fitness 5 to be all of Blaze, as strength 3 and
fitness 5 is. That replaces the reshaping above for this build, and `BLAZE_BUILDS` in `gambit_panel.py` now
holds both.

### Moth at strength 1, fitness 3 and 5

On 1 January 2027 the user gave a finished model of Moth for the build of strength 1 and fitness 3, kept in
`reference/moth-meshy` of `Gambit-Blender`. `build_finished_model.py -- moth-meshy` gives it a skeleton of its
own and the shared movements, and writes `Moth Meshy.blend`; `put_finished_models_in.py` adds it to the
fighters file, where the Gambit panel shows it for Moth at that build. The same day they asked for it at
strength 1, fitness 5 too, in place of Blaze, for Moth alone. Like Blaze it is one mesh with one
picture, so it has no expressions and nothing on it can be changed.

The user then judged the model as it came the right strength 1, fitness 3 body, and asked for the other eight
to be made from it. `shape_finished_physiques.py`, run by the build, moves its skin by as far as the game
fighter's moves between the same two bodies, furrows the fitness 5 ones and smooths the picture of the
fitness 1 ones. The panel shows this model for Moth at all nine. The eight await the user's verdict.

It is **not in the game**: that needs it
added to `model-files.ts`, and its marks and sweat pictures painted.

### Known weak spots

- The animations were posed by script, not taken from Mixamo, so there is no licence to check. They are
  simpler than captured movement.
- A small triangle of skin shows at the waistband while the kicking leg is raised.
- Roughness is one number for each material, not a map.
- The faceted look was not tried.
- Painted muscles are faded off soft bodies in Blender only (`shade_skin_by_fitness.py`). The game still
  shows them until the export and the game read the same shading.
- Clips were checked by eye on chosen frames, not on every physique at every frame.

- 31 December 2026: the user asked for every saved fighter in the game, so the hair, faces, clothes and
  bodies described above as awaiting a verdict or not in the game are now in it. Known faults carried over
  from the file: Scum's side sweep stands clear of their head, and the zips of Centipede's trousers fly out
  in a kick.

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

- 27 December 2026: stages 1 to 5 built as the detailed look, waiting for the user to judge them.
- 27 December 2026: stage 6. The user asked for it to fight beside every earlier generation of
  fighter art rather than replace them, flaws and all. The layered painted pieces stand in while it
  loads, or on a phone that cannot draw it. It runs on plain three.js with one copy of the model.

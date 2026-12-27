# 3D Fighter Model Specification

What every 3D fighter, clothing item and hairstyle should be made to, so that it looks as good as it
can and still plays smoothly on a phone.

**Status: starting targets, not yet tested.** No 3D fighter has run in the game. Change a number here
once a test on a real phone shows it should change.

## What has to be met

| Goal                       | Target                                      |
| -------------------------- | ------------------------------------------- |
| Weakest phone supported    | About four years old, mid-range             |
| Smoothness                 | 60 frames a second wanted, never under 30   |
| Everything 3D, to download | 8 MB or less                                |
| Graphics memory in a fight | 200 MB or less, the room and crowd included |
| Largest fight              | 8 fighters                                  |

## Two versions of everything

- **Master:** made as detailed as you like, kept in the Blender file. It is never loaded by the game.
- **Game version:** slimmed down from the master, to the limits below. Never edit the master to meet
  a limit.

## Limits for one fighter

Body, hair, shorts and wraps together.

| Part                        | Ordinary fight (2 to 4)        | Battle royale (8) |
| --------------------------- | ------------------------------ | ----------------- |
| Triangles, whole fighter    | 30,000                         | 12,000            |
| of which hair               | 6,000                          | 2,000             |
| Skin colour and relief maps | 2048 px                        | 1024 px           |
| Shorts, wraps, hair maps    | 1024 px                        | 512 px            |
| Materials (separate parts)  | 4 or fewer                     | 4 or fewer        |
| Skeleton                    | 60 bones or fewer, 4 per point | The same          |

## One body, many fighters

- There is **one body mesh and one skeleton**. Every fighter is that body with different settings.
- **Size and tone** are sliders (shape keys) between four shapes: slight and soft, slight and toned,
  big and soft, big and toned. Strength sets size and fitness sets tone.
- **Muscle definition** also needs a soft and a toned relief map, blended by fitness.
- **Faces** are a small set of sliders, plus colour.
- **Skin colour** is a tint or a colour map.
- **Scars, tattoos, bruises, sweat and assault marks** are layers over the skin, not new models.
- **Hair, shorts and wraps** are separate small meshes on the same skeleton.
- Export 16 sliders or fewer. Settings that do not change during a fight are applied once, as the
  fighter is loaded.

## Every clothing item and hairstyle

- Uses the shared skeleton.
- Has the same size and tone sliders as the body, so it fits all four shapes.
- Is checked on all four shapes, in a high kick, a deep duck and lying down, for skin showing through.
- Hides the body underneath it where that skin can never be seen.
- Hair is made of flat strips with hair painted on, not strands. Use as few overlapping strips as will
  look right.

## Look

- **Not settled.** It does not need to be hyper-realistic: simpler, faceted low-triangle looks are
  being considered. The limits and map rules here assume a detailed look, and would drop a lot for a
  simple one.
- What Blender shows must be what the game shows. Model and light in Blender the way the game draws,
  and check every model in the game before it counts as finished.
- Materials are plain image maps: colour, relief (normal) and roughness. Blender's procedural
  materials, hair curves and smoothing modifiers do not carry over, so bake or apply them first.
- Colour maps carry soft shading in creases, and no light or shadow from any direction. The game
  lights the fighter.
- The game has two lights and a soft shadow under the feet.

## Animation

- Every animation is made once, for the shared skeleton, and used by every fighter.
- Fast strikes: a short wind-up, a very fast hit, a brief hold on contact, a slower recovery.
- Check each one on the slightest and the biggest body, for arms passing through the torso.

## Files

- Export as glTF (`.glb`), with geometry compressed (meshopt) and textures compressed (KTX2).
- Size each map as above. A file that is small on disk can still be large in memory.

## Before a model counts as finished

- [ ] Within the triangle, texture and material limits
- [ ] Fits all four body shapes
- [ ] Looks right in the game's lighting, not only in a Blender render
- [ ] Looks right at the size it appears on a phone
- [ ] Smooth with 8 fighters on a real phone, after several minutes of play

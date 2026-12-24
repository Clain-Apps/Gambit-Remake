# Rook art prompts

Use one ChatGPT conversation. Do the steps in order, and do not go on until the last image is right. Attach the named files from this folder every time.

## Step 1: get the look right

Attach `style-reference-fighters.png` and `style-reference-room.png`.

```text
Create one full-body character image for a 2D fighting game. The first attached image shows existing fighters from this game: match their painting style, level of realism, proportions and camera angle exactly. The second shows the room he will stand in. Do not draw the room.

STYLE: semi-realistic digital painting with fine painted detail, natural anatomy, realistic skin and fabric, and muted, earthy, slightly desaturated colours. Gritty and grounded, like a serious underground fight drama.

NOT THIS STYLE: no cartoon, comic book, anime, cel shading, ink lines, black outlines or exaggerated features.

LIGHTING: flat, neutral, even white light from all around, as in a reference photo taken on an overcast day. Use only soft shading, enough to show the form of the muscles. The game adds its own lighting. No rim light, edge light, backlight, coloured light, glow, shimmer, chromatic aberration, strong highlights or cast shadow. The edges of the body must have the same natural colour as the rest of the skin. If a reference image has a coloured or bright edge, ignore it.

CHARACTER: Rook, a man of about 30 with light brown skin, short messy black hair with one natural white streak at the front, shaved sides, dark stubble, a small old scar across the nose, and thick dark eyebrows. Average height, medium build with some muscle. Bare chest, plain worn charcoal shorts with no stripe, charcoal hand wraps, bare feet. No tattoos, no logos, no text.

POSE: boxing guard, body turned three-quarters to the right of the image, looking to the right, exactly like the men in the first attached image. Both fists are just below the chin and do not cover the face. The whole body is visible, with the soles of the feet on one level.

OUTPUT: one figure, centred, on a fully transparent background, as a PNG. No floor, shadow, border or text.
```

Save the image you like as `rook-approved.png`.

## Step 2: the heads

Attach `rook-approved.png` and `style-reference-fighters.png`.

```text
Create a sprite sheet of only the head of the man in the first attached image. Same man, same painting style, same flat neutral lighting. These heads will be placed on separate body images in a game.

LAYOUT: 1536 x 1024 pixels, fully transparent background, an invisible grid of 4 columns and 2 rows, with one head centred in each cell and clear empty space around it. No lines, labels or text.

EVERY HEAD: exactly the same size, position, angle, hair and lighting. Turned three-quarters to the right, looking right, upright and not tilted. Include the hair, ears, jaw and a short piece of neck that ends in a clean, straight, horizontal edge. No shoulders. Only the expression changes.

EXPRESSIONS, left to right:
Row 1: (1) terrified, eyes wide, mouth open. (2) worried, brows raised, lips tight. (3) calm and serious, mouth closed. (4) focused and determined, slight confidence.
Row 2: (5) confident, small smirk. (6) fired up, fierce open grin. (7) furious roar, teeth showing. (8) in pain, eyes squeezed shut, teeth clenched.
Keep the expressions believable, like a good film actor. Do not exaggerate them like a cartoon.

LIGHTING: flat, neutral, even white light. No rim light, edge light, coloured light, glow, shimmer, chromatic aberration, outlines or shadows.
```

Save it as `rook-heads.png`.

## Step 3: one body in every pose

Send this four times, once for each pose sheet. Attach `rook-approved.png` and one `pose-sheet-….png`. Start with the medium build that is already filled in.

```text
Create a sprite sheet of one man's body for a 2D fighting game. The first attached image shows the painting style, skin, shorts and hand wraps to use. The second attached image is the pose sheet: copy the layout and each of its 8 poses exactly, in the same order, with the same camera angle and facing direction. Take only the poses from it, not the man, his clothes or his lighting.

NO HEAD: this is the body layer only, because the head is a separate image added by the game. Leave the head out completely. The neck ends in a clean, straight, skin-coloured edge just under where the jaw would be, like a tailor's mannequin. No blood or wound. Leave the space where the head would be empty and transparent. Where a pose has hands on the head, face or mouth, stop the hands just beside or below that empty space.

BUILD: BUILD_DESCRIPTION. Exactly the same man in all 8 poses: same height, shoulder width, waist, muscle, body fat, skin tone, shorts and wraps.

LAYOUT: 1536 x 1024 pixels, fully transparent background, an invisible grid of 4 columns and 2 rows. One pose in each cell, all at the same scale as the pose sheet, standing on the same level in each row. Nothing is cut off, overlaps or touches another pose. No lines, labels or text.

STYLE: semi-realistic digital painting, natural anatomy, muted colours. No cartoon, comic book, cel shading, ink lines or black outlines.

LIGHTING: flat, neutral, even white light with only soft shading. The game adds its own lighting. No rim light, edge light, coloured light, glow, shimmer, chromatic aberration, strong highlights or cast shadows. The edges of the body have the same natural colour as the rest of the skin.
```

Replace `BUILD_DESCRIPTION` with: `medium frame, average muscle, flat stomach with only slight definition`

Name the files `body-size-3-tone-3-sheet-1.png` to `-sheet-4.png`.

**Stop here and give Claude the heads and these four sheets.** Make the other bodies only when this one looks right in a fight.

## Step 4: the other bodies

The same prompt, with a build made of one size and one tone. Also attach the finished medium sheet for the same poses, and add this line: `Keep the style, skin, shorts, wraps, poses, height and scale of the third attached image. Change only the build.`

| Step | Size, from strength                            | Tone, from fitness                                          |
| ---- | ---------------------------------------------- | ----------------------------------------------------------- |
| 1    | very thin, narrow shoulders, skinny arms, legs | very soft, no visible muscle, belly as large as size allows |
| 2    | slim, light frame, slightly thin arms          | soft, little definition, a small belly                      |
| 3    | medium frame, average muscle                   | flat stomach with only slight definition                    |
| 4    | large, broad shoulders, thick arms and legs    | lean and athletic, clear abdominal muscles                  |
| 5    | huge, massive shoulders, chest, arms and legs  | extremely lean, every muscle clearly defined                |

New fighters only have the four bodies with size 1 or 2 and tone 1 or 2, so make those first. All 25 bodies are 100 sheets.

# Paints what the fighter "Moth" wears on the skin: the moth tattoo, taken from the artwork in
# reference/moth, and the dark eyes and black nails. Run in "Gambit fighters.blend". The pictures land in
# the tattoos and paints folders beside it, laid out like the skin picture, for the Gambit panel to find.
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import shaped_points  # noqa: E402

SIZE = 2048
body = bpy.data.collections["Game fighter"].objects["Body"]
rig = bpy.data.collections["Game fighter"].objects["FighterRig"]
eyes = bpy.data.collections["Game fighter"].objects["Eyes"]
points = shaped_points(body)


def weight_of(*bones):
    wanted = {group.index for group in body.vertex_groups if group.name.removeprefix("mixamorig:") in bones}
    return np.array([sum(g.weight for g in v.groups if g.group in wanted) for v in body.data.vertices])


def paint_layer(colour_at, values):
    """Runs colour_at over every place of the skin picture that the body uses. values are per body point."""
    pixels = np.zeros((SIZE, SIZE, 4), np.float32)
    mesh = body.data
    uv = np.array([corner.uv[:] for corner in mesh.uv_layers["UVMap"].data]) * SIZE
    mesh.calc_loop_triangles()
    for triangle in mesh.loop_triangles:
        corners = uv[list(triangle.loops)]
        edges = np.array((corners[1] - corners[0], corners[2] - corners[0])).T
        if abs(np.linalg.det(edges)) < 1e-9:
            continue
        low = np.clip(np.floor(corners.min(0)).astype(int) - 2, 0, SIZE - 1)
        high = np.clip(np.ceil(corners.max(0)).astype(int) + 2, 0, SIZE - 1)
        columns, rows = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
        offset = np.stack((columns + 0.5 - corners[0, 0], rows + 0.5 - corners[0, 1]), -1)
        shares = offset @ np.linalg.inv(edges).T
        shares = np.dstack((1 - shares.sum(-1), shares[..., 0], shares[..., 1]))
        longest = np.linalg.norm(corners - np.roll(corners, 1, 0), axis=1).max()
        inside = shares.min(-1) > -1.5 / max(longest, 1)
        if not inside.any():
            continue
        colour = colour_at(shares[inside] @ values[list(triangle.vertices)])
        here = (rows[inside], columns[inside])
        is_more = colour[:, 3] >= pixels[here][:, 3]
        pixels[here[0][is_more], here[1][is_more]] = colour[is_more]
    return pixels


def save(pixels, folder, name):
    image = bpy.data.images.new("painting", SIZE, SIZE, alpha=True)
    image.pixels.foreach_set(pixels.ravel())
    os.makedirs(bpy.path.abspath("//" + folder), exist_ok=True)
    image.filepath_raw = bpy.path.abspath(f"//{folder}/{name}.png")
    image.file_format = "PNG"
    image.save()
    bpy.data.images.remove(image)
    # A copy already open in Blender would otherwise keep showing the old picture.
    for loaded in bpy.data.images:
        if bpy.path.abspath(loaded.filepath) == bpy.path.abspath(f"//{folder}/{name}.png"):
            loaded.reload()


def blurred(values, radius):
    """A box blur, run twice."""
    for _ in range(2):
        for axis in (0, 1):
            padded = np.concatenate((
                np.repeat(values.take([0], axis), radius + 1, axis), values,
                np.repeat(values.take([-1], axis), radius, axis),
            ), axis)
            total = padded.cumsum(axis)
            values = (total.take(range(2 * radius + 1, total.shape[axis]), axis)
                      - total.take(range(0, total.shape[axis] - 2 * radius - 1), axis)) / (2 * radius + 1)
    return values


# ---------- the tattoo, lifted out of the artwork. Places are in pixels of the artwork.

ARTWORK_MIDDLE = 253.8
METRES_PER_PIXEL = 0.00156
# Height in the artwork against height on the body: moon, skull, navel and the waistband.
HEIGHTS = ((196.0, 1.46), (204.0, 1.442), (260.0, 1.355), (393.0, 1.11), (461.0, 0.99))
# Outlines that hold the tattoo's ink, so that the shadows of the muscles are not taken for it.
OUTLINES = (
    # both pairs of wings, with the antennae and the skull between them
    ((119, 205), (135, 196), (190, 202), (230, 216), (222, 196), (236, 196), (254, 190), (275, 196), (290, 196),
     (281, 217), (330, 202), (375, 200), (389, 210), (380, 234), (345, 258), (323, 265), (330, 278), (325, 291),
     (300, 297), (281, 288), (272, 300), (262, 316), (254, 322), (246, 316), (236, 298), (226, 288), (205, 297),
     (182, 290), (176, 275), (185, 263), (162, 258), (135, 236), (121, 218)),
    # the dotted legs
    ((236, 290), (247, 298), (219, 326), (212, 322)),
    ((272, 290), (261, 298), (289, 326), (296, 322)),
    ((240, 296), (250, 296), (253, 328), (246, 332)),
    ((268, 296), (258, 296), (255, 328), (262, 332)),
    # the line down the middle and the mark below the navel
    ((250, 318), (259, 318), (258, 386), (251, 386)),
    ((249, 440), (261, 440), (261, 467), (249, 467)),
)


def inside_outline(x, y, outline):
    inside = np.zeros(x.shape, bool)
    for (x1, y1), (x2, y2) in zip(outline, outline[1:] + outline[:1]):
        if y1 != y2:
            inside ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return inside


def lift_ink():
    """How much ink there is at each pixel of the front artwork."""
    image = bpy.data.images.load(bpy.path.abspath("//reference/moth/front.webp"), check_existing=True)
    width, height = image.size
    colour = np.array(image.pixels[:], np.float32).reshape(height, width, 4)[::-1, :, :3]
    light = colour @ np.array((0.3, 0.55, 0.15), np.float32)
    y, x = np.mgrid[0:height, 0:width].astype(float)
    inked = np.zeros((height, width), bool)
    for outline in OUTLINES:
        inked |= inside_outline(x, y, outline)
    # The bare skin's lightness under the ink, judged from the skin round about it.
    skin = (~inked | (light > 0.5)).astype(np.float32)
    around = blurred(light * skin, 14) / np.maximum(blurred(skin, 14), 1e-3)
    ink = np.clip((0.86 - light / np.maximum(around, 0.2)) / 0.34, 0, 1)
    return ink * inked


def tattoo_layer():
    ink = lift_ink()
    height, width = ink.shape
    normals = np.array([vertex.normal for vertex in body.data.vertices])
    front = np.clip((-normals[:, 1] + 0.1) / 0.35, 0, 1) * (1 - np.clip(weight_of("Head", "Neck") * 2, 0, 1))
    front *= (points[:, 1] < 0.04) & (np.abs(points[:, 0]) < 0.24)
    from_body, from_art = [h for _, h in HEIGHTS][::-1], [h for h, _ in HEIGHTS][::-1]
    values = np.stack((
        ARTWORK_MIDDLE + points[:, 0] / METRES_PER_PIXEL,
        np.interp(points[:, 2], from_body, from_art),
        front * ((points[:, 2] > 0.97) & (points[:, 2] < 1.48)),
    ), 1)

    def colour_at(at):
        x, y = np.clip(at[:, 0], 0, width - 1.001), np.clip(at[:, 1], 0, height - 1.001)
        left, top = x.astype(int), y.astype(int)
        right_share, down_share = x - left, y - top
        here = (ink[top, left] * (1 - right_share) * (1 - down_share)
                + ink[top, left + 1] * right_share * (1 - down_share)
                + ink[top + 1, left] * (1 - right_share) * down_share
                + ink[top + 1, left + 1] * right_share * down_share)
        colour = np.empty((len(at), 4), np.float32)
        colour[:, :3] = (0.085, 0.08, 0.085)
        colour[:, 3] = np.clip((here - 0.12) * 1.3, 0, 0.9) * np.clip(at[:, 2], 0, 1)
        return colour

    return paint_layer(colour_at, values)


# ---------- dark eyes and black nails


def eye_middles():
    still = shaped_points(eyes)
    return [still[still[:, 0] * side > 0].mean(0) for side in (1, -1)]


def nail_amount():
    """1 on the back of each finger's last joint."""
    amount = np.zeros(len(points))
    normals = np.array([vertex.normal for vertex in body.data.vertices])
    for side in ("Left", "Right"):
        wrist = np.array(rig.data.bones[f"mixamorig:{side}Hand"].head_local)
        index = np.array(rig.data.bones[f"mixamorig:{side}HandIndex1"].head_local)
        pinky = np.array(rig.data.bones[f"mixamorig:{side}HandPinky1"].head_local)
        middle = np.array(rig.data.bones[f"mixamorig:{side}HandMiddle1"].head_local)
        back = np.cross(index - pinky, middle - wrist)
        back /= np.linalg.norm(back)
        thumb = np.array(rig.data.bones[f"mixamorig:{side}HandThumb2"].head_local)
        if (thumb - wrist) @ back > 0:
            back = -back
        for finger in ("Thumb", "Index", "Middle", "Ring", "Pinky"):
            bone = rig.data.bones[f"mixamorig:{side}Hand{finger}3"]
            start, end = np.array(bone.head_local), np.array(bone.tail_local)
            along = (points - start) @ (end - start) / ((end - start) @ (end - start))
            mine = weight_of(f"{side}Hand{finger}3") > 0.5
            amount[mine & (along > 0.3) & (normals @ back > 0.45)] = 1
    return amount


def paint_layer_of_eyes_and_nails():
    head = np.clip(weight_of("Head") * 2 - 0.6, 0, 1)
    values = np.concatenate((points, head[:, None], nail_amount()[:, None]), 1)
    middles = eye_middles()
    random = np.random.default_rng(5)
    grain = random.random((64, 64, 64))

    def colour_at(at):
        where, is_head, nail = at[:, :3], at[:, 3], at[:, 4]
        shade = np.zeros(len(at))
        for middle in middles:
            out = where - middle
            # wider than tall, and reaching further under the eye than over it
            tall = np.where(out[:, 2] < 0, 0.019, 0.0155)
            reach = np.hypot(out[:, 0] / 0.027, out[:, 2] / tall)
            shade = np.maximum(shade, np.clip((1.18 - reach) / 0.6, 0, 1) * (np.abs(out[:, 1]) < 0.045))
        cells = (where * 700).astype(int) % 64
        rough = 0.8 + 0.4 * grain[cells[:, 0], cells[:, 1], cells[:, 2]]
        colour = np.empty((len(at), 4), np.float32)
        colour[:, :3] = (0.075, 0.05, 0.05)
        colour[:, 3] = np.clip(shade * 0.76 * rough, 0, 0.84) * is_head
        is_nail = nail > 0.5
        colour[is_nail] = (0.02, 0.018, 0.022, 0.95)
        return colour

    return paint_layer(colour_at, values)


save(tattoo_layer(), "tattoos", "Death moth")
save(paint_layer_of_eyes_and_nails(), "paints", "Smoked eyes and black nails")
result = "painted"

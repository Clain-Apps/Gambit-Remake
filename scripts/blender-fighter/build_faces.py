# Gives the fighter other faces for the panel's Face section: a shape key "head_<name>" on the body, mouth
# and beards, and a see-through picture of brows and lips in the "faces" folder. Run inside Blender with the
# art file open; running it again rebuilds them all.
import math
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fighter_parts import coordinates, shaped_points
from skin_painting import blurred, body, paint_layer, save

# A change pushes or widens the skin around one place, fading out over "reach" (metres, across, deep, high).
# The fighter faces -Y. A change off the middle is made to both sides, with sideways movement outwards.
#   ("move", place, reach, movement)      ("widen", place, reach, how many times as wide)
SHAPES = {
    "black": (
        ("widen", (0, -0.170, 1.601), (0.022, 0.030, 0.014), 1.72),       # broad nostrils
        ("move", (0, -0.170, 1.622), (0.014, 0.030, 0.026), (0, 0.0075, 0)),  # low, straight bridge
        ("move", (0, -0.176, 1.603), (0.013, 0.022, 0.011), (0, 0.0045, 0)),
        ("move", (0, -0.158, 1.580), (0.034, 0.040, 0.024), (0, -0.0045, 0)),  # mouth sits forward
        ("move", (0, -0.160, 1.586), (0.020, 0.020, 0.0055), (0, -0.0050, 0.0022)),  # full upper lip
        ("move", (0, -0.156, 1.569), (0.020, 0.020, 0.0065), (0, -0.0058, -0.0026)),  # full lower lip
        ("widen", (0, -0.155, 1.578), (0.030, 0.030, 0.012), 1.12),
        ("move", (0.028, -0.152, 1.653), (0.028, 0.035, 0.010), (0, -0.0035, 0)),  # heavy brow
        ("move", (0.058, -0.122, 1.625), (0.022, 0.040, 0.018), (0.0040, -0.0022, 0)),  # cheekbones
        ("move", (0.043, -0.128, 1.592), (0.022, 0.042, 0.024), (0.0025, -0.0055, 0)),  # full cheeks
        ("move", (0.030, -0.150, 1.6455), (0.018, 0.022, 0.0055), (0, -0.0022, -0.0012)),  # heavy lids
        ("widen", (0, -0.100, 1.585), (0.085, 0.090, 0.050), 1.04),
        ("move", (0.062, -0.085, 1.565), (0.022, 0.045, 0.022), (0.0055, 0, 0)),  # square jaw
    ),
    "asian": (
        ("move", (0, -0.168, 1.628), (0.015, 0.035, 0.028), (0, 0.0125, 0)),  # low bridge
        ("move", (0, -0.176, 1.603), (0.016, 0.028, 0.015), (0, 0.0095, 0.001)),  # small nose
        ("widen", (0, -0.168, 1.600), (0.022, 0.030, 0.013), 1.28),
        ("widen", (0, -0.100, 1.600), (0.090, 0.090, 0.055), 1.075),        # broad face
        ("move", (0.028, -0.150, 1.653), (0.028, 0.035, 0.012), (0, 0.0050, 0.001)),  # flat brow
        ("move", (0.030, -0.148, 1.6445), (0.021, 0.022, 0.0058), (0, -0.0040, -0.0032)),  # full upper lid
        ("move", (0.014, -0.148, 1.637), (0.0055, 0.018, 0.0055), (0.0015, -0.0016, -0.0012)),  # inner fold
        ("move", (0.049, -0.140, 1.640), (0.010, 0.022, 0.008), (0.001, 0, 0.0040)),  # outer corner lifted
        ("move", (0.054, -0.124, 1.618), (0.024, 0.042, 0.019), (0.0042, -0.0055, 0)),  # high, wide cheekbones
        ("move", (0.042, -0.128, 1.592), (0.023, 0.042, 0.025), (0.0025, -0.0065, 0)),  # full cheeks
        ("move", (0.060, -0.090, 1.570), (0.024, 0.045, 0.022), (0.0035, 0, 0)),
        ("move", (0, -0.150, 1.548), (0.024, 0.030, 0.014), (0, 0.003, 0.001)),
        ("move", (0.031, -0.146, 1.6320), (0.016, 0.018, 0.0040), (0, -0.0010, 0.0010)),  # lower lid raised
    ),
}

# Brows as points from the inner end to the outer (x, z), how thick they are at each, and the colours of
# brows and lips. Colours are for light skin: the panel's skin tone darkens them with the rest.
PAINTING = {
    "black": {
        "brow": ((0.009, 1.6475, 0.0075), (0.026, 1.6540, 0.0092), (0.043, 1.6550, 0.0070), (0.056, 1.6500, 0.0022)),
        "brow colour": (0.075, 0.050, 0.040), "brow strength": 0.95,
        "lip colour": (0.45, 0.25, 0.23), "lip strength": 0.72, "lips": (0.0250, 0.0115, 0.0135),
    },
    "asian": {
        "brow": ((0.012, 1.6495, 0.0058), (0.028, 1.6535, 0.0080), (0.046, 1.6575, 0.0062), (0.060, 1.6570, 0.0020)),
        "brow colour": (0.060, 0.045, 0.038), "brow strength": 0.95,
        "lip colour": (0.62, 0.36, 0.33), "lip strength": 0.45, "lips": (0.0225, 0.0080, 0.0100),
    },
}
# Where the brows painted on the skin picture lie, to be covered before the new ones go on.
OLD_BROW = ((0.004, 1.6440, 0.0130), (0.026, 1.6510, 0.0170), (0.045, 1.6530, 0.0140), (0.062, 1.6470, 0.0080))
LIP_SEAM = 1.5782


def displaced(points, changes):
    """How far each place moves to become the other face."""
    total = np.zeros_like(points)
    for kind, place, reach, amount in changes:
        for side in (1, -1) if place[0] else (1,):
            centre = np.array(place, float) * (side, 1, 1)
            share = np.exp(-(((points - centre) / reach) ** 2).sum(1))[:, None]
            if kind == "move":
                total += share * np.array(amount, float) * (side, 1, 1)
            else:
                total[:, 0] += share[:, 0] * (points[:, 0] - centre[0]) * (amount - 1)
    return total


def shape_heads():
    collection = bpy.data.collections["Game fighter"]
    looks = bpy.data.collections["Fighter looks"]
    worn = [collection.objects["Body"], collection.objects["Mouth"],
            *(obj for obj in looks.objects if obj.name.startswith("FacialHair."))]
    for obj in worn:
        keys = obj.data.shape_keys
        if keys is None:
            obj.shape_key_add(name="Basis", from_mix=False)
            keys = obj.data.shape_keys
        for name in SHAPES:
            old = keys.key_blocks.get("head_" + name)
            if old:
                obj.shape_key_remove(old)
        standing = shaped_points(obj)
        basis = coordinates(keys.key_blocks[0])
        for name, changes in SHAPES.items():
            key = obj.shape_key_add(name="head_" + name, from_mix=False)
            key.relative_key = keys.key_blocks[0]
            moved = basis + displaced(standing, changes)
            key.data.foreach_set("co", moved.astype(np.float32).ravel())
            key.value = 0


def near_line(where, line):
    """How far inside a tapering stroke each place is: 1 in the middle, 0 at its edge and beyond."""
    inside = np.zeros(len(where))
    mirrored = np.abs(where[:, 0])
    for (x1, z1, t1), (x2, z2, t2) in zip(line, line[1:]):
        way = np.array((x2 - x1, z2 - z1))
        offset = np.stack((mirrored - x1, where[:, 2] - z1), 1)
        along = np.clip(offset @ way / (way @ way), 0, 1)
        off = np.linalg.norm(offset - along[:, None] * way, axis=1)
        half = (t1 + (t2 - t1) * along) / 2
        inside = np.maximum(inside, np.clip(1 - off / half, 0, 1))
    return inside


def skin_without_brows(points):
    """The skin picture with the old brows covered by the colour of the skin around them, and how much of each
    place was covered."""
    def covered(where):
        colour = np.zeros((len(where), 4), np.float32)
        colour[:, 3] = np.clip(near_line(where, OLD_BROW) * 2.2, 0, 1) * (where[:, 1] < -0.1)
        return colour

    cover = paint_layer(covered, points)[..., 3]
    picture = bpy.data.images["skin_colour"]
    pixels = np.empty(len(picture.pixels), np.float32)
    picture.pixels.foreach_get(pixels)
    pixels = pixels.reshape(picture.size[1], picture.size[0], 4)[..., :3]
    # an average of only the skin that is not brow
    keep = (cover < 0.05).astype(np.float32)
    around = blurred(pixels * keep[..., None], 24) / np.maximum(blurred(keep, 24), 1e-4)[..., None]
    return around, blurred(cover, 3)


def brow_hairs(line):
    """Short strokes along a brow, each a start and a direction across the face, leaning up and outwards."""
    random = np.random.default_rng(31)
    hairs = []
    for (x1, z1, t1), (x2, z2, t2) in zip(line, line[1:]):
        for _ in range(55):
            share = random.random()
            thickness = t1 + (t2 - t1) * share
            start = np.array((x1 + (x2 - x1) * share, z1 + (z2 - z1) * share + random.uniform(-0.5, 0.4) * thickness))
            lean = math.atan2(z2 - z1, x2 - x1) + random.uniform(0.05, 0.45)
            # short towards the tail, or the last hairs would streak out to the temple
            length = random.uniform(0.003, 0.0052) * min(1.0, 0.35 + thickness / 0.006)
            hairs.append((start, np.array((math.cos(lean), math.sin(lean))) * length))
    return hairs


def paint_faces():
    points = shaped_points(body)
    around, cover = skin_without_brows(points)
    grain = np.random.default_rng(7)

    for name, face in PAINTING.items():
        width, above, below = face["lips"]

        def lips_at(where, face=face):
            """A bowed upper lip and a rounder lower one, between the corners of the mouth."""
            x, z = where[:, 0], where[:, 2]
            across = np.clip(np.abs(x) / width, 0, 1)
            top = LIP_SEAM + above * (1 - across ** 2) ** 0.7 * (1 - 0.18 * np.exp(-(x / 0.0035) ** 2))
            bottom = LIP_SEAM - below * (1 - across ** 2) ** 0.6
            lip = np.clip(np.minimum(top - z, z - bottom) / 0.0018 + 0.5, 0, 1) * (across < 1) * (where[:, 1] < -0.1)
            colour = np.zeros((len(where), 4), np.float32)
            colour[:, :3] = face["lip colour"]
            colour[:, 3] = lip * face["lip strength"]
            return colour

        hairs = brow_hairs(face["brow"])

        def brows_at(where, face=face, hairs=hairs):
            """A soft shade with the brow's own hairs drawn over it."""
            colour = np.zeros((len(where), 4), np.float32)
            colour[:, :3] = face["brow colour"]
            brow = np.clip(near_line(where, face["brow"]) * 1.9, 0, 1) * (where[:, 1] < -0.1)
            if not (np.abs(where[:, 2] - face["brow"][1][1]) < 0.03).any():
                return colour
            drawn = np.zeros(len(where))
            flat = np.stack((np.abs(where[:, 0]), where[:, 2]), 1)
            for start, way in hairs:
                along = np.clip((flat - start) @ way / (way @ way), 0, 1)
                off = np.linalg.norm(flat - start - along[:, None] * way, axis=1)
                drawn = np.maximum(drawn, np.clip((0.00062 * (1 - 0.6 * along) - off) / 0.0003 + 0.5, 0, 1))
            drawn *= where[:, 1] < -0.1
            colour[:, 3] = np.maximum(brow * face["brow strength"] * 0.55, drawn * face["brow strength"])
            return colour

        def creases_at(where):
            """The folds that make a face a grown man's: beside the nose and mouth, and under the eyes."""
            colour = np.zeros((len(where), 4), np.float32)
            colour[:, :3] = (0.22, 0.12, 0.09)
            fold = near_line(where, ((0.019, 1.605, 0.004), (0.031, 1.591, 0.0055), (0.036, 1.571, 0.002)))
            under = near_line(where, ((0.015, 1.627, 0.002), (0.030, 1.6235, 0.006), (0.047, 1.629, 0.002)))
            colour[:, 3] = np.maximum(fold * 0.55, under * 0.35) * (where[:, 1] < -0.1)
            return colour

        # the covered brows first, then lips and brows laid over them
        layer = np.dstack((around * (1 + (grain.random(cover.shape) - 0.5) * 0.10)[..., None], cover)).astype(np.float32)
        for painter, softness in ((creases_at, 3), (lips_at, 1), (brows_at, 0)):
            top = paint_layer(painter, points)
            if softness:
                top[..., 3] = blurred(top[..., 3], softness)
            # short uneven hairs and creases rather than one flat colour
            top[..., :3] *= (1 + (blurred(grain.random(cover.shape), 1) - 0.5) * 0.7)[..., None]
            share = top[..., 3:]
            alpha = share + layer[..., 3:] * (1 - share)
            layer[..., :3] = (top[..., :3] * share + layer[..., :3] * layer[..., 3:] * (1 - share)) / np.maximum(alpha, 1e-6)
            layer[..., 3:] = alpha
        save(layer, "faces", name.capitalize())


shape_heads()
paint_faces()

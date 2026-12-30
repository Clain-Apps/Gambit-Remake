# Paints what the fighter "Centipede" wears on the skin, after the artwork in reference/centipede: a
# centipede climbing from the right shoulder up the neck to the temple, and old thin scars. Run in
# "Gambit fighters.blend".
import math
import os
import sys

import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
for module in ("fighter_parts", "skin_painting"):
    sys.modules.pop(module, None)
from skin_painting import along_stroke, lay_scar, on_skin, paint_layer, points, save, surface  # noqa: E402

random = np.random.default_rng(47)


def beside_head(y, height):
    """The skin of the right side of the head or neck, seen straight from that side."""
    return np.array(surface.ray_cast(Vector((-0.3, y, height)), Vector((1.0, 0.0, 0.0)))[0])


def on_front(x, height):
    return np.array(surface.ray_cast(Vector((x, -0.4, height)), Vector((0.0, 1.0, 0.0)))[0])


# from the tail on the shoulder to the head at the temple
SPINE = [
    on_front(-0.175, 1.405), on_front(-0.160, 1.440), on_front(-0.128, 1.450), on_front(-0.096, 1.462),
    on_front(-0.068, 1.482), beside_head(-0.040, 1.510), beside_head(-0.046, 1.535), beside_head(-0.060, 1.562),
    beside_head(-0.078, 1.590), beside_head(-0.087, 1.620), beside_head(-0.092, 1.646), beside_head(-0.090, 1.674),
    beside_head(-0.084, 1.698),
]


def along_spine(step):
    """Places and headings every step metres along the spine."""
    lengths = np.concatenate(([0.0], np.cumsum([np.linalg.norm(b - a) for a, b in zip(SPINE, SPINE[1:])])))
    for distance in np.arange(0.0, lengths[-1], step):
        index = min(int(np.searchsorted(lengths, distance, "right")) - 1, len(SPINE) - 2)
        share = (distance - lengths[index]) / (lengths[index + 1] - lengths[index])
        place = SPINE[index] + (SPINE[index + 1] - SPINE[index]) * share
        heading = SPINE[index + 1] - SPINE[index]
        spot, normal, _, _ = surface.find_nearest(Vector(place))
        normal = np.array(normal)
        heading = heading - normal * (heading @ normal)
        heading /= np.linalg.norm(heading)
        yield np.array(spot), heading, np.cross(normal, heading), distance / lengths[-1]


def strokes():
    """Every stroke of the centipede as its two ends and its thickness at each."""
    out = []
    for place, heading, across, share in along_spine(0.0115):
        # plump in the middle, thin at the tail
        thick = 0.0030 + 0.0030 * math.sin(math.pi * min(share * 0.85 + 0.12, 1.0))
        out.append((place - heading * 0.0022, place + heading * 0.0022, thick * 1.1, thick * 0.9))
        out.append((place, place + heading * 0.008, thick * 0.3, thick * 0.3))
        for side in (1, -1):
            reach = 0.013 + 0.008 * (1 - share) + random.uniform(-0.0015, 0.0015)
            root = place + across * side * thick * 0.6
            knee = on_skin(place + across * side * (thick + reach * 0.55) - heading * 0.001)
            foot = on_skin(knee + across * side * reach * 0.45 - heading * random.uniform(0.004, 0.009))
            out.append((root, knee, 0.0019, 0.0013))
            out.append((knee, foot, 0.0013, 0.0003))
    place, heading, across, _ = list(along_spine(0.0105))[-1]
    head = on_skin(place + heading * 0.008)
    out.append((head - heading * 0.003, head + heading * 0.003, 0.0068, 0.0058))
    for side in (1, -1):
        bend = on_skin(head + heading * 0.012 + across * side * 0.011)
        out.append((head + across * side * 0.004, bend, 0.0019, 0.0012))
        out.append((bend, on_skin(bend + heading * 0.009 - across * side * 0.006), 0.0012, 0.0003))
    tail, tail_heading, tail_across, _ = next(along_spine(0.0105))
    for side in (1, -1):
        bend = on_skin(tail - tail_heading * 0.014 + tail_across * side * 0.006)
        out.append((tail, bend, 0.0016, 0.0010))
        out.append((bend, on_skin(bend - tail_heading * 0.012 + tail_across * side * 0.007), 0.0010, 0.0003))
    return out


def tattoo_layer():
    drawn = strokes()

    def colour_at(where):
        ink = np.zeros(len(where))
        for start, end, first, last in drawn:
            if np.linalg.norm(where - (start + end) / 2, axis=1).min() > 0.03:
                continue
            share, off = along_stroke(where, start, end)
            ink = np.maximum(ink, np.clip((first + (last - first) * share - off) / 0.0008 + 0.5, 0, 1))
        colour = np.empty((len(where), 4), np.float32)
        colour[:, :3] = (0.045, 0.045, 0.05)
        colour[:, 3] = ink * 0.94
        return colour

    return paint_layer(colour_at, points)


# Each scar from one place to another: x and height, in front (-) or behind (+).
SCARS = (
    ((-0.10, -0.2, 1.155), (-0.02, -0.2, 1.215)), ((-0.075, -0.2, 1.385), (-0.045, -0.2, 1.345)),
    ((-0.11, 0.2, 1.39), (-0.07, 0.2, 1.43)), ((0.06, 0.2, 1.33), (0.115, 0.2, 1.39)),
    ((-0.07, 0.2, 1.09), (-0.03, 0.2, 1.07)), ((-0.14, -0.2, 0.33), (-0.17, -0.2, 0.27)),
)


def scar_layer():
    def colour_at(where):
        colour = np.zeros((len(where), 4), np.float32)
        for start, end in SCARS:
            lay_scar(colour, where, np.array(start), np.array(end), 0.0022, (0.34, 0.14, 0.12), (0.62, 0.36, 0.32),
                     0.75)
        return colour

    return paint_layer(colour_at, points)


save(tattoo_layer(), "tattoos", "Centipede")
save(scar_layer(), "scars", "Old blade cuts")
result = "painted"

# Paints what the fighter "Feral" wears on the skin, after the artwork in reference/feral: the rats running
# over the right shoulder, and the scars with the long sewn one down the belly. Run in "Gambit
# fighters.blend". The pictures land in the tattoos and scars folders beside it, for the Gambit panel.
import os
import sys

import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("skin_painting", None)
from skin_painting import (  # noqa: E402
    along_stroke, body, lay_scar, on_skin, paint_layer, points, save, surface,
)

normals = np.array([vertex.normal for vertex in body.data.vertices])
grain = np.random.default_rng(43).random((64, 64, 64))


def rough(where, per_metre):
    cells = (where * per_metre).astype(int) % 64
    return grain[cells[:, 0], cells[:, 1], cells[:, 2]]


# ---------- the rats

# A rat seen from the side, running towards +along, drawn a body length of 1: strokes of
# (from, to, half width at the start, half width at the end).
RAT = (
    ((-0.30, 0.00), (0.05, 0.02), 0.13, 0.17), ((0.05, 0.02), (0.30, -0.01), 0.17, 0.10),
    ((0.30, -0.01), (0.56, -0.07), 0.11, 0.012),
    # ears
    ((0.30, 0.07), (0.27, 0.23), 0.055, 0.022), ((0.37, 0.05), (0.40, 0.19), 0.040, 0.015),
    # legs and claws
    ((0.16, -0.10), (0.25, -0.25), 0.050, 0.020), ((0.25, -0.25), (0.37, -0.27), 0.020, 0.006),
    ((0.04, -0.12), (0.00, -0.28), 0.040, 0.014), ((0.00, -0.28), (0.09, -0.33), 0.014, 0.004),
    ((-0.20, -0.08), (-0.14, -0.24), 0.085, 0.026), ((-0.14, -0.24), (-0.02, -0.29), 0.024, 0.006),
    ((-0.28, -0.04), (-0.40, -0.22), 0.050, 0.014),
    # tail
    ((-0.30, 0.00), (-0.52, 0.07), 0.042, 0.028), ((-0.52, 0.07), (-0.72, 0.02), 0.028, 0.018),
    ((-0.72, 0.02), (-0.88, -0.10), 0.018, 0.010), ((-0.88, -0.10), (-1.00, -0.06), 0.010, 0.004),
    # whiskers
    ((0.50, -0.05), (0.64, 0.07), 0.006, 0.002), ((0.50, -0.07), (0.70, -0.05), 0.006, 0.002),
    ((0.49, -0.08), (0.63, -0.18), 0.006, 0.002),
)
# Where each rat is: a place just off the skin, the way it runs, the way the skin faces there, and its length.
RATS = (
    # the big one over the right chest, running in towards the middle
    ((-0.120, -0.22, 1.398), (1.0, 0.0, -0.22), (-0.15, -1.0, 0.15), 0.160),
    # over the shoulder and collarbone, each clear of the next
    ((-0.098, -0.16, 1.496), (1.0, 0.0, -0.12), (-0.1, -0.8, 0.6), 0.072),
    ((-0.212, -0.17, 1.475), (1.0, 0.0, 0.18), (-0.45, -0.8, 0.4), 0.084),
    ((-0.262, -0.19, 1.362), (0.8, 0.0, 0.6), (-0.35, -0.9, 0.05), 0.062),
    # the outside and the back of the shoulder
    ((-0.34, -0.03, 1.425), (0.7, -0.65, 0.2), (-0.8, 0.0, 0.6), 0.088),
    ((-0.34, 0.00, 1.325), (0.4, -0.5, 0.75), (-1.0, 0.0, 0.2), 0.062),
    ((-0.21, 0.19, 1.445), (-0.6, 0.0, -0.8), (-0.3, 1.0, 0.3), 0.060),
    # up the side of the neck
    ((-0.12, -0.04, 1.545), (-0.2, -0.9, 0.35), (-0.9, 0.0, 0.45), 0.055),
)
# Smears and claw scratches trailing from them.
TRAILS = (
    ((-0.235, -0.2, 1.475), (-0.275, -0.2, 1.462)), ((-0.215, -0.2, 1.425), (-0.262, -0.2, 1.405)),
    ((-0.168, -0.2, 1.372), (-0.205, -0.2, 1.345)), ((-0.14, -0.2, 1.358), (-0.148, -0.2, 1.325)),
    ((-0.085, -0.2, 1.368), (-0.065, -0.2, 1.342)), ((-0.19, -0.2, 1.500), (-0.215, -0.2, 1.522)),
    ((-0.30, -0.15, 1.34), (-0.325, -0.15, 1.30)), ((-0.27, -0.15, 1.33), (-0.285, -0.15, 1.295)),
    ((-0.20, 0.2, 1.42), (-0.25, 0.2, 1.39)), ((-0.19, 0.2, 1.465), (-0.165, 0.2, 1.49)),
)


def stroke(along, up, start, end, first, last):
    """How much of a tapered stroke each place in a flat drawing takes."""
    start, end = np.array(start), np.array(end)
    way = end - start
    places = np.stack((along, up), 1)
    share = np.clip((places - start) @ way / (way @ way), 0, 1)
    off = np.linalg.norm(places - start - share[:, None] * way, axis=1)
    return first + (last - first) * share - off


def rat_colour(at):
    where, facing = at[:, :3], at[:, 3:6]
    ink = np.zeros(len(at))
    for place, runs, faces, length in RATS:
        faces = np.array(faces) / np.linalg.norm(faces)
        hit = surface.ray_cast(Vector(np.array(place) + faces * 0.15), Vector(-faces))[0]
        middle = np.array(hit) if hit else on_skin(place)
        ahead = np.array(runs) - faces * (np.array(runs) @ faces)
        ahead /= np.linalg.norm(ahead)
        upward = np.cross(faces, ahead)
        if upward[2] < 0:
            upward = -upward
        near = (np.linalg.norm(where - middle, axis=1) < length * 1.2) & (facing @ faces > 0.05)
        if not near.any():
            continue
        offset = where[near] - middle
        along, up = offset @ ahead / length, offset @ upward / length
        # fur stands out ragged round the outline
        fur = (rough(where[near], 520) - 0.5) * 0.022 + (rough(where[near], 210) - 0.5) * 0.02
        cover = np.zeros(near.sum())
        for start, end, first, last in RAT:
            wobble = fur if first > 0.05 else 0
            cover = np.maximum(cover, np.clip((stroke(along, up, start, end, first, last) + wobble) * length / 0.0012
                                              + 0.5, 0, 1))
        eye = np.hypot(along - 0.36, up - 0.01) < 0.022
        cover[eye] = 0.15
        ink[near] = np.maximum(ink[near], cover)
    for start, end in TRAILS:
        share, off = along_stroke(where, on_skin(start), on_skin(end))
        off = off + (rough(where, 330) - 0.5) * 0.004
        ink = np.maximum(ink, np.clip((0.0028 * (1 - share) - off) / 0.001, 0, 1) * 0.8)
    colour = np.empty((len(at), 4), np.float32)
    colour[:, :3] = (0.045, 0.035, 0.035)
    colour[:, 3] = np.clip(ink * (0.97 - 0.2 * rough(where, 650)), 0, 1)
    return colour


# ---------- the scars

# Each runs between two places just off the skin, with how wide it is.
SCARS = (
    ((-0.030, -0.20, 1.712), (-0.048, -0.20, 1.660), 0.0030),  # through the right brow
    ((-0.305, -0.20, 1.345), (-0.345, -0.20, 1.255), 0.0036),  # down the right upper arm
    ((-0.375, -0.20, 1.215), (-0.405, -0.25, 1.175), 0.0026),  # right forearm
    ((-0.425, -0.25, 1.165), (-0.400, -0.25, 1.145), 0.0022),
    ((0.105, -0.22, 1.430), (0.140, -0.22, 1.392), 0.0026),  # left chest
    ((0.070, -0.20, 1.250), (0.105, -0.20, 1.232), 0.0022),  # left ribs
)
# The long wound down the belly, sewn up: the places it runs through.
SEWN_UP = ((0.020, -0.30, 1.245), (0.004, -0.30, 1.195), (-0.010, -0.30, 1.140), (-0.008, -0.30, 1.085),
           (-0.016, -0.30, 1.030), (-0.014, -0.30, 0.995))


def scar_colour(at):
    colour = np.zeros((len(at), 4), np.float32)
    ragged = at + (np.stack([rough(at + i * 0.37, 260) for i in range(3)], 1) - 0.5) * 0.0028
    for start, end, width in SCARS:
        lay_scar(colour, ragged, start, end, width, (0.44, 0.12, 0.11), (0.62, 0.31, 0.28), 0.92)
    for start, end in zip(SEWN_UP, SEWN_UP[1:]):
        lay_scar(colour, ragged, start, end, 0.0068, (0.33, 0.055, 0.06), (0.56, 0.22, 0.20), 0.96)
        first, last = np.array(start), np.array(end)
        for share in (0.2, 0.55, 0.88):
            middle = first + (last - first) * share
            lay_scar(colour, ragged, middle + (-0.012, 0.0, -0.004), middle + (0.012, 0.0, 0.004), 0.0022,
                     (0.30, 0.07, 0.07), (0.55, 0.25, 0.22), 0.9)
    colour[:, 3] *= 1 - 0.15 * rough(at, 900)
    return colour


save(paint_layer(rat_colour, np.concatenate((points, normals), 1)), "tattoos", "Rats")
save(paint_layer(scar_colour, points), "scars", "Feral scars")
result = "painted"

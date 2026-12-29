# Paints what the fighter "Spider" wears on the skin, after the artwork in reference/spider: the broken
# record tattoo over the right chest, shoulder and arm, and the scars. Run in "Gambit fighters.blend". The
# pictures land in the tattoos and scars folders beside it, laid out like the skin picture, for the Gambit
# panel to find.
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("skin_painting", None)
from skin_painting import body, paint_layer, points, rig, save, weight_of  # noqa: E402

body.data.calc_loop_triangles()
surface = BVHTree.FromPolygons(
    [Vector(p) for p in points], [list(t.vertices) for t in body.data.loop_triangles]
)
normals = np.array([vertex.normal for vertex in body.data.vertices])
# Every point of the body with which way it faces and whether it is off the head.
values = np.concatenate((points, normals, 1 - np.clip(weight_of("Head", "Neck") * 2 - 0.4, 0, 1)[:, None]), 1)
grain = np.random.default_rng(31).random((64, 64, 64))


def rough(where, per_metre):
    cells = (where * per_metre).astype(int) % 64
    return grain[cells[:, 0], cells[:, 1], cells[:, 2]]


def on_skin(place):
    """The skin under a place just off it. Well in front or behind, that is straight through from there."""
    if abs(place[1]) >= 0.15:
        hit = surface.ray_cast(Vector(place), Vector((0.0, -np.sign(place[1]), 0.0)))[0]
        if hit:
            return np.array(hit)
    return np.array(surface.find_nearest(Vector(place))[0])


def along_stroke(where, start, end):
    """How far along the stroke each place is, from 0 to 1, and how far off it."""
    way = end - start
    share = np.clip((where - start) @ way / (way @ way), 0, 1)
    return share, np.linalg.norm(where - start - share[:, None] * way, axis=1)


def blade(where, path, width):
    """A sharp black splinter: full width at its broad end, coming to a point. path runs over the skin."""
    amount = np.zeros(len(where))
    places = [on_skin(p) for p in path]
    for number, (start, end) in enumerate(zip(places, places[1:])):
        share, off = along_stroke(where, start, end)
        overall = (number + share) / (len(places) - 1)
        half = width / 2 * (1 - overall) ** 0.8 * np.minimum(0.15 + overall * 4, 1)
        amount = np.maximum(amount, np.clip((half - off) / 0.0012, 0, 1))
    return amount


# ---------- the tattoo

# The record: where its middle is on the chest, and how big it is.
RECORD = (-0.080, 1.362)
RADIUS = 0.079

# Splinters flying off it: from, to and how wide at the root. Front of the body, as (x, z).
FRONT_SPLINTERS = (
    ((-0.112, 1.430), (-0.155, 1.478), 0.017), ((-0.085, 1.437), (-0.094, 1.482), 0.009),
    ((-0.043, 1.421), (-0.012, 1.440), 0.008), ((-0.022, 1.387), (0.022, 1.398), 0.007),
    ((-0.030, 1.335), (-0.004, 1.312), 0.012), ((-0.108, 1.302), (-0.128, 1.262), 0.017),
    ((-0.085, 1.298), (-0.090, 1.248), 0.010), ((-0.140, 1.327), (-0.170, 1.300), 0.014),
    ((-0.140, 1.415), (-0.185, 1.438), 0.022),
)
# Cracks running out from the hole, as angles round the record and how far they reach.
CRACKS = ((62, 1.35), (18, 1.55), (-32, 1.1), (-108, 1.3), (155, 0.9), (-160, 0.6))


def arm_place(along, round_front, lift=0.075):
    """A place beside the right upper arm: so far down it from the shoulder, so far round towards the front."""
    shoulder = np.array(rig.data.bones["mixamorig:RightArm"].head_local)
    elbow = np.array(rig.data.bones["mixamorig:RightForeArm"].head_local)
    down = (elbow - shoulder) / np.linalg.norm(elbow - shoulder)
    front = np.array((0.0, -1.0, 0.0)) - down * -down[1]
    front /= np.linalg.norm(front)
    outward = np.cross(front, down)
    if outward[0] > 0:
        outward = -outward
    turn = round_front / 0.055
    return shoulder + down * along + (outward * np.cos(turn) + front * np.sin(turn)) * lift


# Splinters over the shoulder and down the arm, as (down the arm, round towards the front) and width.
ARM_SPLINTERS = (
    (((-0.012, 0.050), (0.012, 0.022), (0.004, 0.006), (0.012, -0.032)), 0.021),
    (((0.022, 0.066), (0.052, 0.034), (0.042, 0.020), (0.068, -0.018)), 0.027),
    (((0.052, 0.068), (0.090, 0.040), (0.080, 0.024), (0.128, -0.010)), 0.024),
    (((0.040, 0.010), (0.072, -0.016), (0.078, -0.044)), 0.014),
    (((-0.002, 0.064), (0.018, 0.048), (0.030, 0.026)), 0.014),
    (((0.066, 0.048), (0.090, 0.012), (0.094, -0.014)), 0.014),
    (((0.088, 0.056), (0.132, 0.036), (0.168, 0.016)), 0.015),
    (((-0.030, 0.020), (-0.020, -0.016), (-0.022, -0.042)), 0.012),
    (((0.108, 0.006), (0.130, -0.014), (0.146, -0.022)), 0.008),
)


def tattoo_colour(at):
    where, facing, is_body = at[:, :3], at[:, 3:6], at[:, 6]
    ink = np.zeros(len(at))
    for path, width in ARM_SPLINTERS:
        ink = np.maximum(ink, blade(where, [arm_place(*p) for p in path], width * 1.4) * (where[:, 0] < -0.1))
    front = np.clip((0.45 - facing[:, 1]) / 0.4, 0, 1) * (where[:, 1] < 0.02)
    for (x1, z1), (x2, z2), width in FRONT_SPLINTERS:
        # spread out from the middle of the record, to clear its rim
        path = [
            (RECORD[0] + (x1 + (x2 - x1) * s - RECORD[0]) * 1.2, -0.22, RECORD[1] + (z1 + (z2 - z1) * s - RECORD[1]) * 1.2)
            for s in (0, 0.5, 1)
        ]
        ink = np.maximum(ink, blade(where, path, width * 1.35) * front)

    # measured flat against the chest where the record lies, so that it stays round as the chest turns away
    middle = on_skin((RECORD[0], -0.22, RECORD[1]))
    lean = np.array(surface.find_nearest(Vector(middle))[1])
    across = np.cross((0.0, 0.0, 1.0), lean)
    across /= np.linalg.norm(across)
    if across[0] < 0:
        across = -across
    upward = np.cross(lean, across)
    if upward[2] < 0:
        upward = -upward
    out_x, out_z = (where - middle) @ across, (where - middle) @ upward
    out = np.hypot(out_x, out_z)
    angle = np.arctan2(out_z, out_x)
    disc = np.clip((RADIUS - out) / 0.0015 + 0.5, 0, 1) * front
    colour = np.empty((len(at), 4), np.float32)
    colour[:, :3] = (0.05, 0.038, 0.048)
    # grooves, catching the light in two wedges
    groove = 0.5 + 0.5 * np.sin(out * 2 * np.pi / 0.0062)
    sheen = np.clip(np.cos(2 * (angle - 0.9)), 0, 1) ** 2
    on_disc = disc > 0.5
    rings = (np.abs(out - 0.041) < 0.0011) | (np.abs(out - 0.060) < 0.0011) | (np.abs(out - RADIUS + 0.004) < 0.0009)
    colour[on_disc, :3] += (groove * (0.02 + 0.1 * sheen) + rings * 0.09)[on_disc, None]
    label = out < 0.026
    colour[label & on_disc, :3] = (0.74, 0.6, 0.42)
    colour[(out < 0.0048) & on_disc, :3] = (0.05, 0.04, 0.04)
    ink = np.maximum(ink * (1 - disc), disc)
    colour[:, 3] = np.clip(ink * (0.96 - 0.1 * rough(where, 650)), 0, 1) * is_body
    # the breaks in the record, where the skin shows through
    for degrees, reach in CRACKS:
        turn = np.radians(degrees)
        along = out_x * np.cos(turn) + out_z * np.sin(turn)
        aside = -out_x * np.sin(turn) + out_z * np.cos(turn)
        aside += 0.0012 * np.sin(along * 160 + degrees) + 0.0006 * np.sin(along * 470)
        share = np.clip(along / (RADIUS * reach), 0, 1)
        is_crack = (along > 0.004) & (share < 1) & (np.abs(aside) < 0.0019 * (1 - share * 0.6)) & on_disc
        colour[is_crack] = (0.52, 0.36, 0.27, 0.9)
        # past the rim a crack carries on as a black line
        beyond = (out > RADIUS) & (along > 0) & (share < 1) & (np.abs(aside) < 0.0018 * (1 - share) + 0.0004)
        beyond &= front > 0.5
        colour[beyond] = (0.075, 0.06, 0.07, 0.85)
    return colour


# ---------- the scars

# Each runs between two places just off the skin, with how wide it is.
SCARS = (
    ((-0.030, -0.20, 1.722), (-0.046, -0.20, 1.690), 0.0022),  # over the right brow
    ((-0.050, -0.20, 1.655), (-0.036, -0.20, 1.643), 0.0018),  # cheek
    ((0.150, -0.20, 1.425), (0.118, -0.20, 1.385), 0.0036),  # left shoulder
    ((0.082, -0.22, 1.342), (0.046, -0.22, 1.320), 0.0036),  # under the left collarbone
    ((-0.012, -0.30, 1.190), (-0.050, -0.30, 1.168), 0.0040),  # above the navel
    ((-0.040, -0.30, 1.085), (-0.086, -0.30, 1.062), 0.0044),  # low on the belly
    ((-0.078, 0.20, 1.318), (-0.030, 0.20, 1.268), 0.0045),  # the long one across the right blade
    ((0.112, 0.20, 1.392), (0.086, 0.20, 1.368), 0.0030), ((0.108, 0.20, 1.362), (0.090, 0.20, 1.394), 0.0022),
    ((-0.180, 0.15, 0.352), (-0.160, 0.15, 0.325), 0.0024), ((-0.160, 0.15, 0.352), (-0.182, 0.15, 0.328), 0.0020),
    ((0.162, 0.15, 0.345), (0.182, 0.15, 0.320), 0.0024), ((0.182, 0.15, 0.345), (0.164, 0.15, 0.322), 0.0020),
)
# Old pink stretches and scrapes on the right flank.
FLANK = (
    ((-0.215, -0.12, 1.140), (-0.150, -0.22, 1.092), 0.0050),
    ((-0.212, -0.11, 1.118), (-0.160, -0.21, 1.078), 0.0040),
    ((-0.214, -0.09, 1.101), (-0.175, -0.19, 1.069), 0.0030),
    ((-0.202, -0.14, 1.150), (-0.168, -0.21, 1.128), 0.0028),
)


def forearm_scars():
    """A long slash along the right forearm and a short one below it."""
    elbow = np.array(rig.data.bones["mixamorig:RightForeArm"].head_local)
    wrist = np.array(rig.data.bones["mixamorig:RightHand"].head_local)
    out = np.array((-0.06, -0.03, 0.02))
    return tuple(
        (elbow + (wrist - elbow) * start + out, elbow + (wrist - elbow) * end + out, width)
        for start, end, width in ((0.18, 0.55, 0.0038), (0.50, 0.66, 0.0022))
    )


def scar_colour(at):
    where, is_head = at[:, :3], 1 - at[:, 6]
    colour = np.zeros((len(at), 4), np.float32)
    ragged = where + (np.stack([rough(where + i * 0.37, 260) for i in range(3)], 1) - 0.5) * 0.0028

    def lay(start, end, width, core, halo, strength):
        share, off = along_stroke(ragged, on_skin(start), on_skin(end))
        taper = np.clip(np.sin(share * np.pi), 0, 1) ** 0.5
        half = width / 2 * (0.25 + taper)
        around = np.clip(1 - off / (half * 3.2), 0, 1) * 0.5 * strength
        middle = np.clip((half - off) / 0.0012 + 0.5, 0, 1) * strength
        for amount, tint in ((around, halo), (middle, core)):
            is_more = amount > colour[:, 3]
            colour[is_more, :3] = tint
            colour[is_more, 3] = amount[is_more]

    for start, end, width in (*SCARS, *forearm_scars()):
        lay(start, end, width, (0.40, 0.11, 0.10), (0.68, 0.36, 0.33), 0.9)
    for start, end, width in FLANK:
        lay(start, end, width, (0.62, 0.27, 0.28), (0.70, 0.40, 0.38), 0.6)
    colour[:, 3] *= 1 - 0.25 * rough(where, 900) * (is_head < 0.5)
    return colour


save(paint_layer(tattoo_colour, values), "tattoos", "Broken record")
save(paint_layer(scar_colour, values), "scars", "Street scars")
result = "painted"

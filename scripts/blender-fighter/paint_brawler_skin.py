# Paints what the fighter "Brawler" wears on the skin, after the artwork in reference/brawler: the smoke and
# furnace tattoo down the left arm, the body hair and the old scars. Run in "Gambit fighters.blend". The
# pictures land in the tattoos, scars and bodyHairs folders beside it, laid out like the skin picture, for
# the Gambit panel to find.
import os
import sys

import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("skin_painting", None)
from skin_painting import body, lay_scar, paint_layer, points, rig, save, surface, weight_of  # noqa: E402

normals = np.array([vertex.normal for vertex in body.data.vertices])
random = np.random.default_rng(53)
grain = np.random.default_rng(37).random((64, 64, 64))


def rough(where, per_metre):
    cells = (where * per_metre).astype(int) % 64
    return grain[cells[:, 0], cells[:, 1], cells[:, 2]]


def joint(name):
    return np.array(rig.data.bones["mixamorig:" + name].head_local)


def smooth_step(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


# ---------- the tattoo


def down_the_left_arm():
    """For each body point: how far down the left arm it is from the shoulder, how far round the arm from
    its outer side (towards the front is above nothing), and whether it is on that arm at all."""
    shoulder, elbow, wrist = joint("LeftArm"), joint("LeftForeArm"), joint("LeftHand")
    along = np.zeros(len(points))
    round_it = np.zeros(len(points))
    nearest = np.full(len(points), np.inf)
    travelled = 0.0
    for start, end in ((shoulder, elbow), (elbow, wrist)):
        way = end - start
        length = np.linalg.norm(way)
        way /= length
        outer = np.array((1.0, 0.0, 0.0)) - way * way[0]
        outer /= np.linalg.norm(outer)
        front = np.array((0.0, -1.0, 0.0)) - way * -way[1]
        front -= outer * (front @ outer)
        front /= np.linalg.norm(front)
        share = (points - start) @ way
        off = points - start - np.outer(share, way)
        distance = np.linalg.norm(points - start - np.outer(np.clip(share, 0, length), way), axis=1)
        mine = distance < nearest
        nearest[mine] = distance[mine]
        along[mine] = travelled + share[mine]
        angle = np.arctan2(off @ front, off @ outer)
        round_it[mine] = (angle * np.clip(np.linalg.norm(off, axis=1), 0.03, 0.08))[mine]
        travelled += length
    is_arm = weight_of("LeftArm", "LeftForeArm", "LeftShoulder") + 0.3 * weight_of("Spine2") > 0.55
    upper = np.linalg.norm(elbow - shoulder)
    return along, round_it, is_arm.astype(float), upper


arm_along, arm_round, on_arm, UPPER = down_the_left_arm()
FURNACE_BASE, FURNACE_RADIUS, FURNACE_ROUND = UPPER + 0.108, 0.052, -0.006


def tattoo_colour(at):
    along, across, is_arm = at[:, 0], at[:, 1], at[:, 2] > 0.5
    where = at[:, 3:6]
    colour = np.zeros((len(at), 4), np.float32)

    def ink(amount, tint, strength=0.93):
        amount = np.clip(amount, 0, 1) * strength * is_arm
        is_more = amount > colour[:, 3]
        colour[is_more, :3] = tint
        colour[is_more, 3] = amount[is_more]

    # smoke rising from the furnace up to the shoulder: two winding wisps that thin out
    rising = np.clip((FURNACE_BASE - FURNACE_RADIUS - along) / (FURNACE_BASE - FURNACE_RADIUS), 0, 1)
    soft = (rough(where, 420) - 0.5) * 0.006 + (rough(where, 130) - 0.5) * 0.006
    for offset, swing, width, strength in ((0.0, 0.022, 0.019, 0.93), (0.024, 0.015, 0.008, 0.75),
                                           (-0.030, 0.012, 0.006, 0.6)):
        middle = offset * (1 - rising) + swing * np.sin(along / 0.098 * 2 * np.pi + offset * 90)
        half = width * np.clip(1.15 - rising * 0.85, 0, 1)
        off = np.abs(across - middle + soft)
        stretch = smooth_step(along, -0.015, 0.04) * smooth_step(along, FURNACE_BASE - 0.045,
                                                                 FURNACE_BASE - 0.075)
        core = np.clip((half - off) / 0.004 + 0.5, 0, 1)
        streak = 0.72 + 0.28 * np.sin((across - middle) * 900 + along * 60)
        ink(core * streak * stretch, (0.07, 0.055, 0.055), strength)

    # the furnace: an arched iron door with bars and the fire behind them, its base towards the wrist
    up, side = FURNACE_BASE - along, across - FURNACE_ROUND
    out = np.hypot(side, up)
    arch = np.clip((FURNACE_RADIUS - out) / 0.0015 + 0.5, 0, 1) * (up > 0)
    inside = (arch > 0.5) & (out < FURNACE_RADIUS - 0.012)
    ink(arch, (0.045, 0.035, 0.035), 0.96)
    bars = inside & (((side + 0.003) / 0.0125) % 1 < 0.52) & (up > 0.005)
    glow = np.clip(1 - up / FURNACE_RADIUS, 0, 1)
    colour[bars, :3] = np.stack((0.55 + 0.35 * glow, 0.19 + 0.2 * glow, np.full(len(at), 0.045)), 1)[bars]
    rivet = (np.abs(out - FURNACE_RADIUS + 0.006) < 0.0022) & (up > 0) \
        & (((np.arctan2(up, side) / np.pi * 9) % 1) < 0.3)
    colour[rivet & is_arm, :3] = (0.34, 0.2, 0.14)
    # the hearth under it: two bands, each shorter than the one above
    for below, deep, half in ((0.001, 0.010, 0.056), (0.017, 0.008, 0.044), (0.031, 0.006, 0.026)):
        band = np.clip((half - np.abs(side)) / 0.002, 0, 1) * ((-up > below) & (-up < below + deep))
        ink(band, (0.045, 0.035, 0.035), 0.94)
    colour[:, 3] *= 1 - 0.14 * rough(where, 700)
    return colour


# ---------- the body hair


def hair_places():
    """Where hair grows: for each patch, how thickly each body point is covered and how long the hairs are."""
    x, y, z = points.T
    front = smooth_step(-normals[:, 1], 0.1, 0.55)
    back = smooth_step(normals[:, 1], 0.1, 0.55)
    trunk = weight_of("Hips", "Spine", "Spine1", "Spine2", "LeftShoulder", "RightShoulder", "LeftUpLeg", "RightUpLeg")
    chest = trunk * front * np.exp(-((np.abs(x) - 0.04) / 0.11) ** 4 - ((z - 1.355) / 0.085) ** 4)
    belly = trunk * front * np.exp(-(x / (0.018 + 0.05 * smooth_step(z, 1.12, 1.27))) ** 2) \
        * smooth_step(z, 0.97, 1.02) * smooth_step(z, 1.30, 1.24)
    stomach = 0.22 * trunk * front * np.exp(-(x / 0.11) ** 4) * smooth_step(z, 0.98, 1.05) * smooth_step(z, 1.3, 1.2)
    spine = trunk * back * np.exp(-(x / (0.022 + 0.02 * smooth_step(z, 1.2, 1.05))) ** 2) \
        * smooth_step(z, 0.98, 1.05) * smooth_step(z, 1.42, 1.3)
    forearms = weight_of("LeftForeArm", "RightForeArm")
    shins = weight_of("LeftLeg", "RightLeg") * smooth_step(z, 0.13, 0.2)
    return (
        (chest, 3400, 0.010), (belly, 1100, 0.009), (stomach, 700, 0.006), (spine, 900, 0.008),
        (forearms, 2400, 0.007), (shins, 3600, 0.008),
    )


def strands():
    """Many short curled hairs over the skin, as points along each, with how strongly each point shows."""
    body.data.calc_loop_triangles()
    triangles = np.array([list(t.vertices) for t in body.data.loop_triangles])
    corners = points[triangles]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    along_hairs, shows = [], []
    for thickness, count, length in hair_places():
        share = areas * thickness[triangles].mean(1)
        for index in random.choice(len(triangles), count, p=share / share.sum()):
            a, b = random.random(2)
            if a + b > 1:
                a, b = 1 - a, 1 - b
            root = corners[index, 0] + (corners[index, 1] - corners[index, 0]) * a \
                + (corners[index, 2] - corners[index, 0]) * b
            _, normal, _, _ = surface.find_nearest(Vector(root))
            normal = np.array(normal)
            # hair lies downwards, and on the chest leans in towards the middle
            way = np.array((-np.sign(root[0]) * 0.5 * (root[2] > 1.15), 0.0, -1.0)) + random.normal(0, 0.55, 3)
            way -= normal * (way @ normal)
            way /= np.linalg.norm(way) or 1
            side = np.cross(way, normal)
            curl = random.normal(0, 0.0022)
            strength = 0.32 + random.random() * 0.42
            for step in np.linspace(0, 1, 14):
                along_hairs.append(root + way * length * (0.6 + 0.8 * a) * step + side * curl * np.sin(step * np.pi))
                shows.append(strength * (1 - step ** 2 * 0.65))
    return np.array(along_hairs), np.array(shows)


def body_hair():
    places, shows = strands()
    tree = KDTree(len(places))
    for index, place in enumerate(places):
        tree.insert(place, index)
    tree.balance()

    def colour_at(at):
        colour = np.empty((len(at), 4), np.float32)
        colour[:, :3] = (0.11, 0.052, 0.028)
        found = [tree.find(place) for place in at]
        off = np.array([distance for _, _, distance in found])
        strength = shows[[index for _, index, _ in found]]
        colour[:, 3] = np.clip((0.00095 - off) / 0.0006, 0, 1) * strength
        return colour

    return paint_layer(colour_at, points)


# ---------- the scars

# Each runs between two places just off the skin, with how wide it is.
SCARS = (
    ((0.036, -0.20, 1.652), (0.064, -0.20, 1.622), 0.0028),  # under the left eye
    ((-0.040, -0.20, 1.700), (-0.052, -0.20, 1.668), 0.0020),  # through the right brow
    ((-0.250, -0.20, 1.405), (-0.205, -0.20, 1.445), 0.0046),  # right shoulder
    ((-0.318, -0.20, 1.290), (-0.335, -0.20, 1.205), 0.0042),  # down the right arm, above the elbow
    ((-0.085, -0.30, 1.165), (-0.040, -0.30, 1.225), 0.0050),  # across the right ribs
    ((-0.205, -0.20, 0.405), (-0.155, -0.20, 0.365), 0.0036),  # right shin
)


def scar_colour(at):
    colour = np.zeros((len(at), 4), np.float32)
    ragged = at + (np.stack([rough(at + i * 0.37, 260) for i in range(3)], 1) - 0.5) * 0.0028
    for start, end, width in SCARS:
        lay_scar(colour, ragged, start, end, width, (0.56, 0.24, 0.21), (0.62, 0.33, 0.29), 0.9)
    colour[:, 3] *= 1 - 0.2 * rough(at, 900)
    return colour


arm_values = np.concatenate((np.stack((arm_along, arm_round, on_arm), 1), points), 1)
save(paint_layer(tattoo_colour, arm_values), "tattoos", "Furnace")
save(body_hair(), "bodyHairs", "Hairy")
save(paint_layer(scar_colour, points), "scars", "Brawler scars")
result = "painted"

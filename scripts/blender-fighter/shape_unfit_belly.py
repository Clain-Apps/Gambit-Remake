# Gives the strength 1, fitness 1 body the soft belly and love handles of the artwork in reference/spider,
# and moves whatever is worn with them. Only that one physique's shape changes, and running it again changes
# nothing. Run in "Gambit fighters.blend".
import os
import sys

import bpy
import numpy as np
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates, shaped_points  # noqa: E402

SHAPE = "physique_s1_f1"
# Read off the artwork: height, then how far forward the front reaches, how far back the back, and half
# the width. None leaves that side as it is.
OUTLINE = (
    (0.93, None, None, None),
    (1.00, -0.214, 0.099, 0.164),
    (1.04, -0.238, 0.096, 0.174),
    (1.08, -0.258, 0.093, 0.185),
    (1.12, -0.248, 0.090, 0.182),
    (1.16, -0.218, 0.088, 0.171),
    (1.20, -0.189, 0.089, 0.167),
    (1.25, -0.174, None, None),
    (1.32, None, None, None),
)
# The middle of the trunk, front to back.
AXIS = -0.035

body = bpy.data.collections["Game fighter"].objects["Body"]


def trunk_share():
    """1 on the trunk, falling to nothing along the arms and legs."""
    names = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
    limbs = np.array([
        sum(g.weight for g in vertex.groups if any(part in names[g.group] for part in ("Arm", "Hand", "Head")))
        for vertex in body.data.vertices
    ])
    return np.clip(1 - limbs * 1.6, 0, 1)


def growth(points, share):
    """How much wider, fuller in front and fuller behind the trunk must be at each height to reach the outline."""
    levels = np.arange(0.93, 1.321, 0.01)
    heights = [row[0] for row in OUTLINE]
    factors = np.ones((3, len(levels)))
    for index, level in enumerate(levels):
        ring = points[(np.abs(points[:, 2] - level) < 0.012) & (share > 0.7)]
        now = (ring[:, 1].min() - AXIS, ring[:, 1].max() - AXIS, np.abs(ring[:, 0]).max())
        for side in range(3):
            targets = []
            for row in OUTLINE:
                wanted = row[side + 1]
                if wanted is None:
                    targets.append(1.0)
                    continue
                at = points[(np.abs(points[:, 2] - row[0]) < 0.012) & (share > 0.7)]
                here = (at[:, 1].min() - AXIS, at[:, 1].max() - AXIS, np.abs(at[:, 0]).max())[side]
                reach = wanted - AXIS if side < 2 else wanted
                targets.append(max(reach / here, 1.0))
            factors[side, index] = np.interp(level, heights, targets) if now[side] else 1.0
    # rounded off, so that no crease shows between one height and the next
    for _ in range(4):
        factors[:, 1:-1] = (factors[:, :-2] + 2 * factors[:, 1:-1] + factors[:, 2:]) / 4
    return levels, factors


def folds(points, share):
    """How far the soft flesh stands out or creases in: the roll of each love handle and the line above it,
    and a slack chest with the line under it."""
    x, y, z = points.T
    way = np.stack((x, y - AXIS, np.zeros(len(points))), 1)
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)

    def band(height, spread):
        return np.exp(-((z - height) / spread) ** 2)

    # at the sides and round the back, but not over the spine or the belly
    turn = np.arctan2(np.abs(x), -(y - AXIS))
    handles = np.clip((turn - 1.0) / 0.6, 0, 1) * np.clip((2.95 - turn) / 0.5, 0, 1)
    out = handles * (0.010 * band(1.085, 0.026) - 0.006 * band(1.130, 0.012) + 0.003 * band(1.162, 0.018))
    chest = np.exp(-((np.abs(x) - 0.085) / 0.05) ** 2) * (y < AXIS)
    out += chest * (0.011 * band(1.272, 0.027) - 0.004 * band(1.230, 0.011))
    return way * (out * share)[:, None]


def shape_unfit_belly():
    keys = body.data.shape_keys.key_blocks
    basis = coordinates(keys["Basis"])
    offset = coordinates(keys[SHAPE]) - basis
    points = shaped_points(body) + offset
    share = trunk_share()
    if np.abs(points[(np.abs(points[:, 2] - 1.08) < 0.012) & (share > 0.7), 0]).max() > 0.18:
        return "already shaped"
    levels, (front, back, wide) = growth(points, share)
    height = points[:, 2]
    out = points.copy()
    out[:, 0] *= 1 + (np.interp(height, levels, wide, 1, 1) - 1) * share
    depth = points[:, 1] - AXIS
    factor = np.where(depth < 0, np.interp(height, levels, front, 1, 1), np.interp(height, levels, back, 1, 1))
    out[:, 1] = AXIS + depth * (1 + (factor - 1) * share)
    out += folds(out, share)
    moved = out - points
    keys[SHAPE].data.foreach_set("co", np.asarray(basis + offset + moved, np.float32).ravel())
    body.data.update()
    follow(points, moved)
    return {"furthest_moved_mm": round(float(np.linalg.norm(moved, axis=1).max()) * 1000, 1)}


def follow(points, moved):
    """Takes the clothes and whatever else has this physique out with the skin under them."""
    tree = KDTree(len(points))
    for index, point in enumerate(points):
        tree.insert(point, index)
    tree.balance()
    worn = [*bpy.data.collections["Game fighter"].objects, *bpy.data.collections["Fighter looks"].objects]
    for obj in worn:
        keys = obj.data.shape_keys if obj.type == "MESH" else None
        if obj == body or not keys or SHAPE not in keys.key_blocks:
            continue
        basis = coordinates(keys.key_blocks[0])
        shaped = coordinates(keys.key_blocks[SHAPE])
        for index, place in enumerate(shaped):
            near = tree.find_n(place, 6)
            closeness = np.array([1 / (distance + 0.004) ** 2 for _, _, distance in near])
            shaped[index] += closeness @ moved[[i for _, i, _ in near]] / closeness.sum()
        keys.key_blocks[SHAPE].data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
        obj.data.update()


result = {"shaped": shape_unfit_belly()}

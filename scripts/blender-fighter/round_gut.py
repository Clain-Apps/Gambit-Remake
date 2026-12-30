# Gives the two fat bodies one round gut that hangs over the waistband. The lumps left of their muscles are
# first taken out of the trunk, then the gut is swelled over it. Clothes follow the smoothed trunk but not
# the gut, which lies over them. Run in "Gambit fighters.blend" after soften_unfit_bodies.py; a second run
# changes nothing.
import os
import sys

import bpy
import numpy as np
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates  # noqa: E402
from shape_hips_and_thighs import ramp  # noqa: E402

# How far each fat body's gut stands out from its smoothed trunk, in metres.
GUTS = {"physique_s3_f1": 0.070, "physique_s5_f1": 0.086}
# The height the gut stands out furthest, and how far it runs up and down from there.
FULLEST, UPWARD, DOWNWARD = 1.092, 0.190, 0.098
# Where the gut's own part of each shape is kept, so that clothes built later do not swell with it.
ATTRIBUTE = "gut_"
DONE = "rounded_gut"
# How much of its width and depth each fat waist keeps, so that fitness 1 stands as far from fitness 3 as
# fitness 3 does from fitness 5, or near it.
TRIMS = {"physique_s3_f1": (0.80, 0.73), "physique_s5_f1": (0.84, 0.80)}
# The waist is drawn in toward a line this far behind the middle of the body, so that the belly gives the most.
SPINE_LINE = 0.035
TRIMMED = "trimmed_gut"


def round_gut():
    collection = bpy.data.collections["Game fighter"]
    body = collection.objects["Body"]
    mesh = body.data
    if mesh.get(DONE):
        return "already rounded"
    edges = np.array([edge.vertices for edge in mesh.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    count = np.maximum(np.bincount(both_ways[:, 0], minlength=len(mesh.vertices)), 1)

    def averaged(values):
        total = np.zeros_like(values)
        np.add.at(total, both_ways[:, 0], values[both_ways[:, 1]])
        return total / count.reshape((-1,) + (1,) * (values.ndim - 1))

    names = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
    trunk = np.clip(np.array([
        sum(g.weight for g in v.groups if names[g.group] in {"Hips", "Spine", "Spine1", "Spine2", "LeftUpLeg",
                                                             "RightUpLeg"})
        for v in mesh.vertices
    ]), 0, 1)
    worn = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj.type == "MESH" and obj.data.shape_keys and obj != body
    ]

    for shape, depth in GUTS.items():
        key = mesh.shape_keys.key_blocks[shape]
        points = coordinates(key)
        x, y, z = points.T
        out = np.stack((x, y + 0.012, np.zeros(len(points))), 1)
        radius = np.linalg.norm(out, axis=1)
        out /= np.maximum(radius, 1e-6)[:, None]
        # degrees round from the middle of the front
        turn = np.degrees(np.arctan2(np.abs(out[:, 0]), -out[:, 1]))

        # the trunk evened out, by its distance from the middle, so that it keeps its size
        free = trunk * ramp(z, 0.95, 1.01) * ramp(z, 1.33, 1.25)
        even = radius.copy()
        for _ in range(220):
            even += 0.7 * free * (averaged(even) - even)
        smoothed = points + out * (even - radius)[:, None]

        above = np.clip(1 - ((z - FULLEST) / UPWARD) ** 2, 0, 1) ** 1.6
        below = np.clip(1 - ((FULLEST - z) / DOWNWARD) ** 2, 0, 1) ** 0.65
        swell = np.where(z > FULLEST, above, below) * np.exp(-(turn / 94) ** 4) * trunk
        navel = np.exp(-(x ** 2 + (z - FULLEST + 0.012) ** 2) / 0.014 ** 2) * (y < 0)
        gut = out * ((depth * swell - 0.024 * navel) * trunk)[:, None]
        # its weight drags the underside down over the waistband
        gut[:, 2] -= 0.046 * np.exp(-((z - 1.045) / 0.042) ** 2) * np.exp(-(turn / 80) ** 4) * trunk
        shaped = smoothed + gut
        # the dome's own facets are eased
        eased = ramp(z, 0.97, 1.02) * ramp(z, 1.30, 1.22) * trunk * (1 - navel)
        for _ in range(4):
            shaped += 0.4 * eased[:, None] * (averaged(shaped) - shaped)
        key.data.foreach_set("co", np.asarray(shaped, np.float32).ravel())

        old = mesh.attributes.get(ATTRIBUTE + shape)
        if old:
            mesh.attributes.remove(old)
        kept = mesh.attributes.new(ATTRIBUTE + shape, "FLOAT_VECTOR", "POINT")
        kept.data.foreach_set("vector", np.asarray(shaped - smoothed, np.float32).ravel())

        tree = KDTree(len(points))
        for index, point in enumerate(points):
            tree.insert(point, index)
        tree.balance()
        moved = smoothed - points
        for obj in worn:
            block = obj.data.shape_keys.key_blocks.get(shape)
            if not block:
                continue
            clothed = coordinates(block)
            for index, place in enumerate(clothed):
                near = tree.find_n(place, 8)
                closeness = np.array([1 / (distance + 0.008) ** 2 for _, _, distance in near])
                clothed[index] += closeness @ moved[[i for _, i, _ in near]] / closeness.sum()
            block.data.foreach_set("co", np.asarray(clothed, np.float32).ravel())
            obj.data.update()
    mesh[DONE] = True
    mesh.update()
    return "rounded"


def trim_waists():
    body = bpy.data.collections["Game fighter"].objects["Body"]
    if body.data.get(TRIMMED):
        return "already trimmed"
    everything = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj.type == "MESH" and obj.data.shape_keys
    ]
    for shape, (width, depth) in TRIMS.items():
        for obj in everything:
            block = obj.data.shape_keys.key_blocks.get(shape)
            if not block:
                continue
            points = coordinates(block)
            x, y, z = points.T
            # in full round the waist, easing away up to the chest and down to the thighs, and never the arms
            share = ramp(z, 0.86, 1.02) * ramp(z, 1.30, 1.16) * ramp(np.abs(x), 0.30, 0.24)
            keeps = np.stack((1 - share * (1 - width), 1 - share * (1 - depth), np.ones(len(points))), 1)
            middle = np.array((0.0, SPINE_LINE, 0.0))
            block.data.foreach_set("co", np.asarray(middle + (points - middle) * keeps, np.float32).ravel())
            obj.data.update()
            kept = obj == body and body.data.attributes.get(ATTRIBUTE + shape)
            if kept:
                swollen = np.zeros(len(points) * 3, np.float32)
                kept.data.foreach_get("vector", swollen)
                kept.data.foreach_set("vector", (swollen.reshape(-1, 3) * keeps).astype(np.float32).ravel())
    body.data[TRIMMED] = True
    return "trimmed"


result = {"guts": round_gut(), "waists": trim_waists()}

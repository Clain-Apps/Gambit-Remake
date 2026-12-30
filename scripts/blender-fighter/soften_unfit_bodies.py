# Makes the three unfit bodies visibly fat and undefined without making them much bigger: a soft belly that
# hangs a little, love handles folding over the waist and a slack chest, with no muscle showing under them.
# The strength 1 one is the strength 3 one taken down by as much as the two differ at middling fitness, so
# that only strength changes size. Run in "Gambit fighters.blend" after shape_buttocks.py; a second run
# changes nothing.
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates  # noqa: E402
from shape_hips_and_thighs import ramp  # noqa: E402

# Each unfit body and how much fat it carries, beside the middle one.
FAT = {"physique_s1_f1": 0.95, "physique_s3_f1": 1.0, "physique_s5_f1": 1.05}
# How much of the difference in size between strength 1 and 3 is taken off.
SMALLER = 0.8
DONE = "softened_unfit"


def soften_unfit_bodies():
    body = bpy.data.collections["Game fighter"].objects["Body"]
    worn = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj.type == "MESH" and obj.data.shape_keys and obj != body
    ]
    edges = np.array([edge.vertices for edge in body.data.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=len(body.data.vertices)), 1)[:, None]

    def average_around(values):
        total = np.zeros_like(values)
        np.add.at(total, both_ways[:, 0], values[both_ways[:, 1]])
        return total / neighbours

    def share_of(parts):
        names = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
        return np.clip(np.array([
            sum(g.weight for g in vertex.groups if names[g.group] in parts) for vertex in body.data.vertices
        ]), 0, 1)

    sides = ("Left", "Right")
    trunk = share_of({"Hips", "Spine", "Spine1", "Spine2", *(side + "UpLeg" for side in sides)})
    upper = share_of({"Spine", "Spine1", "Spine2", *(side + part for side in sides for part in ("Shoulder", "Arm"))})

    def shrink_weakest(obj):
        keys = obj.data.shape_keys.key_blocks
        # The middle body, strength 3 and fitness 3, is the base shape and has no key of its own name.
        needed = ("physique_s1_f1", "physique_s3_f1", "physique_s1_f3", keys[0].name)
        if not all(name in keys for name in needed):
            return
        _, middle, weak_fit, middle_fit = (coordinates(keys[name]) for name in needed)
        smaller = weak_fit - middle_fit
        if obj == body:
            # The fit body's grooves between its muscles must not come along with its smaller size.
            for _ in range(120):
                smaller = smaller + 0.6 * trunk[:, None] * (average_around(smaller) - smaller)
        keys["physique_s1_f1"].data.foreach_set("co", np.asarray(middle + smaller * SMALLER, np.float32).ravel())
        obj.data.update()

    # Smoothing that goes back and forth takes the outlines of muscles out without wasting the limb away.
    def rounded(points, share, rounds):
        for _ in range(rounds):
            for step in (0.6, -0.62):
                points = points + step * share[:, None] * (average_around(points) - points)
        return points

    def smoothed_front(points):
        """Irons every ridge off the belly, leaving the navel."""
        x, y, z = points.T
        front = trunk * ramp(y, -0.04, -0.09) * ramp(z, 0.99, 1.04) * ramp(z, 1.25, 1.20)
        front *= ramp(np.hypot(x, z - 1.11), 0.016, 0.034)
        for _ in range(80):
            points = points + 0.6 * front[:, None] * (average_around(points) - points)
        return points

    def fattened(points, amount):
        x, y, z = points.T
        way = np.stack((x, y + 0.02, np.zeros(len(points))), 1)
        way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)
        # how far round from the middle of the front, in degrees
        turn = np.degrees(np.arctan2(np.abs(way[:, 0]), -way[:, 1]))

        def swell(height, above, below):
            return np.exp(-((z - height) / np.where(z > height, above, below)) ** 2)

        belly = np.exp(-(turn / 75) ** 4) * swell(1.075, 0.105, 0.042)
        handles = np.exp(-((turn - 105) / 48) ** 2) * swell(1.082, 0.060, 0.022)
        flank_roll = np.exp(-((turn - 100) / 35) ** 2) * swell(1.185, 0.030, 0.018)
        pecs = np.exp(-((np.abs(x) - 0.088) / 0.055) ** 2) * ramp(y, -0.03, -0.08)
        chest = pecs * np.exp(-((z - 1.288) / 0.038) ** 2)
        crease = pecs * np.exp(-((z - 1.238) / 0.012) ** 2)
        waist = np.exp(-((turn - 90) / 70) ** 2) * np.exp(-((z - 1.028) / 0.016) ** 2)
        out = 0.028 * belly + 0.024 * handles + 0.007 * flank_roll + 0.015 * chest - 0.004 * crease - 0.004 * waist
        fat = way * (out * trunk * amount)[:, None]
        fat[:, 2] = -(0.024 * belly * ramp(z, 1.20, 1.10) + 0.012 * handles + 0.020 * chest) * trunk * amount
        return points + fat

    def follow(shape, points, moved, skin):
        """Takes the clothes and whatever else is worn out with the skin under them, and keeps them outside it."""
        tree = KDTree(len(points))
        for index, point in enumerate(points):
            tree.insert(point, index)
        tree.balance()
        for obj in worn:
            keys = obj.data.shape_keys.key_blocks
            if shape not in keys:
                continue
            shaped = coordinates(keys[shape])
            push = np.zeros_like(shaped)
            for index, place in enumerate(shaped):
                near = tree.find_n(place, 8)
                closeness = np.array([1 / (distance + 0.008) ** 2 for _, _, distance in near])
                shaped[index] += closeness @ moved[[i for _, i, _ in near]] / closeness.sum()
                if 0.9 < shaped[index][2] < 1.12 and obj.name.startswith("Legs."):
                    spot, normal, _, distance = skin.find_nearest(Vector(shaped[index]))
                    gap = (Vector(shaped[index]) - spot).dot(normal)
                    if gap < 0.004 and distance < 0.04:
                        push[index] = np.array(normal) * (0.004 - gap)
            # evened out over the neighbours, or the cloth would turn jagged
            around = np.array([edge.vertices for edge in obj.data.edges])
            around = np.concatenate((around, around[:, ::-1]))
            count = np.maximum(np.bincount(around[:, 0], minlength=len(shaped)), 1)[:, None]
            for _ in range(8):
                total = np.zeros_like(push)
                np.add.at(total, around[:, 0], push[around[:, 1]])
                spread = total / count
                push = np.where(np.linalg.norm(push, axis=1)[:, None] > np.linalg.norm(spread, axis=1)[:, None],
                                push, spread)
            shaped += push
            keys[shape].data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
            obj.data.update()

    if body.data.get(DONE):
        return "already softened"
    for obj in (body, *worn):
        shrink_weakest(obj)
    polygons = [list(p.vertices) for p in body.data.polygons]
    for shape, amount in FAT.items():
        key = body.data.shape_keys.key_blocks[shape]
        points = coordinates(key)
        soft = fattened(smoothed_front(rounded(points, upper, 300)), amount)
        x, _, z = points.T
        nipples = trunk * np.exp(-((np.abs(x) - 0.094) ** 2 + (z - 1.296) ** 2) / 0.02 ** 2)
        for _ in range(25):
            soft = soft + 0.6 * nipples[:, None] * (average_around(soft) - soft)
        key.data.foreach_set("co", np.asarray(soft, np.float32).ravel())
        follow(shape, points, soft - points, BVHTree.FromPolygons([Vector(p) for p in soft], polygons))
    body.data[DONE] = True
    body.data.update()
    return "softened"


result = {"bodies": soften_unfit_bodies()}

# Makes the three unfit bodies soft and undefined without making them bigger. The strength 1 one is the
# strength 3 one taken down by as much as the two differ at middling fitness, so that only strength changes
# size. Run in "Gambit fighters.blend"; running it again changes nothing.
import os
import sys

import bpy
import numpy as np
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates  # noqa: E402

UNFIT = ("physique_s1_f1", "physique_s3_f1", "physique_s5_f1")
# How much of the difference in size between strength 1 and 3 is taken off.
SMALLER = 0.8
SOFTENED = "softened_unfit"


def soften_unfit_bodies():
    body = bpy.data.collections["Game fighter"].objects["Body"]
    worn = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj.type == "MESH" and obj.data.shape_keys and obj != body
    ]

    def shrink_weakest(obj):
        keys = obj.data.shape_keys.key_blocks
        # The middle body, strength 3 and fitness 3, is the base shape and has no key of its own name.
        needed = ("physique_s1_f1", "physique_s3_f1", "physique_s1_f3", keys[0].name)
        if not all(name in keys for name in needed):
            return
        weakest, middle, weak_fit, middle_fit = (coordinates(keys[name]) for name in needed)
        shaped = middle + (weak_fit - middle_fit) * SMALLER
        keys["physique_s1_f1"].data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
        obj.data.update()

    def share_of(parts):
        names = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
        return np.clip(np.array([
            sum(g.weight for g in vertex.groups if names[g.group] in parts) for vertex in body.data.vertices
        ]), 0, 1)

    # Smoothing that goes back and forth takes the outlines of muscles out without wasting the limb away.
    def rounded(points, share):
        edges = np.array([edge.vertices for edge in body.data.edges])
        ends = np.concatenate((edges, edges[:, ::-1]))
        count = np.maximum(np.bincount(ends[:, 0], minlength=len(points)), 1)[:, None]
        for _ in range(300):
            for step in (0.6, -0.62):
                total = np.zeros_like(points)
                np.add.at(total, ends[:, 0], points[ends[:, 1]])
                points = points + step * share[:, None] * (total / count - points)
        return points

    def soften(points):
        sides = ("Left", "Right")
        share = share_of({"Spine", "Spine1", "Spine2", *(side + part for side in sides for part in ("Shoulder", "Arm"))})
        soft = rounded(points, share)
        # A slack chest and belly hang a little lower than trained ones, and soft flesh gathers above the hips.
        x, y, z = soft.T
        front = np.clip((-0.035 - y) / 0.05, 0, 1)
        chest = front * np.exp(-((np.abs(x) - 0.085) / 0.06) ** 2 - ((z - 1.295) / 0.04) ** 2)
        belly = front * np.exp(-(x / 0.11) ** 2 - ((z - 1.07) / 0.05) ** 2)
        soft[:, 2] -= (0.014 * chest + 0.012 * belly) * share
        handles = np.clip((np.abs(x) - 0.08) / 0.05, 0, 1) * np.exp(-((z - 1.085) / 0.045) ** 2)
        soft[:, 0] += 0.007 * np.sign(x) * handles * share
        return soft

    def follow(shape, points, moved):
        """Takes the clothes and whatever else is worn out or in with the skin under them."""
        tree = KDTree(len(points))
        for index, point in enumerate(points):
            tree.insert(point, index)
        tree.balance()
        for obj in worn:
            keys = obj.data.shape_keys.key_blocks
            if shape not in keys:
                continue
            shaped = coordinates(keys[shape])
            for index, place in enumerate(shaped):
                near = tree.find_n(place, 6)
                closeness = np.array([1 / (distance + 0.004) ** 2 for _, _, distance in near])
                shaped[index] += closeness @ moved[[i for _, i, _ in near]] / closeness.sum()
            keys[shape].data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
            obj.data.update()

    if body.get(SOFTENED):
        return "already softened"
    for obj in (body, *worn):
        shrink_weakest(obj)
    for shape in UNFIT:
        key = body.data.shape_keys.key_blocks[shape]
        points = coordinates(key)
        soft = soften(points)
        key.data.foreach_set("co", np.asarray(soft, np.float32).ravel())
        follow(shape, points, soft - points)
    body[SOFTENED] = True
    body.data.update()
    return "softened"


result = {"bodies": soften_unfit_bodies()}

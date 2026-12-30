# Takes the square ledge out of the back of every pair of shorts and trousers, above each buttock, by laying
# that patch afresh between the cloth round it. Run in "Gambit fighters.blend" after shape_buttocks.py; a
# second run changes nothing.
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates  # noqa: E402
from shape_hips_and_thighs import ramp  # noqa: E402

DONE = "seat fitted"
# The least room left between the cloth and the skin, in metres.
CLEARANCE = 0.006


def fit_seat():
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    hip = rig.data.bones["mixamorig:LeftUpLeg"].head_local.z
    skin_keys = body.data.shape_keys.key_blocks
    skins = {}
    for key in skin_keys:
        if key.name == "Basis" or key.name.startswith("physique_"):
            places = [Vector(p) for p in coordinates(key)]
            skins[key.name] = BVHTree.FromPolygons(places, [list(p.vertices) for p in body.data.polygons])

    def laid_afresh(points, edges, skin):
        x, y, z = points.T
        share = ramp(y, -0.03, 0.02) * ramp(z, hip - 0.065, hip - 0.025) * ramp(z, hip + 0.075, hip + 0.035)
        share *= ramp(np.abs(x), 0.045, 0.07)
        both_ways = np.concatenate((edges, edges[:, ::-1]))
        count = np.maximum(np.bincount(both_ways[:, 0], minlength=len(points)), 1)[:, None]
        out = points.copy()
        for _ in range(250):
            total = np.zeros_like(out)
            np.add.at(total, both_ways[:, 0], out[both_ways[:, 1]])
            out += share[:, None] * (total / count - out)
        for index in np.flatnonzero(share > 0):
            near, normal, _, _ = skin.find_nearest(Vector(out[index]))
            gap = (Vector(out[index]) - near).dot(normal)
            if gap < CLEARANCE and (Vector(out[index]) - near).length < 0.05:
                out[index] += np.array(normal) * (CLEARANCE - gap)
        return out

    worn = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj.type == "MESH" and obj.data.shape_keys and (obj.name.startswith("Legs.") or "shorts" in obj.name.lower())
    ]
    fitted = []
    for obj in worn:
        if obj.data.get(DONE):
            continue
        keys = obj.data.shape_keys.key_blocks
        edges = np.array([edge.vertices for edge in obj.data.edges])
        basis = coordinates(keys["Basis"])
        for key in keys:
            if key.name in skins:
                shaped = laid_afresh(coordinates(key), edges, skins[key.name])
                key.data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
        # faces and other extra shapes are measured from the base, so they come with it
        moved = coordinates(keys["Basis"]) - basis
        for key in keys:
            if key.name != "Basis" and key.name not in skins:
                key.data.foreach_set("co", np.asarray(coordinates(key) + moved, np.float32).ravel())
        obj.data.vertices.foreach_set("co", np.asarray(basis + moved, np.float32).ravel())
        obj.data[DONE] = True
        obj.data.update()
        fitted.append(obj.name)
    return fitted


result = {"fitted": fit_seat()}

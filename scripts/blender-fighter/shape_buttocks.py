# Rounds out every physique's buttocks: high, round and tucked under on a fit fighter, lower and slacker on
# an unfit one, and fuller the stronger they are. Moves whatever is worn with them. Run in "Gambit
# fighters.blend" after shape_hips_and_thighs.py; a second run changes nothing.
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import add, coordinates, follow, shaped_points  # noqa: E402
from shape_hips_and_thighs import bridge_seat, ramp, relax  # noqa: E402

DONE = "buttocks rounded"
# For each (strength, fitness), in millimetres: how much further back the fullest part comes, how high that
# part is from the hip joint, how far the curve reaches above and below it, and how far the flesh drops.
BUTTOCKS = {
    (1, 1): (12, -65, 110, 45, 14),
    (1, 3): (11, -30, 85, 55, 0),
    (1, 5): (17, -20, 72, 50, -4),
    (3, 1): (14, -70, 120, 45, 16),
    (3, 3): (14, -30, 90, 60, 0),
    (3, 5): (18, -20, 80, 52, -5),
    (5, 1): (17, -70, 130, 48, 18),
    (5, 3): (20, -30, 100, 65, 0),
    (5, 5): (25, -20, 88, 58, -5),
}


def rounded(points, edges, trunk, hip, buttocks):
    gain, apex, above, below, drop = (value / 1000 for value in buttocks)
    x, y, z = points.T
    height = z - hip - apex
    rise = np.exp(-(height / np.where(height > 0, above, below)) ** 2)
    # one cheek each side, which leaves the cleft between them
    cheek = np.exp(-((np.abs(x) - 0.072) / 0.052) ** 2)
    share = rise * cheek * ramp(y, -0.005, 0.07) * trunk
    out = points.copy()
    out[:, 1] += gain * share
    out[:, 2] -= drop * share
    return relax(out, edges, np.clip(share * 1.5, 0, 1) * ramp(np.abs(x), 0.0, 0.03), 8)


def shape_buttocks():
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    if body.data.get(DONE):
        return "already shaped"
    groups = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
    arms = np.array([
        sum(g.weight for g in vertex.groups if any(part in groups[g.group] for part in ("Arm", "Hand", "Head")))
        for vertex in body.data.vertices
    ])
    trunk = np.clip(1 - arms * 1.6, 0, 1)
    edges = np.array([edge.vertices for edge in body.data.edges])
    hip = rig.data.bones["mixamorig:LeftUpLeg"].head_local.z
    worn = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj != body and obj.type == "MESH" and obj.data.shape_keys
    ]
    keys = body.data.shape_keys.key_blocks
    basis = coordinates(keys["Basis"])
    middle = shaped_points(body)
    # Every physique is read before any is changed, because they are all measured from the middle one.
    builds = {
        (s, f): middle + (coordinates(keys[f"physique_s{s}_f{f}"]) - basis if (s, f) != (3, 3) else 0)
        for s, f in BUTTOCKS
    }
    for (strength, fitness), points in builds.items():
        moved = rounded(points, edges, trunk, hip, BUTTOCKS[strength, fitness]) - points
        for obj in [body, *worn]:
            if (strength, fitness) == (3, 3):
                # The middle fighter is the base, which faces and other shapes are measured from.
                names = [key.name for key in obj.data.shape_keys.key_blocks if not key.name.startswith("physique_")]
            else:
                names = [f"physique_s{strength}_f{fitness}"]
            if obj == body:
                add(body, names, moved)
            else:
                follow([obj], names, points, moved)
    for obj in worn:
        if obj.name == "Shorts" or obj.name.startswith("Legs."):
            bridge_seat(obj, hip)
    body.data[DONE] = True
    return "shaped"


result = {"shaped": shape_buttocks()}
print(result)

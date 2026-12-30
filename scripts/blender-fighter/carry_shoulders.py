# Ties the top of each shoulder to its collarbone. Without it the collarbone swings the arm forward or up
# while the skin stays on the chest, and a punching arm seems to grow out of the ribs with no shoulder on it.
# Run in "Gambit fighters.blend"; a second run changes nothing.
import bpy
import numpy as np

DONE = "shoulders carried"
# How much of the chest's and neck's hold on the skin goes to the collarbone at the point of the shoulder.
CARRIED = 0.85
SMOOTHING_ROUNDS = 12


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def carry_shoulders():
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    if body.data.get(DONE):
        return "already carried"
    groups = list(body.vertex_groups)
    column = {group.name.removeprefix("mixamorig:"): index for index, group in enumerate(groups)}
    # only bones move the skin; the "under ..." groups that hide it are left out
    bones = [index for index, group in enumerate(groups) if group.name.startswith("mixamorig:")]
    weights = np.zeros((len(body.data.vertices), len(groups)))
    for vertex in body.data.vertices:
        for held in vertex.groups:
            weights[vertex.index, held.group] = held.weight
    was = weights.copy()
    x, y, z = np.array([point.co for point in body.data.shape_keys.key_blocks["Basis"].data]).T
    edges = np.array([edge.vertices for edge in body.data.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=len(x)), 1)[:, None]
    total = weights[:, bones].sum(1)
    area = np.zeros(len(x))
    for side, name in ((1, "Left"), (-1, "Right")):
        joint = rig.data.bones[f"mixamorig:{name}Arm"].head_local
        # from nothing at the breastbone to the point of the shoulder, and fading out down into the armpit
        outwards = ramp(x * side, 0.03, abs(joint.x) - 0.04)
        height = ramp(z, joint.z - 0.15, joint.z - 0.02)
        nearby = ramp(x * side, abs(joint.x) + 0.13, abs(joint.x) + 0.05)
        share = CARRIED * outwards * height * nearby
        for trunk in ("Neck", "Spine2", "Spine1"):
            taken = weights[:, column[trunk]] * share
            weights[:, column[trunk]] -= taken
            weights[:, column[name + "Shoulder"]] += taken
        area = np.maximum(area, outwards * height * nearby)
    soften = np.clip(area * 2, 0, 1)[:, None]
    for _ in range(SMOOTHING_ROUNDS):
        around = np.zeros_like(weights)
        np.add.at(around, both_ways[:, 0], weights[both_ways[:, 1]])
        weights[:, bones] += 0.5 * soften * (around / neighbours - weights)[:, bones]
    # each point keeps as much weight as it had
    weights[:, bones] *= (total / np.maximum(weights[:, bones].sum(1), 1e-9))[:, None]
    changed = np.flatnonzero(np.abs(weights - was)[:, bones].max(1) > 0.001)
    for index in changed:
        for group in bones:
            if weights[index, group] > 0.001:
                groups[group].add([int(index)], float(weights[index, group]), "REPLACE")
            elif was[index, group] > 0:
                groups[group].remove([int(index)])
    body.data.update()
    body.data[DONE] = True
    return {"points_changed": len(changed)}


result = {"carried": carry_shoulders()}
print(result)

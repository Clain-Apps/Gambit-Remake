# Stops the side of the chest being dragged out with a reaching arm. The skin below each armpit is given back
# to the torso and the weights round the shoulder are smoothed. Run inside Blender with the art file open; a
# body that has been done already is left alone.
import bpy
import numpy as np

# How far down the upper arm, from the shoulder joint, the skin under it starts and finishes following the arm.
FOLLOWS_FROM, FOLLOWS_FULLY = 0.02, 0.12
# How much of that skin goes back to the torso: all of it leaves a stretched strip under a raised arm.
HANDED_BACK = 0.85
SMOOTHING_ROUNDS = 40


def step(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def soften_shoulders():
    body, rig = bpy.data.objects["Body"], bpy.data.objects["FighterRig"]
    if body.data.get("has_soft_shoulders"):
        return
    groups = [g for g in body.vertex_groups if g.name.startswith("mixamorig:")]
    column = {g.index: i for i, g in enumerate(groups)}
    weights = np.zeros((len(body.data.vertices), len(groups)))
    for vertex in body.data.vertices:
        for weight in vertex.groups:
            if weight.group in column:
                weights[vertex.index, column[weight.group]] = weight.weight
    was = weights.copy()
    at = np.array([v.co for v in body.data.vertices])
    named = {g.name.removeprefix("mixamorig:"): i for i, g in enumerate(groups)}

    near_shoulder = np.zeros(len(at))
    for side in ("Left", "Right"):
        joint = np.array(rig.data.bones["mixamorig:" + side + "Arm"].head_local)
        along = np.array(rig.data.bones["mixamorig:" + side + "Arm"].tail_local) - joint
        along /= np.linalg.norm(along)
        offset = at - joint
        distance = offset @ along
        # under the arm: below the line of the bone, and close enough to the joint to be flank or armpit
        under = step(-0.015, 0.03, -(offset - np.outer(distance, along))[:, 2]) * step(0.30, 0.18, np.linalg.norm(offset, axis=1))
        taken = weights[:, named[side + "Arm"]] * under * (1 - step(FOLLOWS_FROM, FOLLOWS_FULLY, distance)) * HANDED_BACK
        weights[:, named[side + "Arm"]] -= taken
        weights[:, named["Spine2"]] += taken * 0.75
        weights[:, named["Spine1"]] += taken * 0.25
        near_shoulder = np.maximum(near_shoulder, step(0.22, 0.12, np.linalg.norm(offset, axis=1)))

    first, second = np.array([e.vertices for e in body.data.edges]).T
    neighbours = np.zeros(len(at))
    np.add.at(neighbours, first, 1)
    np.add.at(neighbours, second, 1)
    for _ in range(SMOOTHING_ROUNDS):
        average = np.zeros_like(weights)
        np.add.at(average, first, weights[second])
        np.add.at(average, second, weights[first])
        average /= np.maximum(neighbours, 1)[:, None]
        weights += (average - weights) * (near_shoulder * 0.6)[:, None]

    # The game reads four bones for a vertex at most.
    changed = np.where(np.abs(weights - was).max(1) > 0.002)[0]
    for index in changed:
        strongest = np.argsort(weights[index])[::-1][:4]
        total = weights[index, strongest].sum()
        for i, group in enumerate(groups):
            if i in strongest and weights[index, i] > 0.001:
                group.add([int(index)], float(weights[index, i] / total), "REPLACE")
            elif was[index, i] > 0:
                group.remove([int(index)])
    body.data["has_soft_shoulders"] = True


soften_shoulders()

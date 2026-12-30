# Gives every physique a man's waist, hips and buttocks, and thighs that taper into the knee. Fits each to the
# girths below, smooths away the ledge above the knee and the slot between the buttocks, moves whatever is
# worn with them, stretches shorts across the seat and keeps the seat from splitting as the legs part. Run in "Gambit fighters.blend"; a second run changes nothing.
import os
import sys

import bpy
import numpy as np
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates, shaped_points  # noqa: E402

DONE = "hips and thighs shaped"
# Tape-measure girths in centimetres for each (strength, fitness): waist (None leaves it), hips, the middle
# of the thigh, just above the knee, the knee and the calf.
GIRTHS = {
    (1, 1): (None, 99, 55, 41, 36, 37),
    (1, 3): (73, 91, 51, 38, 35, 37),
    (1, 5): (71, 88, 51, 38, 35, 38),
    (3, 1): (None, 102, 61, 44, 40, 42),
    (3, 3): (None, 96, 57, 42, 38, 41),
    (3, 5): (73, 93, 56, 42, 37, 41),
    (5, 1): (None, 107, 65, 47, 42, 45),
    (5, 3): (None, 102, 64, 46, 42, 46),
    (5, 5): (None, 102, 64, 46, 42, 46),
}


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def tape(points):
    """How far a tape measure goes round a cross-section."""
    ordered = sorted(map(tuple, points))

    def half(run):
        hull = []
        for point in run:
            while len(hull) > 1:
                (ax, ay), (bx, by) = hull[-2], hull[-1]
                if (bx - ax) * (point[1] - ay) - (by - ay) * (point[0] - ax) > 0:
                    break
                hull.pop()
            hull.append(point)
        return hull[:-1]

    hull = np.array(half(ordered) + half(ordered[::-1]))
    return float(np.linalg.norm(hull - np.roll(hull, 1, 0), axis=1).sum()) * 100


def cross_section(points, edges, height, keep):
    ends = points[edges]
    crossing = ((ends[:, 0, 2] - height) * (ends[:, 1, 2] - height) < 0) & keep[edges[:, 0]]
    first, last = ends[crossing, 0], ends[crossing, 1]
    share = (height - first[:, 2]) / (last[:, 2] - first[:, 2])
    return (first + (last - first) * share[:, None])[:, :2]


def smoothed(values, rounds):
    for _ in range(rounds):
        values[1:-1] = (values[:-2] + 2 * values[1:-1] + values[2:]) / 4
    return values


def fit_legs(points, edges, trunk, joints, girths):
    """Draws each thigh and calf in or out about its own middle until the tape reads as it should."""
    hip, knee, ankle = joints
    _, _, middle, above_knee, at_knee, calf = girths
    heights = (ankle + 0.10, knee - 0.14, knee, knee + 0.06, knee + 0.22, knee + 0.33)
    out = points.copy()
    for side in (1, -1):
        own = trunk & (points[:, 0] * side > 0.003)
        levels = np.arange(knee - 0.25, hip - 0.005, 0.01)
        factors, centres = np.ones(len(levels)), np.zeros((len(levels), 2))
        for index, level in enumerate(levels):
            ring = cross_section(points, edges, level, own)
            now = tape(ring)
            wanted = np.interp(level, heights, (now, calf, at_knee, above_knee, middle, middle * 1.12))
            factors[index] = wanted / now
            centres[index] = (ring.min(0) + ring.max(0)) / 2
        factors = smoothed(factors, 1)
        centres = np.stack([smoothed(centres[:, axis].copy(), 6) for axis in (0, 1)], 1)
        # nothing at the shin, and handing over to the hips above the crotch
        share = own * ramp(points[:, 2], knee - 0.24, knee - 0.12) * ramp(points[:, 2], hip - 0.01, hip - 0.19)
        factor = 1 + (np.interp(points[:, 2], levels, factors) - 1) * share
        for axis in (0, 1):
            centre = np.interp(points[:, 2], levels, centres[:, axis])
            out[:, axis] = np.where(share > 0, centre + (out[:, axis] - centre) * factor, out[:, axis])
    return out


def fit_hips(points, edges, trunk, joints, girths):
    """The hips and the waist. Spare flesh comes off the buttocks and sides rather than the front."""
    hip = joints[0]
    waist, hips = girths[:2]
    z = points[:, 2]
    seat = max((tape(cross_section(points, edges, level, trunk)), level) for level in np.arange(hip - 0.07, hip + 0.04, 0.01))
    hip_factor = hips / seat[0]
    waist_at = hip + 0.165
    waist_factor = max(waist / tape(cross_section(points, edges, waist_at, trunk)), 1.0) if waist else 1.0
    factor = np.interp(
        z, (hip - 0.19, hip - 0.05, hip + 0.01, hip + 0.09, waist_at, hip + 0.30),
        (1.0, hip_factor, hip_factor, (hip_factor + waist_factor) / 2, waist_factor, 1.0),
    )
    factor = 1 + (factor - 1) * trunk
    out = points.copy()
    out[:, 0] *= factor
    axis = -0.02
    depth = points[:, 1] - axis
    behind = ramp(depth, -0.02, 0.03)
    widening = factor > 1
    front_and_back = np.where(widening, factor, factor ** (0.3 + 1.4 * behind))
    out[:, 1] = axis + depth * front_and_back
    return out


def relax(points, edges, share, rounds):
    """Irons out creases without shrinking the limb, by smoothing and then swelling back a little."""
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=len(points)), 1)[:, None]
    out = points.copy()
    for _ in range(rounds):
        for step in (0.6, -0.62):
            total = np.zeros_like(out)
            np.add.at(total, both_ways[:, 0], out[both_ways[:, 1]])
            out += share[:, None] * step * (total / neighbours - out)
    return out


def shape(points, edges, trunk, joints, girths):
    hip, knee, _ = joints
    x, y, z = points.T
    creases = trunk * ramp(z, knee - 0.10, knee - 0.02) * ramp(z, knee + 0.24, knee + 0.14)
    out = relax(points, edges, creases, 30)
    slot = trunk * ramp(np.abs(x), 0.05, 0.015) * ramp(y, 0.0, 0.05) * ramp(z, hip - 0.12, hip - 0.07) \
        * ramp(z, hip + 0.13, hip + 0.06)
    out = relax(out, edges, slot, 40)
    # twice, because the first fit moves the places the second one measures
    for _ in range(2):
        out = fit_hips(out, edges, trunk, joints, girths)
        out = fit_legs(out, edges, trunk, joints, girths)
    fold = trunk * ramp(out[:, 2], hip - 0.19, hip - 0.13) * ramp(out[:, 2], hip - 0.01, hip - 0.06)
    out = relax(out, edges, fold, 25)
    return out


def follow(worn, shape_names, points, moved):
    """Takes clothes and whatever else out or in with the skin under them."""
    tree = KDTree(len(points))
    for index, point in enumerate(points):
        tree.insert(point, index)
    tree.balance()
    for obj in worn:
        keys = obj.data.shape_keys.key_blocks
        places = coordinates(keys[shape_names[0]]) if shape_names[0] in keys else None
        if places is None:
            continue
        shift = np.zeros_like(places)
        for index, place in enumerate(places):
            near = tree.find_n(place, 6)
            closeness = np.array([1 / (distance + 0.004) ** 2 for _, _, distance in near])
            shift[index] = closeness @ moved[[i for _, i, _ in near]] / closeness.sum()
        add(obj, shape_names, shift)


def add(obj, shape_names, shift):
    keys = obj.data.shape_keys.key_blocks
    for name in shape_names:
        if name in keys:
            keys[name].data.foreach_set("co", np.asarray(coordinates(keys[name]) + shift, np.float32).ravel())
    if "Basis" in shape_names:
        obj.data.vertices.foreach_set("co", np.asarray(coordinates(keys["Basis"]), np.float32).ravel())
    obj.data.update()


def bridge_seat(obj, hip):
    """Stretches cloth across from one buttock to the other, where it was drawn into the slot between them."""
    keys = obj.data.shape_keys.key_blocks
    basis = coordinates(keys["Basis"])
    edges = np.array([edge.vertices for edge in obj.data.edges])
    for key in keys:
        if key.name != "Basis" and not key.name.startswith("physique_"):
            continue
        points = coordinates(key)
        x, y, z = points.T
        levels = np.arange(hip - 0.20, hip + 0.12, 0.01)
        peaks = np.full(len(levels), -1.0)
        for index, level in enumerate(levels):
            cheeks = (np.abs(z - level) < 0.012) & (np.abs(x) > 0.035) & (np.abs(x) < 0.12)
            if cheeks.any():
                peaks[index] = y[cheeks].max()
        peaks = smoothed(peaks, 3)
        share = ramp(np.abs(x), 0.085, 0.03) * ramp(y, 0.02, 0.05) \
            * ramp(z, hip - 0.19, hip - 0.11) * ramp(z, hip + 0.11, hip + 0.03)
        wanted = np.interp(z, levels, peaks) - 0.008
        out = points.copy()
        out[:, 1] = y + share * np.maximum(wanted - y, 0)
        out = relax(out, edges, share, 10)
        key.data.foreach_set("co", np.asarray(out, np.float32).ravel())
        if key.name == "Basis":
            # faces and other extra shapes are measured from the base, so they come with it
            for other in keys:
                if other != key and not other.name.startswith("physique_"):
                    other.data.foreach_set("co", np.asarray(coordinates(other) + out - basis, np.float32).ravel())
            obj.data.vertices.foreach_set("co", np.asarray(out, np.float32).ravel())
    obj.data.update()


def steady_seat(obj, hip):
    """Lets the seat follow the pelvis more and the thighs less, or a wide stance pulls the buttocks apart."""
    groups = {group.name.removeprefix("mixamorig:"): group for group in obj.vertex_groups}
    movers = [groups.get(name) for name in ("Hips", "LeftUpLeg", "RightUpLeg")]
    if None in movers:
        return
    x, y, z = coordinates(obj.data.shape_keys.key_blocks["Basis"]).T
    weights = np.zeros((len(x), 3))
    for vertex in obj.data.vertices:
        for held in vertex.groups:
            for column, group in enumerate(movers):
                if held.group == group.index:
                    weights[vertex.index, column] = held.weight
    total = weights.sum(1)
    seat = ramp(y, -0.01, 0.06) * ramp(z, hip - 0.19, hip - 0.08) * ramp(z, hip + 0.12, hip + 0.02)
    moved = seat * (0.35 + 0.35 * ramp(np.abs(x), 0.09, 0.02))
    shifted = weights.copy()
    shifted[:, 1:] *= (1 - moved)[:, None]
    shifted[:, 0] += (weights[:, 1:] * moved[:, None]).sum(1)
    edges = np.array([edge.vertices for edge in obj.data.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=len(x)), 1)[:, None]
    for _ in range(15):
        around = np.zeros_like(shifted)
        np.add.at(around, both_ways[:, 0], shifted[both_ways[:, 1]])
        shifted += (0.6 * seat)[:, None] * (around / neighbours - shifted)
    # each point keeps as much weight as it had, so that the other bones keep their share
    shifted *= (total / np.maximum(shifted.sum(1), 1e-9))[:, None]
    for index in np.flatnonzero((seat > 0.001) & (total > 0)):
        for column, group in enumerate(movers):
            group.add([int(index)], float(shifted[index, column]), "REPLACE")


def cover_seat(body, hip):
    """Marks the skin in the crease of the seat as covered by any shorts, so that it cannot show through them."""
    x, y, z = coordinates(body.data.shape_keys.key_blocks["Basis"]).T
    crease = (np.abs(x) < 0.06) & (y > -0.01) & (z > hip - 0.14) & (z < hip + 0.06)
    places = [int(index) for index in np.flatnonzero(crease)]
    for group in body.vertex_groups:
        name = group.name.removeprefix("under ")
        if name != group.name and (name == "Shorts" or "Legs." + name in bpy.data.collections["Fighter looks"].objects):
            group.add(places, 1.0, "REPLACE")


def shape_hips_and_thighs():
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    if body.data.get(DONE):
        return "already shaped"
    groups = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
    arms = np.array([
        sum(g.weight for g in vertex.groups if any(part in groups[g.group] for part in ("Arm", "Hand", "Head")))
        for vertex in body.data.vertices
    ])
    trunk = np.clip(1 - arms * 1.6, 0, 1) > 0.5
    edges = np.array([edge.vertices for edge in body.data.edges])
    joints = tuple(rig.data.bones["mixamorig:" + name].head_local.z for name in ("LeftUpLeg", "LeftLeg", "LeftFoot"))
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
        for s, f in GIRTHS
    }
    furthest = {}
    for (strength, fitness), points in builds.items():
        moved = shape(points, edges, trunk, joints, GIRTHS[strength, fitness]) - points
        if (strength, fitness) == (3, 3):
            # The middle fighter is the base, which faces and other shapes are measured from.
            shape_names = [key.name for key in keys if not key.name.startswith("physique_")]
        else:
            shape_names = [f"physique_s{strength}_f{fitness}"]
        add(body, shape_names, moved)
        for obj in worn:
            names = shape_names if (strength, fitness) != (3, 3) else [
                key.name for key in obj.data.shape_keys.key_blocks if not key.name.startswith("physique_")
            ]
            follow([obj], names, points, moved)
        furthest[f"s{strength}_f{fitness}"] = round(float(np.linalg.norm(moved, axis=1).max()) * 1000)
    for obj in worn:
        if obj.name == "Shorts" or obj.name.startswith("Legs."):
            bridge_seat(obj, joints[0])
            steady_seat(obj, joints[0])
    steady_seat(body, joints[0])
    cover_seat(body, joints[0])
    body.data[DONE] = True
    return {"furthest_moved_mm": furthest}


result = {"shaped": shape_hips_and_thighs()}
print(result)

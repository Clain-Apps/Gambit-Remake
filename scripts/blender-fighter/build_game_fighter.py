# Makes the game version of the fighter from the master in "Gambit fighters.blend", without changing the
# master. Run inside Blender with that file open:
#   exec(open(r"<repo>\scripts\blender-fighter\build_game_fighter.py").read())
# Then bake_textures.py, animate_fighter.py and export_fighter.py, in that order.
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

TargetService = sys.modules[
    "bl_ext.blender_org.mpfb.services.targetservice"
].TargetService
TARGETS = os.path.join(
    os.path.dirname(sys.modules["bl_ext.blender_org.mpfb"].__file__), "data", "targets"
)

COLLECTION = "Game fighter"
HEIGHT_STEPS = (1, 3, 5)  # low, middle and high of a stat; 2 and 4 are blends made in the game

# How far each step goes. Muscle and weight run from -1 (MPFB's least) to 1 (its most).
MUSCLE_BY_STRENGTH = {1: -1.0, 3: 0.05, 5: 1.0}
WEIGHT_BY_FITNESS = {1: 0.62, 3: 0.0, 5: -0.42}
# Share of the muscle sculpted onto the master that each strength keeps.
SCULPTED_MUSCLE_BY_STRENGTH = {1: 0.0, 3: 0.5, 5: 1.2}

# The four corners are tuned one by one. Muscle and weight are as above, "sculpted" is the share of the
# muscle sculpted onto the master, "elbow" is how far its point stands out in metres, "gut" is how hard the
# waistband presses in (1 for a paunch, 0 for a flat stomach), and "targets" are MPFB targets by amount.
CORNER_RECIPES = {
    (1, 1): {"muscle": -0.6, "weight": 0.22, "sculpted": 0.0, "elbow": -0.006, "gut": 0.6, "snug_waist": True,
             "untrained": True, "head_growth": 0.055,
             "targets": {"stomach-tone-decr": 1.0, "stomach-pregnant-incr": 0.34, "measure-waist-circ-incr": 0.6,
                         "torso-scale-depth-incr": 0.12, "nipple-point-decr": 1.0, "measure-neck-circ-incr": 0.6,
                         "upperarm-shoulder-muscle-incr": -0.3, "upperarm-fat-incr": 0.35,
                         "lowerarm-fat-incr": 0.35}},
    (5, 1): {"muscle": 0.75, "weight": 1.0, "sculpted": 0.1, "elbow": 0.0, "gut": 1.0, "head_growth": 0.035,
             "targets": {"stomach-tone-decr": 1.0, "stomach-pregnant-incr": 0.36, "measure-waist-circ-incr": 1.2,
                         "torso-scale-horiz-incr": 0.35, "torso-scale-depth-incr": 0.35, "hip-scale-horiz-incr": 0.35,
                         "torso-muscle-pectoral-incr": 0.35, "torso-muscle-dorsi-incr": 0.5,
                         "measure-neck-circ-incr": 0.6}},
    (1, 5): {"muscle": -0.2, "weight": -0.45, "sculpted": 0.3, "elbow": 0.01, "gut": 0.25,
             "targets": {"stomach-tone-incr": 0.6}},
    (5, 5): {"muscle": 1.0, "weight": 0.35, "sculpted": 1.0, "elbow": 0.0, "gut": 0.25, "full_frame": True,
             "targets": {"stomach-tone-incr": 1.0, "nipple-point-decr": 1.0, "torso-muscle-pectoral-incr": 0.1,
                         "torso-muscle-dorsi-incr": 1.1, "torso-scale-depth-incr": 0.5, "torso-scale-horiz-incr": 0.45,
                         "measure-neck-circ-incr": 1.9, "neck-back-scale-depth-incr": 0.8,
                         "upperarm-muscle-incr": 1.2, "upperarm-shoulder-muscle-incr": 1.4,
                         "upperarm-scale-depth-incr": 0.35, "upperarm-scale-horiz-incr": 0.05,
                         "lowerarm-muscle-incr": 1.0, "buttocks-volume-incr": 0.3,
                         "upperleg-muscle-incr": 0.75, "upperleg-scale-depth-incr": 0.3,
                         "upperleg-scale-horiz-incr": 0.1, "lowerleg-muscle-incr": -0.5}},
}

# What makes the master slim: narrow shoulders, waist and hips, thin legs, small hands, and the shape sculpted
# to match his picture. A recipe with "full_frame" leaves all of it out, or the biggest man inherits it.
SLIM_FRAME = ("measure-shoulder-dist-decr", "torso-scale-horiz-decr", "torso-vshape-decr", "measure-waist-circ-decr",
              "hip-scale-horiz-decr", "measure-calf-circ-decr", "measure-knee-circ-decr", "measure-ankle-circ-decr",
              "l-hand-scale-decr", "r-hand-scale-decr", "measure-upperarm-circ-decr",
              "Reference body", "Reference muscle", "Reference chest")

FACES = {
    "focus": {"eyebrows-left-down": 0.7, "eyebrows-right-down": 0.7, "eye-left-slit": 0.45,
              "eye-right-slit": 0.45, "mouth-compression": 0.5},
    "exertion": {"eyebrows-left-down": 1.0, "eyebrows-right-down": 1.0, "eye-left-slit": 0.5,
                 "eye-right-slit": 0.5, "mouth-open": 0.45, "mouth-retraction": 0.8,
                 "nose-left-elevation": 0.7, "nose-right-elevation": 0.7},
    "pain": {"eye-left-closure": 0.85, "eye-right-closure": 0.65, "eyebrows-left-inner-up": 0.8,
             "eyebrows-right-inner-up": 0.8, "mouth-open": 0.35, "mouth-depression": 0.8,
             "mouth-retraction": 0.6},
    "exhausted": {"eye-left-closure": 0.4, "eye-right-closure": 0.4, "eyebrows-left-inner-up": 0.55,
                  "eyebrows-right-inner-up": 0.55, "mouth-open": 0.65, "mouth-depression": 0.4},
    "stunned": {"eye-left-opened-up": 1.0, "eye-right-opened-up": 0.5, "eyebrows-left-up": 0.8,
                "eyebrows-right-inner-up": 0.6, "mouth-open": 0.45},
    "victory": {"mouth-open": 0.7, "mouth-corner-puller": 1.0, "eyebrows-left-up": 0.4,
                "eyebrows-right-up": 0.4, "mouth-upward-retraction": 0.5},
    "knocked_out": {"eye-left-closure": 1.0, "eye-right-closure": 1.0},
    # What spirit does to a face, from none of it to all of it.
    "scared": {"eye-left-opened-up": 1.6, "eye-right-opened-up": 1.6, "eyebrows-left-inner-up": 1.5,
               "eyebrows-right-inner-up": 1.5, "eyebrows-left-up": 0.9, "eyebrows-right-up": 0.9,
               "mouth-open": 0.3, "mouth-retraction": 1.2, "mouth-depression": 0.8},
    "worried": {"eyebrows-left-inner-up": 1.6, "eyebrows-right-inner-up": 1.6, "eyebrows-left-up": 0.3,
                "eyebrows-right-up": 0.3, "mouth-compression": 0.3, "mouth-depression": 1.1},
    "confident": {"eyebrows-left-up": 0.55, "eyebrows-right-down": 0.2, "eye-left-slit": 0.2,
                  "eye-right-slit": 0.2, "mouth-corner-puller": 0.45},
    "amped": {"eyebrows-left-down": 0.55, "eyebrows-right-down": 0.55, "eye-left-opened-up": 0.8,
              "eye-right-opened-up": 0.8, "mouth-open": 0.4, "mouth-corner-puller": 0.55,
              "nose-left-dilatation": 0.8, "nose-right-dilatation": 0.8},
    # And the states that take a face over.
    "sick": {"eye-left-closure": 0.45, "eye-right-closure": 0.45, "eyebrows-left-inner-up": 0.6,
             "eyebrows-right-inner-up": 0.6, "mouth-compression": 0.6, "mouth-depression": 0.8,
             "nose-compression": 0.4},
    "hallucinating": {"eye-left-opened-up": 1.0, "eye-right-opened-up": 1.0, "eyebrows-left-up": 0.9,
                      "eyebrows-right-up": 0.35, "mouth-open": 0.3, "mouth-corner-puller": 0.6},
    "rampage": {"eyebrows-left-down": 1.0, "eyebrows-right-down": 1.0, "eye-left-opened-up": 0.6,
                "eye-right-opened-up": 0.6, "nose-left-elevation": 1.0, "nose-right-elevation": 1.0,
                "mouth-open": 0.7, "mouth-retraction": 1.0, "mouth-upward-retraction": 0.6, "neck-platysma": 0.8},
}

master = bpy.data.objects["Human"]
master_rig = bpy.data.objects["Human.rig"]


def coordinates(key_block):
    values = np.empty(len(key_block.data) * 3, np.float32)
    key_block.data.foreach_get("co", values)
    return values.reshape(-1, 3).astype(np.float64)


def mixed_coordinates(obj):
    keys = obj.data.shape_keys.key_blocks
    result = coordinates(keys[0])
    for key in keys[1:]:
        if key.value and not key.mute:
            result += key.value * (coordinates(key) - coordinates(key.relative_key))
    return result


def read_target_deltas(names_to_paths):
    probe = master.copy()
    probe.data = master.data.copy()
    probe.shape_key_clear()
    probe.shape_key_add(name="Basis")
    bpy.context.scene.collection.objects.link(probe)
    deltas = {}
    for name, path in names_to_paths.items():
        TargetService.load_target(probe, path, weight=0.0, name=name)
        keys = probe.data.shape_keys.key_blocks
        deltas[name] = coordinates(keys[-1]) - coordinates(keys[0])
    bpy.data.objects.remove(probe, do_unlink=True)
    return deltas


def read_all_targets():
    paths = {}
    for muscle in ("min", "average", "max"):
        for weight in ("min", "average", "max"):
            name = f"universal-male-young-{muscle}muscle-{weight}weight"
            paths[f"{muscle}.{weight}"] = os.path.join(TARGETS, "macrodetails", name + ".target.gz")
    for name in ("stomach-tone-incr", "stomach-tone-decr", "stomach-pregnant-incr"):
        paths[name] = os.path.join(TARGETS, "stomach", name + ".target.gz")
    for name in ("torso-muscle-pectoral-incr", "torso-muscle-dorsi-incr", "measure-waist-circ-incr"):
        paths[name] = os.path.join(TARGETS, "torso", name + ".target.gz")
    for name in ("torso-scale-horiz-incr", "torso-scale-depth-incr"):
        paths[name] = os.path.join(TARGETS, "torso", name + ".target.gz")
    paths["hip-scale-horiz-incr"] = os.path.join(TARGETS, "hip", "hip-scale-horiz-incr.target.gz")
    paths["measure-neck-circ-incr"] = os.path.join(TARGETS, "neck", "measure-neck-circ-incr.target.gz")
    paths["neck-back-scale-depth-incr"] = os.path.join(TARGETS, "neck", "neck-back-scale-depth-incr.target.gz")
    paths["torso-vshape-incr"] = os.path.join(TARGETS, "torso", "torso-vshape-incr.target.gz")
    paths["nipple-point-decr"] = os.path.join(TARGETS, "breast", "nipple-point-decr.target.gz")
    paths["buttocks-volume-incr"] = os.path.join(TARGETS, "buttocks", "buttocks-volume-incr.target.gz")
    # Limb targets come one for each side; a recipe names the pair.
    limbs = {"arms": ("upperarm-shoulder-muscle-incr", "upperarm-muscle-incr", "upperarm-fat-incr",
                      "upperarm-scale-depth-incr", "upperarm-scale-horiz-incr", "lowerarm-fat-incr",
                      "lowerarm-muscle-incr"),
             "legs": ("upperleg-muscle-incr", "upperleg-scale-depth-incr", "upperleg-scale-horiz-incr",
                      "lowerleg-muscle-incr"),
             }
    sided = {f"{side}-{name}": os.path.join(TARGETS, folder, f"{side}-{name}.target.gz")
             for folder, names in limbs.items() for name in names for side in "lr"}
    paths.update(sided)
    for face in FACES.values():
        for unit in face:
            paths[unit] = os.path.join(TARGETS, "expression", "units", "caucasian", unit + ".target.gz")
    deltas = read_target_deltas(paths)
    for name in [key[2:] for key in sided if key.startswith("l-")]:
        deltas[name] = deltas["l-" + name] + deltas["r-" + name]
    return deltas


def blend_universal(targets, muscle, weight):
    def shares(level):
        return {"min": max(-level, 0), "average": 1 - abs(level), "max": max(level, 0)}

    return sum(
        muscle_share * weight_share * targets[f"{muscle_name}.{weight_name}"]
        for muscle_name, muscle_share in shares(muscle).items()
        for weight_name, weight_share in shares(weight).items()
    )


# The universal shapes already mixed into the master, so that a physique can replace them.
def master_universal(targets):
    result = 0
    for key in master.data.shape_keys.key_blocks:
        if not key.name.startswith("$md-universal") or not key.value:
            continue
        muscle = "max" if "max$mu" in key.name else "min" if "min$mu" in key.name else "average"
        weight = "max" if "max$wg" in key.name else "min" if "min$wg" in key.name else "average"
        result = result + key.value * targets[f"{muscle}.{weight}"]
    return result


def sculpted_muscle():
    keys = master.data.shape_keys.key_blocks
    return sum(
        key.value * (coordinates(key) - coordinates(keys[0]))
        for key in keys
        if key.value and (key.name == "Reference muscle" or ("muscle" in key.name and "$" not in key.name))
    )


def general_recipe(strength, fitness):
    extra = {}
    if fitness == 5:
        extra = {"stomach-tone-incr": 1.0}
    if fitness == 1:
        extra = {"stomach-tone-decr": 0.8, "measure-waist-circ-incr": 0.55,
                 "stomach-pregnant-incr": {1: 0.07, 3: 0.14, 5: 0.12}[strength]}
    if strength == 5:
        extra.update({"torso-muscle-pectoral-incr": 0.35, "torso-muscle-dorsi-incr": 0.5,
                      "measure-neck-circ-incr": 0.6})
    return {"muscle": MUSCLE_BY_STRENGTH[strength], "weight": WEIGHT_BY_FITNESS[fitness],
            "sculpted": SCULPTED_MUSCLE_BY_STRENGTH[strength], "targets": extra}


def slim_frame():
    keys = master.data.shape_keys.key_blocks
    return sum(keys[name].value * (coordinates(keys[name]) - coordinates(keys[name].relative_key)) for name in SLIM_FRAME)


def physique_delta(targets, strength, fitness):
    recipe = CORNER_RECIPES.get((strength, fitness)) or general_recipe(strength, fitness)
    delta = blend_universal(targets, recipe["muscle"], recipe["weight"])
    delta = delta - master_universal(targets)
    delta = delta + (recipe["sculpted"] - 1) * sculpted_muscle()
    if recipe.get("full_frame"):
        delta = delta - slim_frame()
    for name, amount in recipe["targets"].items():
        delta = delta + amount * targets[name]
    if recipe.get("full_frame"):
        delta = keep_on_skeleton(delta)
    return delta


# Large muscle targets also carry a limb away from its bones, which all physiques share, and the joint then
# bends in the wrong place. This brings the elbows, wrists, knees and ankles back to the bones.
def keep_on_skeleton(delta):
    points = mixed_coordinates(master)
    rows = group_weights(master)
    names = sorted({name for row in rows for name in row})
    shares = {name: np.array([row.get(name, 0) for row in rows]) for name in names}
    bones = master_rig.data.bones
    result = delta.copy()
    for side in ("Left", "Right"):
        for upper, lower, end in (("Arm", "ForeArm", "Hand"), ("UpLeg", "Leg", "Foot")):
            upper, lower, end = (f"mixamorig:{side}{part}" for part in (upper, lower, end))

            def drift_at(bone, limb):
                near = np.exp(-(np.linalg.norm(points - np.array(bones[bone].head_local), axis=1) / 0.035) ** 2)
                near = near * limb
                return (near[:, None] * delta).sum(axis=0) / near.sum()

            limb = shares[upper] + shares[lower]
            middle, last = drift_at(lower, limb), drift_at(end, shares[lower] + shares[end])

            def along(bone, following):
                start = np.array(bones[bone].head_local)
                step = np.array(bones[following].head_local) - start
                return np.clip((points - start) @ step / (step @ step), 0, 1)[:, None]

            beyond = sum(share for name, share in shares.items() if name.startswith(end) or name.endswith(side + "ToeBase"))
            result -= shares[upper][:, None] * along(upper, lower) * middle
            result -= shares[lower][:, None] * (middle + along(lower, end) * (last - middle))
            result -= beyond[:, None] * last
        wrist = np.array(bones[f"mixamorig:{side}Hand"].head_local)
        forward = np.array(bones[f"mixamorig:{side}HandMiddle1"].head_local) - wrist
        forward /= np.linalg.norm(forward)
        hand = ramp((points - wrist) @ forward, -0.05, 0.02) * ramp(np.linalg.norm(points - wrist, axis=1), 0.27, 0.23)
        result -= hand[:, None] * result
    return result


def group_weights(obj, prefix="mixamorig:"):
    names = {g.index: g.name for g in obj.vertex_groups}
    return [
        {names[e.group]: e.weight for e in v.groups
         if names[e.group].startswith(prefix) and not names[e.group].endswith(".001") and e.weight > 0}
        for v in obj.data.vertices
    ]


def new_collection():
    old = bpy.data.collections.get(COLLECTION)
    if old:
        for obj in list(old.objects):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if data.users == 0:
                (bpy.data.armatures if isinstance(data, bpy.types.Armature) else bpy.data.meshes).remove(data)
        bpy.data.collections.remove(old)
    collection = bpy.data.collections.new(COLLECTION)
    bpy.context.scene.collection.children.link(collection)
    return collection


def mesh_object(name, source_mesh, positions, collection):
    mesh = source_mesh.copy()
    mesh.name = name
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if mesh.shape_keys:
        obj.shape_key_clear()
    mesh.vertices.foreach_set("co", np.asarray(positions, np.float32).ravel())
    mesh.update()
    return obj


def delete_vertices(obj, doomed):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in doomed], context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()


def vertex_positions(obj):
    values = np.empty(len(obj.data.vertices) * 3, np.float32)
    obj.data.vertices.foreach_get("co", values)
    return values.reshape(-1, 3).astype(np.float64)


def select_only(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def decimate(obj, ratio, keep=None):
    select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bm = bmesh.from_edit_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    for vert in bm.verts:
        vert.select = not (keep is not None and keep[vert.index])
    bm.select_mode = {"VERT"}
    bm.select_flush_mode()
    bmesh.update_edit_mesh(obj.data)
    bpy.ops.mesh.decimate(ratio=ratio)
    bpy.ops.object.mode_set(mode="OBJECT")


def triangles(mesh):
    return sum(len(p.vertices) - 2 for p in mesh.polygons)


# Where each point of a lighter mesh sits on the full one, so that shapes and weights can be carried over.
def make_surface_map(points, surface_positions, surface_triangles, exact):
    tree = BVHTree.FromPolygons([Vector(p) for p in surface_positions], surface_triangles)
    kd = KDTree(len(exact))
    for order, (index, position) in enumerate(exact.items()):
        kd.insert(Vector(position), index)
    kd.balance()
    rows = []
    for point in points:
        _, index, distance = kd.find(Vector(point))
        if distance is not None and distance < 1e-5:
            rows.append(((index, index, index), (1.0, 0.0, 0.0)))
            continue
        hit, _, face, _ = tree.find_nearest(Vector(point))
        corners = surface_triangles[face]
        a, b, c = (Vector(surface_positions[i]) for i in corners)
        v0, v1, v2 = b - a, c - a, hit - a
        d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
        denominator = (d00 * d11 - d01 * d01) or 1e-12
        v = (d11 * d20 - d01 * d21) / denominator
        w = (d00 * d21 - d01 * d20) / denominator
        rows.append((tuple(corners), (1 - v - w, v, w)))
    return np.array([r[0] for r in rows]), np.array([r[1] for r in rows])


def carry(surface_map, values):
    indices, shares = surface_map
    return (values[indices] * shares[..., None]).sum(1)


def set_weights(obj, weights_per_vertex):
    obj.vertex_groups.clear()
    groups = {}
    for index, weights in enumerate(weights_per_vertex):
        top = sorted(weights.items(), key=lambda item: -item[1])[:4]
        total = sum(w for _, w in top) or 1
        for name, weight in top:
            if weight / total < 0.01:
                continue
            group = groups.get(name) or obj.vertex_groups.new(name=name)
            groups[name] = group
            group.add([index], weight / total, "REPLACE")


def carry_weights(surface_map, surface_weights):
    indices, shares = surface_map
    result = []
    for row, row_shares in zip(indices, shares):
        mixed = {}
        for index, share in zip(row, row_shares):
            for name, weight in surface_weights[index].items():
                mixed[name] = mixed.get(name, 0) + max(share, 0) * weight
        result.append(mixed)
    return result


# Spreads the weights between neighbours, so that joints bend in a curve rather than a crease. It stands in
# for the master's corrective smooth, which a game cannot run.
def smooth_weights(mesh, weights, rounds, fixed=()):
    names = sorted({name for row in weights for name in row})
    table = np.array([[row.get(name, 0.0) for name in names] for row in weights])
    original = table.copy()
    table = smooth_field(mesh, table, rounds)
    keep = np.array([any(part in names[i] for part in fixed) for i in range(len(names))], bool)
    if keep.any():
        held = original[:, keep].sum(1) > 0.5
        table[held] = original[held]
    return [{names[i]: row[i] for i in np.flatnonzero(row > 0.005)} for row in table]


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def bind_upper_arms(points, weights, rig):
    # Shoulder smoothing can carry elbow motion up to the deltoid.
    for side in ("Left", "Right"):
        arm = f"mixamorig:{side}Arm"
        forearm = f"mixamorig:{side}ForeArm"
        shoulder = np.array(rig.data.bones[arm].head_local)
        direction = np.array(rig.data.bones[forearm].head_local) - shoulder
        distance = (points - shoulder) @ (direction / np.linalg.norm(direction))
        independent = ramp(distance, 0.01, 0.165) * ramp(np.abs(points[:, 0]), 0.17, 0.235)
        elbow = ramp(distance, 0.18, 0.22)
        for index, row in enumerate(weights):
            if arm not in row or distance[index] > 0.22:
                continue
            for name in row:
                if name == arm:
                    continue
                share = 1 - elbow[index] if name == forearm else independent[index]
                moved = row[name] * share
                row[name] -= moved
                row[arm] += moved


# Elbows and knees bend over a short band, like a hinge. Weights spread far along the limb make the arm
# curve like a hose and lose the point of the elbow.
def sharpen_hinges(points, weights, rig):
    bones = rig.data.bones
    for side in ("Left", "Right"):
        for upper_name, lower_name, half_width in (("Arm", "ForeArm", 0.06), ("UpLeg", "Leg", 0.05)):
            upper, lower = "mixamorig:" + side + upper_name, "mixamorig:" + side + lower_name
            joint = np.array(bones[lower].head_local)
            axis = np.array(bones[lower].tail_local) - np.array(bones[upper].head_local)
            axis /= np.linalg.norm(axis)
            for point, row in zip(points, weights):
                total = row.get(upper, 0) + row.get(lower, 0)
                if total < 0.9:
                    continue
                share = float(ramp((point - joint) @ axis, -half_width, half_width))
                row[upper], row[lower] = total * (1 - share), total * share
    return weights


# A raised arm drags the side of the chest up into a sharp point unless the change from trunk to arm is
# spread wide round the shoulder, and the skin of the armpit and the ribs is then given back to the chest.
def soften_armpits(mesh, points, weights, rig):
    joints = {side: np.array(rig.data.bones[f"mixamorig:{side}Arm"].head_local) for side in ("Left", "Right")}
    shoulder = [float(ramp(min(np.linalg.norm(point - joint) for joint in joints.values()), 0.24, 0.13))
                for point in points]

    # Only the shoulders take the smoothed weights. Smoothing the whole body would smear the fingers.
    def blend_in(current, rounds):
        return [{name: row.get(name, 0) * (1 - share) + spread.get(name, 0) * share for name in set(row) | set(spread)}
                for row, spread, share in zip(current, smooth_weights(mesh, current, rounds), shoulder)]

    result = blend_in(weights, 60)
    for side, sign in (("Left", 1), ("Right", -1)):
        arm, joint = f"mixamorig:{side}Arm", joints[side]
        for point, row in zip(points, result):
            if arm not in row or point[0] * sign > joint[0] * sign + 0.03:
                continue
            moved = row[arm] * 0.6 * float(1 - ramp(point[2], joint[2] - 0.16, joint[2] + 0.03))
            row[arm] -= moved
            row["mixamorig:Spine2"] = row.get("mixamorig:Spine2", 0) + moved
    return blend_in(result, 30)


# The wrist turns with the hand and the forearm only, so that the wraps and the skin in them move as one.
def bind_wrists(points, weights, rig, has_fingers):
    bones = rig.data.bones
    for side in ("Left", "Right"):
        forearm, hand = "mixamorig:" + side + "ForeArm", "mixamorig:" + side + "Hand"
        start = np.array(bones[hand].head_local)
        axis = np.array(bones[hand + "Middle1"].head_local) - start
        axis /= np.linalg.norm(axis)
        for point, row in zip(points, weights):
            along = (point - start) @ axis
            is_thumb = sum(w for name, w in row.items() if "Thumb" in name) > 0.15
            if along < -0.126 or np.linalg.norm(point - start) > 0.2 or is_thumb:
                continue
            palm = float(ramp(along, -0.045, 0.025))
            fingers = float(ramp(along, 0.075, 0.099)) if has_fingers else 0.0
            for name in row:
                row[name] *= fingers
            row[hand] = row.get(hand, 0) + (1 - fingers) * palm
            row[forearm] = row.get(forearm, 0) + (1 - fingers) * (1 - palm)
    return weights


# Draws cloth in where it stands further off the skin than it should at that height: closely at the waist
# and seat, loosely round the thighs.
def fit_close(mesh, points, surface_positions, surface_triangles, floor):
    tree = BVHTree.FromPolygons([Vector(p) for p in surface_positions], surface_triangles)
    limits = np.interp(points[:, 2] - floor, (0.55, 0.75, 0.86, 0.95, 1.05), (0.032, 0.022, 0.009, 0.006, 0.005))
    pull = np.zeros_like(points)
    for i, point in enumerate(points):
        hit, normal, _, distance = tree.find_nearest(Vector(point))
        if distance > limits[i]:
            pull[i] = (np.array(hit) - point) * (1 - limits[i] / distance)
    return points + smooth_field(mesh, pull, 3)


# The waistband presses into the belly and seat, so that the gut sits over the top of the shorts instead of
# carrying on inside them like a second belly. Returns how far the front and back may reach at each height.
def waist_limits(body_points, gut):
    height = body_points[:, 2]
    middle = body_points[(np.abs(body_points[:, 0]) < 0.15) & (height > 0.95) & (height < 1.09)]
    front, back = middle[:, 1].min(), middle[:, 1].max()
    heights = (0.62, 0.74, 0.84, 0.9, 0.95, 1.0, 1.06)
    return (lambda z: front + gut * np.interp(z, heights, (0.095, 0.09, 0.082, 0.06, 0.042, 0.027, 0.014)),
            lambda z: back + np.interp(z, heights, (-0.04, -0.035, -0.012, -0.002, -0.001, 0.001, 0.003)))


def press_in(mesh, points, limits, covered, inset):
    front, back = limits
    z, y = points[:, 2], points[:, 1]
    pull = np.zeros_like(points)
    pull[:, 1] = np.where(covered, np.clip(front(z) + inset - y, 0, None) + np.clip(back(z) - inset - y, None, 0), 0)
    return points + smooth_field(mesh, pull, 1)


# Lays the top of the shorts against the skin all round, so that no gap shows between them and the body.
def snug_waistband(mesh, cloth, surface_positions, surface_triangles, limits):
    front, back = limits
    surface = surface_positions.copy()
    middle = (np.abs(surface[:, 0]) < 0.15) & (surface[:, 2] > 0.8) & (surface[:, 2] < 1.1)
    surface[middle, 1] = np.clip(surface[middle, 1], front(surface[middle, 2]), back(surface[middle, 2]))
    tree = BVHTree.FromPolygons([Vector(p) for p in surface], surface_triangles)
    near_top = ramp(cloth[:, 2], 0.9, 0.95)
    pull = np.zeros_like(cloth)
    for i, point in enumerate(cloth):
        hit, normal, _, _ = tree.find_nearest(Vector(point))
        pull[i] = (np.array(hit + normal * 0.004) - point) * near_top[i]
    # The open front sags, so it is drawn up to meet the belly higher.
    pull[:, 2] += 0.022 * near_top * ramp(cloth[:, 1], -0.03, -0.09) * ramp(np.abs(cloth[:, 0]), 0.13, 0.05)
    return cloth + smooth_field(mesh, pull, 1)


# Which points lie below the top edge of the shorts, going round the waist.
def below_waistband(garment, garment_points, points):
    bm = bmesh.new()
    bm.from_mesh(garment.data)
    top = np.array([garment_points[v.index] for v in bm.verts if v.is_boundary and garment_points[v.index][2] > 0.85])
    bm.free()
    centre = top[:, :2].mean(0)
    around = np.arctan2(top[:, 1] - centre[1], top[:, 0] - centre[0])
    order = np.argsort(around)
    angle = np.arctan2(points[:, 1] - centre[1], points[:, 0] - centre[0])
    edge = np.interp(angle, around[order], top[order, 2], period=2 * np.pi)
    return (points[:, 2] < edge) & (points[:, 2] > 0.7) & (np.abs(points[:, 0]) < 0.21)


# The game bends a joint by averaging the two bones, which rounds off the point of a folded elbow. A
# little extra bone at the back of it keeps the point.
def point_elbows(mesh, points, rig, size):
    result = points.copy()
    for side in ("Left", "Right"):
        upper, lower = rig.data.bones[f"mixamorig:{side}Arm"], rig.data.bones[f"mixamorig:{side}ForeArm"]
        joint = np.array(lower.head_local)
        axis = np.array(lower.tail_local) - np.array(upper.head_local)
        axis /= np.linalg.norm(axis)
        back = np.array((0.0, 1.0, 0.0)) - axis * axis[1]
        back /= np.linalg.norm(back)
        near = np.linalg.norm(points - (joint + back * 0.035), axis=1)
        result += back * (size * np.exp(-((near / 0.028) ** 2)))[:, None]
    return result


# What MPFB's targets cannot say about a man who does not train: a short solid neck running into the
# shoulders, and smooth round arms and chest with no knots or hard points.
def soften_untrained(mesh, points, weights, rig):
    result = points.copy()
    bones = rig.data.bones
    x, y, z = points.T

    # Thicker all round, going by what the neck bone moves, which leaves the jaw and face alone.
    neck = bones["mixamorig:Neck"]
    base, top = np.array(neck.head_local), np.array(bones["mixamorig:Head"].tail_local)
    axis = (top - base) / np.linalg.norm(top - base)
    out = points - base - np.outer((points - base) @ axis, axis)
    share = np.array([row.get("mixamorig:Neck", 0) for row in weights])
    result += out * (0.16 * share * ramp(z, 1.60, 1.56))[:, None]
    slope = np.exp(-((z - 1.49) / 0.045) ** 2) * np.exp(-((np.abs(x) - 0.09) / 0.055) ** 2)
    result[:, 2] += 0.02 * slope * ramp(y, -0.07, 0.0)

    # A little form to the back: the furrow of the spine and the two shoulder blades.
    behind = ramp(y, 0.03, 0.08)
    groove = np.exp(-(x / 0.022) ** 2) * ramp(z, 1.04, 1.14) * ramp(z, 1.46, 1.38)
    blades = np.exp(-((np.abs(x) - 0.085) / 0.04) ** 2 - ((z - 1.34) / 0.065) ** 2)
    result[:, 1] += behind * (0.009 * blades - 0.008 * groove)

    blend = ramp(z, 1.20, 1.28) * ramp(z, 1.47, 1.40) * ramp(y, -0.02, -0.08) * ramp(np.abs(x), 0.2, 0.14)
    for side in ("Left", "Right"):
        for name, radius in ((f"mixamorig:{side}Arm", 0.13), (f"mixamorig:{side}ForeArm", 0.055)):
            joint = np.array(bones[name].head_local)
            blend = np.maximum(blend, np.clip(1.5 * np.exp(-(np.linalg.norm(points - joint, axis=1) / radius) ** 2), 0, 1))
        upper = np.array([row.get(f"mixamorig:{side}Arm", 0) for row in weights])
        blend = np.maximum(blend, upper)
    blend = smooth_field(mesh, blend[:, None], 10)[:, 0]
    # Smoothing that goes back and forth takes the knots out without wasting the limb away.
    edges = np.array([e.vertices for e in mesh.edges])
    smoothed = result.copy()
    for _ in range(14):
        for step in (0.6, -0.62):
            total, count = np.zeros_like(smoothed), np.zeros((len(smoothed), 1))
            for first, second in ((0, 1), (1, 0)):
                np.add.at(total, edges[:, first], smoothed[edges[:, second]])
                np.add.at(count, edges[:, first], 1)
            smoothed = smoothed + step * blend[:, None] * (total / np.maximum(count, 1) - smoothed) * (count > 0)
    # A soft chest has no points, so it is also flattened outright.
    chest = ramp(z, 1.22, 1.29) * ramp(z, 1.45, 1.39) * ramp(y, -0.04, -0.09) * ramp(np.abs(x), 0.19, 0.14)
    return smoothed + (smooth_field(mesh, smoothed, 40) - smoothed) * chest[:, None]


# A heavier body makes the same head look small, so the whole head is a little larger, its shape unchanged.
def enlarge_head(points, shares, rig, growth):
    pivot = np.array(rig.data.bones["mixamorig:Head"].head_local)
    return points + (points - pivot) * (growth * shares)[:, None]


# The shorts are far lighter than the body, so a thick thigh can cut through between their points. Skin that
# reaches the cloth from inside is drawn back under it, well clear of the hem where it can be seen.
# The same is done behind the waistband, which the belly would otherwise cut through in jagged points.
def tuck_under(mesh, points, cloth, cloth_polygons, under_waistband):
    tree = BVHTree.FromPolygons([Vector(p) for p in cloth], cloth_polygons)
    mesh_copy = mesh.copy()
    mesh_copy.vertices.foreach_set("co", np.asarray(points, np.float32).ravel())
    mesh_copy.update()
    normals = [vertex.normal.copy() for vertex in mesh_copy.vertices]
    bpy.data.meshes.remove(mesh_copy)
    hem = cloth[:, 2].min()
    result = points.copy()
    for i, (point, normal) in enumerate(zip(points, normals)):
        if not (under_waistband[i] or hem + 0.04 < point[2] < 0.8):
            continue
        hit = tree.ray_cast(Vector(point) - normal * 0.035, normal, 0.045)[0]
        if hit is not None:
            result[i] = np.array(hit - normal * 0.009)
    return result


# Smooths the chin, jaw line and underside, which thinning leaves lumpy. The lips themselves stay as they are.
def smooth_jaw(mesh, points):
    x, y, height = points.T
    weight = ramp(height, 1.50, 1.525) * ramp(height, 1.605, 1.58) * ramp(-y, 0.02, 0.05) * ramp(np.abs(x), 0.09, 0.07)
    lips = ramp(height, 1.562, 1.57) * ramp(np.abs(x), 0.036, 0.028) * ramp(-y, 0.12, 0.135)
    weight *= 1 - lips
    # Points split only by the layout of the skin picture move together.
    spots, index = np.unique(np.round(points, 5), axis=0, return_inverse=True)
    index = index.ravel()
    spot_weight = np.zeros(len(spots))
    spot_weight[index] = weight
    edges = index[np.array([edge.vertices for edge in mesh.edges])]
    edges = edges[edges[:, 0] != edges[:, 1]]
    smoothed = spots.astype(np.float64)
    # A step in and a slightly longer step out, so that the jaw does not shrink.
    for factor in (0.55, -0.57) * 12:
        total = np.zeros_like(smoothed)
        count = np.zeros(len(smoothed))
        for one, other in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, one], smoothed[edges[:, other]])
            np.add.at(count, edges[:, one], 1)
        smoothed += (total / np.maximum(count, 1)[:, None] - smoothed) * (factor * spot_weight)[:, None]
    return smoothed[index]


def shape_pelvis(points):
    # Use the same falloff across the waistband and the skin underneath it.
    x, y, height = points.T

    def falloff(distance):
        return np.maximum(0, 1 - distance ** 2) ** 2

    hips = falloff((height - 0.895) / 0.245)
    seat = falloff((height - 0.865) / 0.225) * np.clip((y + 0.04) / 0.13, 0, 1) ** 2
    rise = falloff((height - 0.825) / 0.19) * falloff(x / 0.17)
    thigh = falloff((height - 0.715) / 0.19)
    shaped = points.copy()
    shaped[:, 0] += x * (0.035 * hips + 0.01 * thigh)
    shaped[:, 1] += 0.018 * seat + (y + 0.035) * 0.08 * thigh
    shaped[:, 2] -= 0.045 * rise
    return np.where((np.abs(x) < 0.30)[:, None], shaped, points)


# Shapes each thigh so that it runs from the hip into the knee: slimmer high on the outside, full at the
# front and side, with the muscle above the inner knee, and no step where the shorts once pressed in.
def shape_thighs(mesh, points, weights_of_legs):
    x, y, height = points.T
    spots, index = np.unique(np.round(points, 5), axis=0, return_inverse=True)
    index = index.ravel()
    edges = index[np.array([edge.vertices for edge in mesh.edges])]
    edges = edges[edges[:, 0] != edges[:, 1]]
    spot_weight = np.zeros(len(spots))
    spot_weight[index] = ramp(height, 0.52, 0.58) * ramp(height, 1.10, 1.02) * weights_of_legs
    smoothed = spots.astype(np.float64)
    for factor in (0.55, -0.57) * 14:
        total = np.zeros_like(smoothed)
        count = np.zeros(len(smoothed))
        for one, other in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, one], smoothed[edges[:, other]])
            np.add.at(count, edges[:, one], 1)
        smoothed += (total / np.maximum(count, 1)[:, None] - smoothed) * (factor * spot_weight)[:, None]
    shaped = smoothed[index]

    # The line from hip to knee, and which way each point faces from it: 0 is the front, a quarter turn out.
    side = np.where(x >= 0, 1.0, -1.0)
    down = np.clip((0.915 - height) / (0.915 - 0.514), 0, 1)
    axis_x = side * (0.102 + 0.045 * down)
    axis_y = 0.003 - 0.033 * down
    out = np.stack((shaped[:, 0] - axis_x, shaped[:, 1] - axis_y), 1)
    radius = np.linalg.norm(out, axis=1)
    turn = np.arctan2(out[:, 0] * side, -out[:, 1])
    swell = np.zeros(len(points))
    # Each muscle: the way it faces, how far round it reaches, its height, how tall it is and how far out.
    for faces, reach, middle, tall, amount in (
        (1.57, 0.9, 0.86, 0.09, -0.009), (0.25, 0.8, 0.70, 0.11, 0.008), (1.15, 0.6, 0.68, 0.10, 0.005),
        (-0.75, 0.55, 0.575, 0.045, 0.010), (3.14, 0.9, 0.72, 0.12, 0.004), (1.1, 0.8, 0.55, 0.035, -0.004),
    ):
        away = np.angle(np.exp(1j * (turn - faces)))
        swell += amount * np.exp(-(away / reach) ** 2 - ((height - middle) / tall) ** 2)
    swell *= weights_of_legs * ramp(radius, 0.19, 0.15)
    shaped[:, :2] += out / np.maximum(radius, 1e-6)[:, None] * swell[:, None]
    return shaped


# Spreads the bend at each hip over more of the skin, so that a raised leg does not fold into a lump.
def soften_hips(mesh, points, weights):
    spots, index = np.unique(np.round(points, 5), axis=0, return_inverse=True)
    index = index.ravel()
    edges = index[np.array([edge.vertices for edge in mesh.edges])]
    edges = edges[edges[:, 0] != edges[:, 1]]
    names = sorted({name for row in weights for name in row})
    table = np.zeros((len(spots), len(names)))
    for i, row in enumerate(weights):
        for name, weight in row.items():
            table[index[i], names.index(name)] = weight
    x, _, height = spots.T
    share = ramp(height, 0.68, 0.80) * ramp(height, 1.08, 0.98) * ramp(np.abs(x), 0.30, 0.24)
    for _ in range(40):
        total = np.zeros_like(table)
        count = np.zeros(len(spots))
        for one, other in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, one], table[edges[:, other]])
            np.add.at(count, edges[:, one], 1)
        table += (total / np.maximum(count, 1)[:, None] - table) * (0.6 * share)[:, None]
    # The seat stays more with the hips than the front of the thigh does, or it juts out behind a raised leg.
    behind = ramp(spots[:, 1], -0.02, 0.07) * ramp(height, 0.76, 0.86) * ramp(height, 1.02, 0.94)
    hips = names.index("mixamorig:Hips")
    for side in ("Left", "Right"):
        thigh = names.index(f"mixamorig:{side}UpLeg")
        moved = table[:, thigh] * 0.45 * behind
        table[:, thigh] -= moved
        table[:, hips] += moved
    result = []
    for i in range(len(points)):
        row = table[index[i]]
        strongest = np.argsort(row)[::-1][:4]
        whole = row[strongest].sum()
        result.append({names[j]: float(row[j] / whole) for j in strongest if row[j] > 0.001})
    return result


# Every build has the same hands, carried to wherever that build's wrists are.
def normal_hands(obj, basis, shapes):
    for side in ("Left", "Right"):
        mine = {group.index for group in obj.vertex_groups if group.name.startswith(f"mixamorig:{side}Hand")}
        share = np.array([min(1.0, sum(g.weight for g in v.groups if g.group in mine)) for v in obj.data.vertices])
        wrist = (share > 0.2) & (share < 0.8)
        share = ramp(share, 0.0, 0.7)[:, None]
        for name, points in shapes.items():
            carried = basis + (points[wrist] - basis[wrist]).mean(0)
            shapes[name] = points + (carried - points) * share
    return shapes


def add_shapes(obj, basis, shapes):
    if obj.name in ("Body", "Shorts"):
        basis = shape_pelvis(basis)
        shapes = {name: shape_pelvis(points) for name, points in shapes.items()}
    if obj.name == "Body":
        legs = {group.index for group in obj.vertex_groups if group.name.endswith(("Hips", "UpLeg", "Leg"))}
        of_legs = np.array([min(1.0, sum(g.weight for g in v.groups if g.group in legs)) for v in obj.data.vertices])
        basis = shape_thighs(obj.data, basis, of_legs)
        shapes = {name: shape_thighs(obj.data, points, of_legs) for name, points in shapes.items()}
    if obj.name in ("Body", "Wraps"):
        shapes = normal_hands(obj, basis, shapes)
    set_positions = np.asarray(basis, np.float32)
    obj.data.vertices.foreach_set("co", set_positions.ravel())
    obj.shape_key_add(name="Basis")
    for name, positions in shapes.items():
        key = obj.shape_key_add(name=name)
        key.data.foreach_set("co", np.asarray(positions, np.float32).ravel())
        key.value = 0


def attach_to_rig(obj, rig):
    obj.parent = rig
    obj.modifiers.clear()
    obj.modifiers.new("Armature", "ARMATURE").object = rig


def smooth_field(mesh, field, rounds):
    edges = np.array([e.vertices for e in mesh.edges])
    for _ in range(rounds):
        total = np.zeros_like(field)
        count = np.zeros((len(field), 1))
        for a, b in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, a], field[edges[:, b]])
            np.add.at(count, edges[:, a], 1)
        field = field * 0.5 + 0.5 * total / np.maximum(count, 1)
    return field


# Lifts anything that has ended up under the skin back out of it.
def keep_outside(points, surface_positions, surface_triangles, gap):
    tree = BVHTree.FromPolygons([Vector(p) for p in surface_positions], surface_triangles)
    result = points.copy()
    for i, point in enumerate(points):
        hit, normal, _, distance = tree.find_nearest(Vector(point), 0.08)
        if hit is None:
            continue
        height = (Vector(point) - hit).dot(normal)
        if height < gap:
            result[i] = np.array(hit + normal * gap)
    return result


def make_hair(collection, offset):
    source = bpy.data.objects["Fighter.mohawk"].data
    points = np.empty(len(source.vertices) * 3, np.float32)
    source.vertices.foreach_get("co", points)
    strands = points.reshape(-1, 12, 4, 3).mean(2).astype(np.float64)  # 2153 strands of 12 rings

    # The strands that are furthest from each other keep the shape of the whole mohawk.
    features = np.concatenate([strands[:, 0], strands[:, 6], strands[:, 11]], 1)
    chosen = [int(np.argmax(features[:, 2]))]
    distance = np.linalg.norm(features - features[chosen[0]], axis=1)
    while len(chosen) < 560:
        chosen.append(int(np.argmax(distance)))
        distance = np.minimum(distance, np.linalg.norm(features - features[chosen[-1]], axis=1))

    random = np.random.default_rng(7)
    vertices, faces, uvs = [], [], []
    stations = (0, 2, 4, 7, 9, 11)
    widths = (0.0085, 0.0105, 0.0100, 0.0075, 0.0045, 0.0006)
    for order, index in enumerate(chosen):
        line = strands[index][list(stations)]
        along = line[-1] - line[0]
        along /= np.linalg.norm(along) or 1
        side = np.cross(along, (1.0, 0.0, 0.0) if order % 4 else (0.0, -1.0, 0.0))
        side /= np.linalg.norm(side) or 1
        twist = random.uniform(-0.6, 0.6)
        side = side * math.cos(twist) + np.cross(along, side) * math.sin(twist)
        first = len(vertices)
        column = random.integers(0, 4) / 4
        for station, (centre, width) in enumerate(zip(line, widths)):
            for edge in (-1, 1):
                vertices.append(centre + side * width * 0.5 * edge - offset)
                uvs.append((column + (0.125 + edge * 0.115), station / 5))
        for station in range(5):
            a = first + station * 2
            faces.append((a, a + 1, a + 3, a + 2))

    mesh = bpy.data.meshes.new("Hair")
    mesh.from_pydata(vertices, [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    obj = bpy.data.objects.new("Hair", mesh)
    collection.objects.link(obj)
    set_weights(obj, [{"mixamorig:Head": 1.0}] * len(vertices))
    return obj


def make_rig(collection, offset):
    rig = master_rig.copy()
    rig.data = master_rig.data.copy()
    rig.name = "FighterRig"
    rig.data.name = "FighterRig"
    rig.animation_data_clear()
    collection.objects.link(rig)
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    select_only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    for bone in rig.data.edit_bones:
        bone.use_connect = False
    for bone in rig.data.edit_bones:
        bone.head = bone.head - Vector(offset)
        bone.tail = bone.tail - Vector(offset)
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def build():
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    collection = new_collection()
    targets = read_all_targets()

    full = mixed_coordinates(master)
    master.data.calc_loop_triangles()
    body_group = master.vertex_groups["body"].index
    in_body = np.array([any(g.group == body_group and g.weight > 0 for g in v.groups) for v in master.data.vertices])
    surface_triangles = [list(t.vertices) for t in master.data.loop_triangles if all(in_body[i] for i in t.vertices)]
    surface_weights = group_weights(master)

    physiques = {
        (s, f): full + physique_delta(targets, s, f) for s in HEIGHT_STEPS for f in HEIGHT_STEPS
    }
    ordinary = physiques[(3, 3)]
    offset = np.array((0.0, 0.0, ordinary[in_body][:, 2].min()))
    faces = {name: sum(amount * targets[unit] for unit, amount in units.items()) for name, units in FACES.items()}
    rig = make_rig(collection, offset)

    # ---------- garments, worked out first because the skin under them is thrown away
    garments = {}
    for name, sources, ratio, gap in (
        ("Shorts", ["Fighter.shorts"], 0.16, 0.007),
        ("Wraps", ["Fighter.wrap.black", "Fighter.wrap.cream"], 0.055, 0.003),
    ):
        parts = []
        for source_name in sources:
            source = bpy.data.objects[source_name]
            part = mesh_object(source_name + ".game", source.data, mixed_coordinates(source), collection)
            if source_name == "Fighter.shorts":
                bm = bmesh.new()
                bm.from_mesh(part.data)
                bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1], context="FACES")
                bm.to_mesh(part.data)
                bm.free()
            decimate(part, ratio)
            # Which wrap a face belongs to, for painting them later.
            colour = part.data.attributes.get("Colour")
            if colour:
                part.data.attributes.remove(colour)
            if len(sources) > 1:
                tag = part.data.attributes.new("side", "INT", "FACE")
                tag.data.foreach_set("value", [sources.index(source_name)] * len(part.data.polygons))
            parts.append(part)
        if len(parts) > 1:
            select_only(parts[0])
            for part in parts[1:]:
                part.select_set(True)
            bpy.ops.object.join()
        garment = parts[0]
        garment.name = garment.data.name = name
        points = vertex_positions(garment)
        surface_map = make_surface_map(points, full, surface_triangles, {})
        shapes = {}
        for key, positions in physiques.items():
            moved = points + smooth_field(garment.data, carry(surface_map, positions - full), 12)
            if name == "Shorts" and key in CORNER_RECIPES:
                moved = fit_close(garment.data, moved, positions, surface_triangles, offset[2])
            shapes[key] = keep_outside(moved, positions, surface_triangles, gap)
        weights = smooth_weights(garment.data, carry_weights(surface_map, surface_weights), 10 if name == "Shorts" else 2)
        if name == "Wraps":
            weights = bind_wrists(points - offset, weights, rig, has_fingers=False)
        if name == "Shorts":
            # They end above the knee, so they follow the thigh. Bending with the shin lets the thigh through.
            for row in weights:
                for side in ("Left", "Right"):
                    shin = row.pop(f"mixamorig:{side}Leg", 0)
                    if shin:
                        row[f"mixamorig:{side}UpLeg"] = row.get(f"mixamorig:{side}UpLeg", 0) + shin
        if name == "Shorts":
            weights = soften_hips(garment.data, points - offset, weights)
        set_weights(garment, weights)
        garments[name] = (garment, shapes)

    # ---------- body
    body = mesh_object("Body", master.data, full, collection)
    delete_vertices(body, np.flatnonzero(~in_body))
    head = [
        sum(w for name, w in weights.items() if name.endswith(("Head", "Neck"))) > 0.4
        for weights, inside in zip(surface_weights, in_body) if inside
    ]
    decimate(body, 0.5, keep=head)

    hidden = {
        "Shorts": find_hidden_skin(body, garments["Shorts"][1][(3, 3)], garments["Shorts"][0], 0.03, hem_margin=0.11),
        "Wraps": find_hidden_skin(body, garments["Wraps"][1][(3, 3)], garments["Wraps"][0], 0.014),
    }

    points = vertex_positions(body)
    exact = {int(i): full[i] for i in np.flatnonzero(in_body)}
    surface_map = make_surface_map(points, full, surface_triangles, exact)
    basis = carry(surface_map, ordinary) - offset
    weights = smooth_weights(body.data, carry_weights(surface_map, surface_weights), 5, fixed=("Hand", "Head", "Foot", "Toe"))
    weights = soften_armpits(body.data, points - offset, weights, rig)
    weights = sharpen_hinges(points - offset, weights, rig)
    bind_upper_arms(points - offset, weights, rig)
    weights = bind_wrists(points - offset, weights, rig, has_fingers=True)
    set_weights(body, soften_hips(body.data, points - offset, weights))
    # The skin under a garment stays, so that it can be taken off. The export leaves it out.
    for garment_name, faces_under in hidden.items():
        mark_hidden_skin(body, "under " + garment_name, faces_under)
    shapes = {
        f"physique_s{s}_f{f}": carry(surface_map, physiques[(s, f)]) - offset
        for s, f in physiques if (s, f) != (3, 3)
    }
    for (s, f), recipe in CORNER_RECIPES.items():
        key = f"physique_s{s}_f{f}"
        shapes[key] = point_elbows(body.data, shapes[key], rig, recipe.get("elbow", 0.0))
        if recipe.get("untrained"):
            shapes[key] = soften_untrained(body.data, shapes[key], weights, rig)
        shorts, shorts_shapes = garments["Shorts"]
        cloth = shorts_shapes[(s, f)] - offset
        limits = waist_limits(shapes[key], recipe["gut"])
        covered = below_waistband(shorts, cloth, shapes[key])
        shapes[key] = press_in(body.data, shapes[key], limits, covered, 0.004)
        cloth = press_in(shorts.data, cloth, limits, np.abs(cloth[:, 0]) < 0.3, 0.0)
        if recipe.get("snug_waist"):
            cloth = snug_waistband(shorts.data, cloth, physiques[(s, f)] - offset, surface_triangles, limits)
        shorts_shapes[(s, f)] = cloth + offset
        shapes[key] = tuck_under(body.data, shapes[key], cloth, [list(p.vertices) for p in shorts.data.polygons], covered)
    for name, delta in faces.items():
        shapes[f"face_{name}"] = basis + carry(surface_map, delta)
    for attribute in [a.name for a in body.data.attributes if a.name == "Shaved"]:
        body.data.attributes.remove(body.data.attributes[attribute])
    head_shares = np.array([row.get("mixamorig:Head", 0) for row in weights])
    for (s, f), recipe in CORNER_RECIPES.items():
        key = f"physique_s{s}_f{f}"
        shapes[key] = enlarge_head(shapes[key], head_shares, rig, recipe.get("head_growth", 0.0))
    # Keep each expression's movement relative to the new resting face.
    jaw_offset = smooth_jaw(body.data, basis) - basis
    add_shapes(body, basis + jaw_offset, {name: points + jaw_offset for name, points in shapes.items()})
    attach_to_rig(body, rig)

    for name, (garment, garment_shapes) in garments.items():
        add_shapes(
            garment,
            garment_shapes[(3, 3)] - offset,
            {f"physique_s{s}_f{f}": garment_shapes[(s, f)] - offset for s, f in garment_shapes if (s, f) != (3, 3)},
        )
        attach_to_rig(garment, rig)

    # ---------- eyes and hair, the same for every physique
    source = bpy.data.objects["Human.low-poly"]
    eyes = mesh_object("Eyes", source.data, mixed_coordinates(source) - offset, collection)
    select_only(eyes)
    subdivision = eyes.modifiers.new("Smooth", "SUBSURF")
    subdivision.levels = 1
    bpy.ops.object.modifier_apply(modifier=subdivision.name)
    set_weights(eyes, [{"mixamorig:Head": 1.0}] * len(eyes.data.vertices))
    for part in (eyes, make_hair(collection, offset)):
        points = vertex_positions(part)
        grown = {f"physique_s{s}_f{f}": enlarge_head(points, np.ones(len(points)), rig, recipe["head_growth"])
                 for (s, f), recipe in CORNER_RECIPES.items() if recipe.get("head_growth")}
        add_shapes(part, points, grown)
        attach_to_rig(part, rig)

    bpy.context.scene["fighter_offset"] = float(offset[2])
    return {
        obj.name: (len(obj.data.vertices), triangles(obj.data))
        for obj in collection.objects if obj.type == "MESH"
    }


# Skin that a garment covers well away from its openings, and so can never be seen.
def find_hidden_skin(body, garment_points, garment, margin, hem_margin=None):
    bm = bmesh.new()
    bm.from_mesh(garment.data)
    border = [v.index for v in bm.verts if v.is_boundary]
    polygons = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    tree = BVHTree.FromPolygons([Vector(p) for p in garment_points], polygons)
    kd = KDTree(len(border))
    for order, index in enumerate(border):
        kd.insert(Vector(garment_points[index]), order)
    kd.balance()
    # The lower hem is cut ragged by the picture, further up than the mesh ends.
    middle = (garment_points[:, 2].min() + garment_points[:, 2].max()) / 2
    hem = [i for i in border if garment_points[i][2] < middle]
    hem_tree = KDTree(max(len(hem), 1))
    for order, index in enumerate(hem):
        hem_tree.insert(Vector(garment_points[index]), order)
    hem_tree.balance()
    body.data.update()
    normals = [v.normal.copy() for v in body.data.vertices]
    covered = []
    for vertex, normal in zip(body.data.vertices, normals):
        hit = tree.ray_cast(vertex.co - normal * 0.004, normal, 0.05)[0]
        clear_of_hem = hem_margin is None or kd_distance(hem_tree, vertex.co) > hem_margin
        covered.append(hit is not None and kd.find(vertex.co)[2] > margin and clear_of_hem)
    return {p.index for p in body.data.polygons if all(covered[i] for i in p.vertices)}


def kd_distance(tree, point):
    distance = tree.find(point)[2]
    return math.inf if distance is None else distance


# Puts in a group of its own every point that has nothing but hidden skin around it.
def mark_hidden_skin(body, group_name, hidden_faces):
    seen = {i for polygon in body.data.polygons if polygon.index not in hidden_faces for i in polygon.vertices}
    unseen = [i for i in range(len(body.data.vertices)) if i not in seen]
    body.vertex_groups.new(name=group_name).add(unseen, 1.0, "REPLACE")


result = build()

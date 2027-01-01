# Turns Biker, who was made for Gambit-Combat.blend, into a finished model for the fighters file. His body and
# kit are used as they are, at the height the other finished models have. Only his skeleton is changed: that
# file's fighters have more bones than the shared movements know, so the extra ones are folded into their
# neighbours. Each piece of his kit keeps its switch, which is now a property of his skeleton.
# It writes Biker.blend in Gambit-Blender, for put_finished_models_in.py to take him from; that file can be
# deleted afterwards. It runs in a Blender of its own, started from the project folder:
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\blender-fighter\build_biker.py
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from build_finished_model import ART, GAME_HEIGHT, animate, build_rig, count_triangles, read_places, read_template

SOURCE = os.path.join(ART, "reference", "biker", "biker.blend")
PARTS = ("Biker body", "Biker head", "Biker hair", "Biker ear tunnels", "Biker hand wraps", "Biker pants", "Biker boots")
# The pieces that come off, by the name of their switch.
REMOVABLE = {
    "Hair": "Biker hair", "Ear tunnels": "Biker ear tunnels", "Hand wraps": "Biker hand wraps",
    "Pants": "Biker pants", "Boots": "Biker boots",
}
# What a worn piece does to another part: the modifier that hides what it covers, or the shape it needs.
COVERED = (
    ("Biker body", "Under wraps", "Hand wraps"), ("Biker body", "Under pants", "Pants"),
    ("Biker body", "Under boots", "Boots"), ("Biker head", "Lobe holes", "Ear tunnels"),
    ("Biker pants", "Inside boots", "Boots"),
)
RESHAPED = (("Biker head", "Stretched lobes", "Ear tunnels"), ("Biker pants", "Tucked into boots", "Boots"))

# The shared skeleton's bones, each with the bones of Biker's that become it. The first says where it starts.
MIDDLE = {
    "Hips": ("pelvis", "spine_01"), "Spine": ("spine_02",), "Spine1": ("spine_03",), "Spine2": ("spine_04", "spine_05"),
    "Neck": ("neck_01", "neck_02"), "Head": ("head",),
}
LIMBS = {
    "UpLeg": ("thigh", "thigh_twist_01", "thigh_twist_02"), "Leg": ("calf", "calf_twist_01", "calf_twist_02"),
    "Foot": ("foot",), "ToeBase": ("ball",), "Shoulder": ("clavicle",),
    "Arm": ("upperarm", "upperarm_twist_01", "upperarm_twist_02"),
    "ForeArm": ("lowerarm", "lowerarm_twist_01", "lowerarm_twist_02"), "Hand": ("hand",),
}
FINGERS = ("Thumb", "Index", "Middle", "Ring", "Pinky")
# Neighbouring points under his arms followed different bones so sharply that raising an arm tore the skin.
# How far round the shoulder their pulls are evened out, in metres, and how many times.
SHOULDER_REACH, SHOULDER_ROUNDS = 0.18, 120


def bring_in():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(SOURCE) as (_there, here):
        here.objects = ["Rig | Biker", *PARTS]
    skeleton, *parts = here.objects
    for obj in here.objects:
        bpy.context.scene.collection.objects.link(obj)
    return skeleton, {part.name: part for part in parts}


def resize(skeleton, parts):
    """Stands him as tall as the other fighters, to the crown of the skull, with his hips over the middle."""
    soles = read_places(parts["Biker boots"])[:, 2].min()
    crown = read_places(parts["Biker head"])[:, 2].max()
    size = GAME_HEIGHT / (crown - soles)
    hips = skeleton.data.bones["pelvis"].head_local.y
    change = Matrix.Scale(size, 4) @ Matrix.Translation((0, -hips, -soles))
    for part in parts.values():
        part.data.transform(change, shape_keys=True)
    return {bone.name: change @ bone.head_local for bone in skeleton.data.bones}


def read_joints(places):
    """Where the shared skeleton's bones go in him, as build_rig asks for them."""
    middle_ends = ("spine_02", "spine_03", "spine_04", "neck_01", "head")
    starts = [places[names[0]] for names in MIDDLE.values()]
    ends = [places[name] for name in middle_ends]
    ends.append(starts[-1].copy())
    ends[-1].z = GAME_HEIGHT
    limb_ends = {
        "UpLeg": "calf_l", "Leg": "foot_l", "Foot": "ball_l", "Shoulder": "upperarm_l", "Arm": "lowerarm_l",
        "ForeArm": "hand_l", "Hand": "middle_01_l",
    }
    limbs = {
        limb: (places[names[0] + "_l"], places[limb_ends[limb]])
        for limb, names in LIMBS.items() if limb in limb_ends
    }
    toes = places["ball_l"]
    limbs["ToeBase"] = (toes, (toes.x, toes.y - 0.075, toes.z - 0.01))
    fingers = {}
    for finger in FINGERS:
        joints = [places[f"{finger.lower()}_0{number}_l"] for number in (1, 2, 3)]
        fingers[finger] = (*joints, joints[2] + (joints[2] - joints[1]) * 0.9)
    return {
        "centring": 0, "middle_bones": dict(zip(MIDDLE, zip(starts, ends))), "left_bones": limbs, "left_fingers": fingers,
    }


def follow_shared_bones(part):
    """Gives each shared bone the pull of the bones it stands for."""
    shared = {"mixamorig:" + name: names for name, names in MIDDLE.items()}
    for side, ending in (("Left", "_l"), ("Right", "_r")):
        for limb, names in LIMBS.items():
            shared[f"mixamorig:{side}{limb}"] = tuple(name + ending for name in names)
        for finger in FINGERS:
            for number in (1, 2, 3):
                shared[f"mixamorig:{side}Hand{finger}{number}"] = (f"{finger.lower()}_0{number}{ending}",)
    becomes = {old: new for new, names in shared.items() for old in names}
    old_names = {group.index: group.name for group in part.vertex_groups}
    pulls = {}
    for vertex in part.data.vertices:
        for pull in vertex.groups:
            new = becomes.get(old_names[pull.group])
            if new and pull.weight > 0:
                amounts = pulls.setdefault(new, {})
                amounts[vertex.index] = amounts.get(vertex.index, 0) + pull.weight
    for name in old_names.values():
        if name in becomes:
            part.vertex_groups.remove(part.vertex_groups[name])
    for new, amounts in pulls.items():
        group = part.vertex_groups.new(name=new)
        for vertex, amount in amounts.items():
            group.add((vertex,), amount, "REPLACE")
    loose = len(part.data.vertices) - len(set().union(*pulls.values()))
    if loose:
        raise RuntimeError(f"{loose} points of {part.name} follow no bone")


def soften_shoulders(body, rig):
    """Lets the skin under the arms stretch when they go up, where it tore."""
    points = body.data.vertices
    names = [group.name for group in body.vertex_groups if group.name.startswith("mixamorig:")]
    columns = {body.vertex_groups[name].index: number for number, name in enumerate(names)}
    pulls = np.zeros((len(points), len(names)))
    for point in points:
        for pull in point.groups:
            if pull.group in columns:
                pulls[point.index, columns[pull.group]] = pull.weight
    pulls /= pulls.sum(axis=1, keepdims=True)
    places = read_places(body)
    # points doubled along the picture's seams count as one, or the seams would open
    _, spot = np.unique(places.round(5), axis=0, return_inverse=True)
    spot = spot.ravel()
    members = np.bincount(spot)[:, None]
    edges = np.empty(len(body.data.edges) * 2, np.int32)
    body.data.edges.foreach_get("vertices", edges)
    ends = spot[edges.reshape(-1, 2)]
    ends = np.concatenate((ends, ends[:, ::-1]))
    neighbours = np.bincount(ends[:, 0], minlength=len(members))[:, None]

    def gather(values, into):
        return np.stack([np.bincount(into, column, len(members)) for column in values.T], axis=1)

    spots = gather(places, spot) / members
    away = np.min([
        np.linalg.norm(spots - np.array(rig.data.bones[f"mixamorig:{side}Arm"].head_local), axis=1)
        for side in ("Left", "Right")
    ], axis=0)
    share = np.clip((SHOULDER_REACH - away) / (SHOULDER_REACH * 0.4), 0, 1)[:, None]
    pulls = gather(pulls, spot) / members
    for _ in range(SHOULDER_ROUNDS):
        pulls += (gather(pulls[ends[:, 1]], ends[:, 0]) / neighbours - pulls) * share * 0.5
    softened = pulls[spot]
    for index in np.flatnonzero(share[spot, 0] > 0):
        # four bones at most, as the game allows
        kept = np.argsort(softened[index])[-4:]
        total = softened[index, kept].sum()
        for number, name in enumerate(names):
            group = body.vertex_groups[name]
            if number in kept and softened[index, number] > 0.001:
                group.add((int(index),), softened[index, number] / total, "REPLACE")
            else:
                group.remove((int(index),))


def add_switches(rig, parts):
    def drive(owner, path, switch, expression="worn"):
        driver = owner.driver_add(path).driver
        driver.type = "SCRIPTED"
        variable = driver.variables.new()
        variable.name = "worn"
        variable.targets[0].id = rig
        variable.targets[0].data_path = f'["{switch}"]'
        driver.expression = expression

    for switch in ("Hair", "Tattoo", "Ear tunnels", "Hand wraps", "Pants", "Boots"):
        rig[switch] = True
    for switch, name in REMOVABLE.items():
        for path in ("hide_viewport", "hide_render"):
            drive(parts[name], path, switch, "not worn")
    for path in ("show_viewport", "show_render"):
        for name, modifier, switch in COVERED:
            drive(parts[name].modifiers[modifier], path, switch)
        drive(parts["Biker body"].modifiers["No tattoo"], path, "Tattoo", "not worn")
    for name, shape, switch in RESHAPED:
        drive(parts[name].data.shape_keys.key_blocks[shape], "value", switch)


def build_biker():
    if not bpy.app.background:
        raise RuntimeError("Run this in a background Blender: it starts from an empty file")
    template = read_template()
    skeleton, parts = bring_in()
    places = resize(skeleton, parts)
    rig = build_rig(template, read_joints(places), "biker")
    collection = bpy.data.collections["Game fighter"]
    for part in parts.values():
        follow_shared_bones(part)
        part.animation_data_clear()
        part.parent = rig
        part.modifiers["Skin"].object = rig
        for old in list(part.users_collection):
            old.objects.unlink(part)
        collection.objects.link(part)
    bpy.data.objects.remove(skeleton)
    soften_shoulders(parts["Biker body"], rig)
    add_switches(rig, parts)
    parts["Biker body"].name = "Body"
    animate(rig)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, "Biker.blend"), compress=True)
    print("BUILT biker triangles", sum(count_triangles(part) for part in parts.values()))


build_biker()

# Gives the build of strength 1 and fitness 5 Blaze's body shape: how wide and deep Blaze's trunk is at each
# height, and how thick their arms and shins are along each bone, are measured, and that build's shape is
# scaled smoothly to match. Everything worn moves with it. Faces, hair, clothes and the skeleton stay the game
# fighter's own, and so do hips and thighs, which Blaze's shorts hide on theirs.
# Run it inside the fighters file, then save. It needs Blaze's model standing on the shared skeleton, kept in
# Gambit-Blender's reference/blaze.
import os

import bpy
import numpy as np
from mathutils.kdtree import KDTree

KEY = "physique_s1_f5"
TRUNK_BONES = ("Hips", "Spine", "Spine1", "Spine2", "LeftShoulder", "RightShoulder")
LIMB_BONES = ("LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftLeg", "RightLeg")
# Metres above the floor: the trunk is measured from the waist to the armpits and a little over.
WAIST, CHEST = 1.04, 1.46
# The part of each limb that shows bare on Blaze, as shares of the way along the bone.
BARE = {"Arm": (0.15, 1.0), "ForeArm": (0.0, 0.55), "Leg": (0.25, 0.9)}
# The most a measure may be changed by.
SMALLEST, LARGEST = 0.86, 1.18


def read_weights(obj, places):
    """Each point's share of each bone, and of the trunk as a whole."""
    names = [group.name.split(":")[-1] for group in obj.vertex_groups]
    shares = {bone: np.zeros(len(places)) for bone in (*LIMB_BONES, "trunk")}
    for index, vertex in enumerate(obj.data.vertices):
        bones = [(names[g.group], g.weight) for g in vertex.groups if obj.vertex_groups[g.group].name.startswith("mixamorig:")]
        total = sum(weight for _bone, weight in bones) or 1
        for bone, weight in bones:
            if bone in TRUNK_BONES:
                shares["trunk"][index] += weight / total
            elif bone in shares:
                shares[bone][index] += weight / total
    return shares


def read_blaze():
    """Blaze's points and bone weights, standing as the game fighter's skeleton does."""
    source = os.path.join(bpy.path.abspath("//"), "reference", "blaze", "blaze_shared_rest.blend")
    with bpy.data.libraries.load(source) as (_there, here):
        here.objects = ["Body"]
    body = here.objects[0]
    places = np.array([vertex.co for vertex in body.data.vertices])
    shares = read_weights(body, places)
    mesh = body.data
    materials = list(mesh.materials)
    pictures = [n.image for m in materials for n in m.node_tree.nodes if n.type == "TEX_IMAGE"]
    rig = body.parent
    bpy.data.objects.remove(body)
    bpy.data.meshes.remove(mesh)
    if rig:
        armature = rig.data
        bpy.data.objects.remove(rig)
        bpy.data.armatures.remove(armature)
    for material in materials:
        bpy.data.materials.remove(material)
    for picture in pictures:
        if not picture.users:
            bpy.data.images.remove(picture)
    return places, shares


def read_coordinates(key):
    places = np.empty(len(key.data) * 3, np.float32)
    key.data.foreach_get("co", places)
    return places.reshape(-1, 3).astype(float)


def even_out(values, rounds=3):
    for _ in range(rounds):
        values = np.convolve(np.pad(values, 1, mode="edge"), (0.25, 0.5, 0.25), mode="valid")
    return values


def measure_trunk(places, shares):
    """Half the width, the front and the back of the trunk, at steps up from the waist."""
    chosen = places[shares["trunk"] > 0.6]
    heights = np.linspace(WAIST, CHEST, 15)
    measures = []
    for height in heights:
        slab = chosen[np.abs(chosen[:, 2] - height) < 0.025]
        measures.append((np.percentile(np.abs(slab[:, 0]), 98), np.percentile(slab[:, 1], 2), np.percentile(slab[:, 1], 98)))
    return heights, np.array(measures)


def measure_limb(places, shares, head, tail, low, high):
    """How far the skin stands from the bone, at steps along the bare part of it, and each point's own place."""
    axis = tail - head
    along = (places - head) @ axis / (axis @ axis)
    out = places - head - along[:, None] * axis
    distance = np.linalg.norm(out, axis=1)
    steps = np.linspace(low, high, 9)
    radii = np.array([
        np.median(distance[(shares > 0.6) & (np.abs(along - step) < 0.09) & (distance < 0.14)]) for step in steps
    ])
    return steps, radii, along, out


def measure_move(body, rig, blaze):
    """How far to move each point of the build's shape."""
    places = read_coordinates(body.data.shape_keys.key_blocks[KEY])
    shares = read_weights(body, places)
    moves = np.zeros_like(places)

    heights, mine = measure_trunk(places, shares)
    _heights, theirs = measure_trunk(*blaze)
    width = even_out(np.clip(theirs[:, 0] / mine[:, 0], SMALLEST, LARGEST))
    depth = even_out(np.clip((theirs[:, 2] - theirs[:, 1]) / (mine[:, 2] - mine[:, 1]), SMALLEST, LARGEST))
    middle = even_out((mine[:, 1] + mine[:, 2]) / 2)
    z = places[:, 2]
    # eases out above the chest and below the waist
    height_share = np.clip((z - WAIST + 0.1) / 0.1, 0, 1) * np.clip((CHEST + 0.09 - z) / 0.09, 0, 1)
    amount = shares["trunk"] * height_share
    moves[:, 0] = places[:, 0] * (np.interp(z, heights, width) - 1) * amount
    moves[:, 1] = (places[:, 1] - np.interp(z, heights, middle)) * (np.interp(z, heights, depth) - 1) * amount

    for bone in LIMB_BONES:
        kind = bone.removeprefix("Left").removeprefix("Right")
        low, high = BARE[kind]
        joint = rig.data.bones["mixamorig:" + bone]
        head, tail = np.array(joint.head_local), np.array(joint.tail_local)
        steps, radii, along, out = measure_limb(places, shares[bone], head, tail, low, high)
        _steps, their_radii, _along, _out = measure_limb(*[blaze[0], blaze[1][bone]], head, tail, low, high)
        ratio = even_out(np.clip(their_radii / radii, SMALLEST, LARGEST), 2)
        # no step at the joints or where the hands begin
        ends = np.clip((along + 0.05) / 0.2, 0, 1) * np.clip((1.05 - along) / 0.2, 0, 1)
        if kind == "Arm":
            ends = np.clip((along + 0.2) / 0.35, 0, 1) * np.clip((1.2 - along) / 0.2, 0, 1)
        if kind == "ForeArm":
            ends = np.clip((along + 0.2) / 0.2, 0, 1) * np.clip((0.8 - along) / 0.25, 0, 1)
        moves += out * ((np.interp(along, steps, ratio) - 1) * ends * shares[bone])[:, None]

    for name, values in (("trunk width", width), ("trunk depth", depth)):
        print("Shaped", name, "from", round(float(values.min()), 2), "to", round(float(values.max()), 2))
    return places, moves


def move_shape(obj, places, moves):
    key = obj.data.shape_keys.key_blocks[KEY]
    key.data.foreach_set("co", (places + moves).astype(np.float32).ravel())
    obj.data.update()


def carry(obj, tree, body_moves):
    """Moves something worn as the skin under it moved."""
    places = read_coordinates(obj.data.shape_keys.key_blocks[KEY])
    moves = np.zeros_like(places)
    for index, place in enumerate(places):
        near = tree.find_n(place.tolist(), 6)
        weights = np.array([1 / (distance + 0.008) ** 2 for _co, _index, distance in near])
        moves[index] = weights @ body_moves[[i for _co, i, _distance in near]] / weights.sum()
    move_shape(obj, places, moves)


def shape_like_blaze():
    fighter = bpy.data.collections["Game fighter"].objects
    body, rig = fighter["Body"], fighter["FighterRig"]
    places, moves = measure_move(body, rig, read_blaze())
    tree = KDTree(len(places))
    for index, place in enumerate(places):
        tree.insert(place.tolist(), index)
    tree.balance()
    move_shape(body, places, moves)
    for obj in (*fighter, *bpy.data.collections["Fighter looks"].objects):
        keys = obj.type == "MESH" and obj != body and obj.data.shape_keys
        if keys and KEY in obj.data.shape_keys.key_blocks:
            carry(obj, tree, moves)
    lengths = np.linalg.norm(moves, axis=1)
    moved = lengths[lengths > 0.001]
    print(f"Shaped {len(moved)} points, {moved.mean() * 1000:.0f} mm on average, {lengths.max() * 1000:.0f} mm at most")


shape_like_blaze()

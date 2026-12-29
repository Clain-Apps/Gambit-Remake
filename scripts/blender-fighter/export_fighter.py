# Writes the game fighter to fighter.glb, and a manifest of the facts the game needs to play it. Run
# last, with the namespaces of build_game_fighter.py and animate_fighter.py passed in as `build` and
# `animate`.
import json
import os

import bmesh
import bpy

REPO = r"F:\Repos\Active Repos\Gambit-Remake"
OUTPUT = os.path.join(REPO, "public", "fighter-model")
FPS = animate["FRAMES_PER_SECOND"]

collection = bpy.data.collections[build["COLLECTION"]]
rig = collection.objects["FighterRig"]
body = collection.objects["Body"]


def pose_at(name, seconds):
    action = bpy.data.actions["fighter." + name]
    data = rig.animation_data_create()
    data.action = action
    data.action_slot = action.slots[0]
    bpy.context.scene.frame_set(round(seconds * FPS))
    bpy.context.view_layer.update()


# Positions are [left, up, forwards] in metres, which is x, y, z once the model is loaded by the game.
def joint(name, tail=False):
    bone = rig.pose.bones["mixamorig:" + name]
    spot = bone.tail if tail else bone.head
    return [round(spot.x, 3), round(spot.z, 3), round(-spot.y, 3)]


def manifest():
    contacts = {}
    for name, bone in (("punch", "LeftHandMiddle1"), ("kick", "RightToeBase")):
        seconds = animate["ANIMATIONS"][name][2]
        pose_at(name, seconds)
        contacts[name] = {"atSeconds": seconds, "point": joint(bone)}
    pose_at("guard", 0)
    head = joint("Head")
    animations = {
        name: {"seconds": motion[1], "loops": loops, "contactSeconds": contact}
        for name, (motion, loops, contact) in animate["ANIMATIONS"].items()
    }
    # Metres of floor passing under a planted foot in each second, to match playing speed to movement.
    animations["walk"]["metresPerSecond"] = round(animate["WALK_SPEED"], 2)
    animations["hurt-walk"]["metresPerSecond"] = round(animate["HURT_WALK_SPEED"], 2)
    animations["run"]["metresPerSecond"] = round(animate["RUN_SPEED"], 2)
    animations["back-away"]["metresPerSecond"] = round(0.26 / (0.6 * 0.8), 2)
    points = build["vertex_positions"](body)
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    return {
        "model": "fighter.glb",
        "heightMetres": round(float(points[:, 2].max()), 3),
        "clipPrefix": "fighter.",
        "animations": animations,
        "contacts": contacts,
        "jawInGuard": [head[0], round(head[1] + 0.02, 3), round(head[2] + 0.07, 3)],
        "physiqueMorphs": "physique_s{1,3,5}_f{1,3,5}; physique_s3_f3 is the base shape",
        "faceMorphs": ["face_" + name for name in build["FACES"]],
        "extraTextures": {
            "softNormal": "skin-normal-soft.webp",
            "bruises": "skin-bruises.webp",
            "assault": "skin-assault.webp",
            "sweat": "skin-sweat.webp",
        },
    }


# A copy of the body without the skin that the shorts and wraps cover, which the game never shows.
def without_hidden_skin():
    groups = {body.vertex_groups[name].index for name in ("under Shorts", "under Wraps")}
    mesh = body.data.copy()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    weights = bm.verts.layers.deform.active
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if groups & set(v[weights].keys())], context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def export():
    scene = bpy.context.scene
    scene.render.fps = FPS
    bpy.ops.object.select_all(action="DESELECT")
    for obj in collection.objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()

    # Only the fighter's own actions belong in the file. Each goes on a muted track of its own.
    data = rig.animation_data_create()
    data.action = None
    for track in list(data.nla_tracks):
        data.nla_tracks.remove(track)
    for name in animate["ANIMATIONS"]:
        action = bpy.data.actions["fighter." + name]
        track = data.nla_tracks.new()
        track.name = action.name
        strip = track.strips.new(action.name, 0, action)
        strip.action_slot = action.slots[0]
        track.mute = True

    path = os.path.join(OUTPUT, "fighter.glb")
    whole_body = body.data
    body.data = without_hidden_skin()
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_image_format="WEBP",
        export_image_quality=88,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        # Keeps channels that stay still through a clip, such as clenched fingers, which are not the rest pose.
        export_optimize_animation_keep_anim_armature=True,
        export_def_bones=False,
        export_morph=True,
        export_morph_normal=True,
        export_morph_animation=False,
        export_try_sparse_sk=True,
        export_skins=True,
        export_influence_nb=4,
        export_meshopt_compression_enable=True,
    )
    stripped = body.data
    body.data = whole_body
    bpy.data.meshes.remove(stripped)
    for track in list(data.nla_tracks):
        data.nla_tracks.remove(track)
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    with open(os.path.join(OUTPUT, "fighter-manifest.json"), "w", newline="\n") as file:
        json.dump(manifest(), file, indent=2)
        file.write("\n")
    return os.path.getsize(path)


exported_bytes = export()

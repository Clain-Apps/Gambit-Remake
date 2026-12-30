# Writes the game fighter to fighter.glb, and a manifest of the facts the game needs to play it. Run by
# make_fighter.py or publish_fighter.py, with the namespace of animate_fighter.py passed in as `animate`.
import json
import os

import bmesh
import bpy
import numpy as np

REPO = r"F:\Repos\Active Repos\Gambit-Remake"
OUTPUT = os.path.join(REPO, "public", "fighter-model")
FPS = animate["FRAMES_PER_SECOND"]

collection = bpy.data.collections["Game fighter"]
# Laid over the eyes by some expressions. The game shows them only with those.
eye_overlays = [bpy.data.collections["Fighter looks"].objects[name] for name in ("Eyes.Spiral", "Eyes.Red")]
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
    height = max(vertex.co.z for vertex in body.data.vertices)
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    return {
        "model": "fighter.glb",
        "heightMetres": round(height, 3),
        "clipPrefix": "fighter.",
        "animations": animations,
        "contacts": contacts,
        "jawInGuard": [head[0], round(head[1] + 0.02, 3), round(head[2] + 0.07, 3)],
        "physiqueMorphs": "physique_s{1,3,5}_f{1,3,5}; physique_s3_f3 is the base shape",
        "faceMorphs": [key.name for key in body.data.shape_keys.key_blocks if key.name.startswith("face_")],
        "extraTextures": {
            "softNormal": "skin-normal-soft.webp",
            "bruises": "skin-bruises.webp",
            "assault": "skin-assault.webp",
            "sweat": "skin-sweat.webp",
        },
    }


# The body and wraps as the game gets them, made on copies. Shaping done by hand is in shape keys of its own,
# which the game would turn off, so it is made part of every shape. The skin that the shorts and wraps cover,
# which the game never shows, is left out.
def as_exported(obj):
    whole = obj.data
    mesh = obj.data = whole.copy()
    # The copy goes into the file under the mesh's own name.
    name = whole.name
    whole.name, mesh.name = name + " in Blender", name
    if mesh.shape_keys:
        keys = mesh.shape_keys.key_blocks

        def read(key):
            values = np.empty(len(key.data) * 3, np.float32)
            key.data.foreach_get("co", values)
            return values

        by_hand = [k for k in keys[1:] if not k.name.startswith(("physique_", "face_"))]
        added = sum((k.value * (read(k) - read(k.relative_key)) for k in by_hand), 0)
        for key in by_hand:
            obj.shape_key_remove(key)
        for key in mesh.shape_keys.key_blocks:
            key.data.foreach_set("co", read(key) + added)
        mesh.vertices.foreach_set("co", read(mesh.shape_keys.key_blocks[0]))
    if obj == body:
        # Only attributes whose names start with "_" go in the file, and the game reads one: where the face is,
        # which some expressions colour.
        for private in [a.name for a in mesh.attributes if a.name.startswith("_")]:
            mesh.attributes.remove(mesh.attributes[private])
        flush = mesh.attributes["Face flush"]
        values = np.empty(len(flush.data), np.float32)
        flush.data.foreach_get("value", values)
        mesh.attributes.new("_FACEFLUSH", "FLOAT", "POINT").data.foreach_set("value", values)
        groups = {obj.vertex_groups[name].index for name in ("under Shorts", "under Wraps")}
        bm = bmesh.new()
        bm.from_mesh(mesh, use_shape_key=True, shape_key_index=0)
        weights = bm.verts.layers.deform.active
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if groups & set(v[weights].keys())], context="VERTS")
        bm.to_mesh(mesh)
        bm.free()
    return whole


# The skin in Blender is shaded by fitness, which the export cannot read. The game gets the plain pictures.
def plain_skin():
    shaded = bpy.data.materials["Skin"]
    shaded.name = "Skin shaded"
    plain = bpy.data.materials.new("Skin")
    plain.use_nodes = True
    plain.use_backface_culling = True
    tree = plain.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.5
    colour, relief = tree.nodes.new("ShaderNodeTexImage"), tree.nodes.new("ShaderNodeTexImage")
    colour.image = bpy.data.images["skin_colour"]
    relief.image = bpy.data.images["skin_normal_toned"]
    bump = tree.nodes.new("ShaderNodeNormalMap")
    tree.links.new(colour.outputs["Color"], shader.inputs["Base Color"])
    tree.links.new(relief.outputs["Color"], bump.inputs["Color"])
    tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    body.data.materials[0] = plain
    return shaded, plain


def export():
    scene = bpy.context.scene
    scene.render.fps = FPS
    bpy.ops.object.select_all(action="DESELECT")
    for obj in eye_overlays:
        obj.hide_set(False)
    for obj in (*collection.objects, *eye_overlays):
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
    shaped = [obj for obj in (*collection.objects, *eye_overlays) if obj.type == "MESH" and obj.data.shape_keys]
    wholes = {obj: as_exported(obj) for obj in shaped}
    shaded, plain = plain_skin()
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
        export_attributes=True,
        export_influence_nb=4,
        export_meshopt_compression_enable=True,
    )
    for obj, whole in wholes.items():
        copy = obj.data
        obj.data = whole
        bpy.data.meshes.remove(copy)
        whole.name = whole.name.removesuffix(" in Blender")
    for obj in eye_overlays:
        obj.hide_set(True)
    bpy.data.materials.remove(plain)
    shaded.name = "Skin"
    for track in list(data.nla_tracks):
        data.nla_tracks.remove(track)
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    with open(os.path.join(OUTPUT, "fighter-manifest.json"), "w", newline="\n") as file:
        json.dump(manifest(), file, indent=2)
        file.write("\n")
    return os.path.getsize(path)


exported_bytes = export()

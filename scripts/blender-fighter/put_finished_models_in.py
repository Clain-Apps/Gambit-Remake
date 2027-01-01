# Puts the finished models into the fighters file beside the others, each with its own meshes, skeleton and
# animations, from the .blend that build_finished_model.py (or build_biker.py) writes for it. Run it inside the
# fighters file, again after a build, then save. It replaces any copy already there. In a background Blender,
# names after "--" put in only those.
import os
import sys

import bpy

# Each one's name in the fighters file, the name of its skeleton there, the start of its animations' names,
# and the file it comes from.
FINISHED_MODELS = (
    ("Blaze", "BlazeRig", "blaze.", "Blaze.blend"),
    ("Moth Meshy", "Moth Meshy Rig", "moth-meshy.", "Moth Meshy.blend"),
    ("Biker", "Biker Rig", "biker.", "Biker.blend"),
)


def remove_model(name, prefix):
    collection = bpy.data.collections.get(name)
    found = set(collection.objects) if collection else set()
    # the panel used to bring Blaze in loose, and a save while it was on screen kept that copy
    if bpy.data.objects.get(name):
        found.add(bpy.data.objects[name])
    for obj in found:
        data = obj.data
        materials = list(getattr(data, "materials", ()))
        bpy.data.objects.remove(obj)
        (bpy.data.meshes if isinstance(data, bpy.types.Mesh) else bpy.data.armatures).remove(data)
        for material in materials:
            pictures = [node.image for node in material.node_tree.nodes if node.type == "TEX_IMAGE"]
            bpy.data.materials.remove(material)
            for picture in pictures:
                if not picture.users:
                    bpy.data.images.remove(picture)
    if collection:
        bpy.data.collections.remove(collection)
    for action in [a for a in bpy.data.actions if a.name.startswith(prefix)]:
        bpy.data.actions.remove(action)


def put_model_in(name, rig_name, prefix, file):
    remove_model(name, prefix)
    source = os.path.join(bpy.path.abspath("//"), file)
    with bpy.data.libraries.load(source) as (there, here):
        clips = [clip for clip in there.actions if clip.startswith("fighter.")]
        here.collections = ["Game fighter"]
        here.actions = list(clips)
    collection = here.collections[0]
    collection.name = name
    bpy.context.scene.collection.children.link(collection)
    rig = next(obj for obj in collection.objects if obj.type == "ARMATURE")
    # a model in one piece has only a body; the other pieces of one that is not have names of their own
    pieces = [obj for obj in collection.objects if obj.type == "MESH"]
    body = next(obj for obj in pieces if obj.name.split(".")[0] == "Body")
    # everything gets a name of its own, since the game fighter's parts have these ones already
    rig.name, rig.data.name = rig_name, name + ".rig"
    body.name = body.data.name = name
    body.data.materials[0].name = name + " skin"
    rig.animation_data_clear()
    for clip, action in zip(clips, here.actions):
        action.name = prefix + clip.removeprefix("fighter.")
        action.use_fake_user = True
    for obj in (rig, *pieces):
        obj.hide_set(True)
    collection.hide_render = True


chosen = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [model[0] for model in FINISHED_MODELS]
for model in FINISHED_MODELS:
    if model[0] in chosen:
        put_model_in(*model)

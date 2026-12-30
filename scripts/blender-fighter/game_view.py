# A scene in the master file that shows only what the game shows: the game fighter, a camera looking
# side-on from low down, two lights, EEVEE and the Standard view transform. Also renders check sheets.
import math

import bpy
from mathutils import Euler, Vector

SCENE = "Fighters"


def make_game_view():
    scene = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
    collection = bpy.data.collections["Game fighter"]
    if collection.name not in scene.collection.children:
        scene.collection.children.link(collection)
    scene.render.engine = "BLENDER_EEVEE"
    # The game casts no shadows. Blender's own fall on the skin in hard, ragged patches, from the lights of
    # the viewport's surroundings as well as from the two below.
    scene.eevee.use_shadows = False
    scene.view_settings.view_transform = "Standard"
    scene.render.film_transparent = False
    scene.render.fps = 30
    world = bpy.data.worlds.get("Game view") or bpy.data.worlds.new("Game view")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.045, 0.04, 0.055, 1)
    background.inputs["Strength"].default_value = 1
    scene.world = world

    def thing(name, data):
        obj = bpy.data.objects.get(name)
        if obj is None:
            obj = bpy.data.objects.new(name, data)
        if obj.name not in scene.collection.objects:
            scene.collection.objects.link(obj)
        return obj

    camera = thing("Game camera", bpy.data.cameras.get("Game camera") or bpy.data.cameras.new("Game camera"))
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 2.3
    camera.location = (-8, 0, 0.95)
    camera.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    scene.camera = camera
    # Two lights: a warm one from above and in front, a cool weak one to lift the shadows.
    for name, colour, energy, turn in (
        ("Game key", (1.0, 0.93, 0.85), 3.2, (50, 0, -55)),
        ("Game fill", (0.62, 0.7, 1.0), 1.1, (70, 0, -140)),
    ):
        light = bpy.data.lights.get(name) or bpy.data.lights.new(name, "SUN")
        light.color, light.energy = colour, energy
        light.angle = math.radians(20)
        # Cast shadows speckle the skin of a model this coarse.
        light.use_shadow = False
        thing(name, light).rotation_euler = Euler([math.radians(a) for a in turn])
    return scene


# Renders copies of the fighter side by side. Each entry gives a shape mix, and optionally an action
# and frame to pose it in.
def render_sheet(path, entries, spacing=0.95, width=1600, height=700, turn=0.0, per_row=None):
    scene = make_game_view()
    collection = bpy.data.collections["Game fighter"]
    per_row = per_row or len(entries)
    rows = math.ceil(len(entries) / per_row)
    originals = list(collection.objects)
    made = []
    for order, entry in enumerate(entries):
        row, column = divmod(order, per_row)
        rig = collection.objects["FighterRig"].copy()
        rig.data = rig.data.copy()
        scene.collection.objects.link(rig)
        made.append(rig)
        rig.animation_data_clear()
        for bone in rig.pose.bones:
            bone.matrix_basis.identity()
        if entry.get("action"):
            data = rig.animation_data_create()
            action = bpy.data.actions[entry["action"]]
            data.action = action
            data.action_slot = action.slots[0]
        rig.location = (0, -(column - (per_row - 1) / 2) * spacing, (rows - 1 - row) * 2.0)
        rig.rotation_euler = (0, 0, math.radians(turn + entry.get("turn", 0)))
        rig["frame"] = entry.get("frame", 0)
        for obj in originals:
            if obj.type != "MESH":
                continue
            copy = obj.copy()
            copy.data = obj.data.copy()
            scene.collection.objects.link(copy)
            copy.parent = rig
            copy.modifiers["Armature"].object = rig
            made.append(copy)
            if copy.data.shape_keys:
                for key in copy.data.shape_keys.key_blocks[1:]:
                    key.value = entry.get("shapes", {}).get(key.name, 0)
    # Every copy is posed at its own frame, then held there.
    for rig in [o for o in made if o.type == "ARMATURE"]:
        if rig.animation_data and rig.animation_data.action:
            scene.frame_set(int(rig["frame"]))
            bpy.context.window.scene = scene
            bpy.context.view_layer.update()
            poses = {b.name: b.matrix_basis.copy() for b in rig.pose.bones}
            rig.animation_data_clear()
            for bone in rig.pose.bones:
                bone.matrix_basis = poses[bone.name]
    layer = scene.view_layers[0].layer_collection.children["Game fighter"]
    layer.exclude = True
    camera = scene.camera
    camera.data.ortho_scale = max(per_row * spacing, rows * 2.0 * width / height)
    camera.location.z = rows * 1.0 - 0.02
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = path
    previous = bpy.context.window.scene
    bpy.context.window.scene = scene
    bpy.ops.render.render(write_still=True, scene=scene.name)
    bpy.context.window.scene = previous
    layer.exclude = False
    for obj in made:
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if data.users == 0:
            (bpy.data.armatures if isinstance(data, bpy.types.Armature) else bpy.data.meshes).remove(data)
    camera.data.ortho_scale = 2.3
    camera.location.z = 0.95

# Draws the portrait of each saved fighter: head to waist, fists up, facing the camera. It renders from
# "Gambit fighters.blend" at its full quality, which the game's slimmed models cannot show, and never saves
# the file. It runs in a Blender of its own, started from the project folder:
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\blender-fighter\render_portraits.py
# Names after "--" draw only those fighters. A new saved fighter also needs adding to
# src/client/ui/in-game/portraits/portrait-pictures.ts.
import math
import os
import sys

import bpy
from mathutils import Euler, Vector

FOLDER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(FOLDER))
BLEND = os.path.join(os.path.dirname(REPO), "Gambit-Blender", "Gambit fighters.blend")
BLAZE = os.path.join(os.path.dirname(REPO), "Gambit-Blender", "Blaze.blend")
OUTPUT = os.path.join(REPO, "src", "client", "ui", "in-game", "portraits", "fighters")

PIXELS = 768
# What the square picture covers, in metres, and the height of its middle above the floor.
FRAME_METRES = 0.8
MIDDLE_HEIGHT = 1.47
# How far the camera stands, and how far round from straight ahead.
DISTANCE_METRES = 4.0
TURN_DEGREES = 12


def render_portraits():
    if not bpy.app.background:
        raise RuntimeError("Run this in a background Blender: it takes the open file apart")
    sys.path.append(FOLDER)
    sys.dont_write_bytecode = True
    given = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    os.makedirs(OUTPUT, exist_ok=True)

    panel = open_file()
    for fighter in panel.read_fighters():
        name = fighter["name"].lower().replace(" ", "-")
        if given and name not in given:
            continue
        # A fresh copy each time, so that nothing of one fighter stays on the next.
        panel = open_file()
        render_portrait(panel, fighter, os.path.join(OUTPUT, name + ".webp"))
        print("RENDERED", name)
    if not given or "blaze" in given:
        render_blaze(os.path.join(OUTPUT, "blaze.webp"))
        print("RENDERED blaze")


def render_blaze(path):
    """Blaze is not in the fighters file: build_finished_model.py gives them a file of their own."""
    bpy.ops.wm.open_mainfile(filepath=BLAZE, load_ui=False)
    rig = bpy.data.objects["FighterRig"]
    action = bpy.data.actions["fighter.guard"]
    rig.animation_data.action = action
    rig.animation_data.action_slot = action.slots[0]
    bpy.context.scene.frame_set(0)
    photograph(bpy.context.scene, path)


def open_file():
    """A fresh copy of the file, with the Gambit panel loaded."""
    bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False)
    panel = sys.modules.get("gambit_panel")
    if panel is None:
        import gambit_panel as panel

        panel.register()
    bpy.context.window.scene = bpy.data.scenes["Fighters"]
    return panel


def render_portrait(panel, fighter, path):
    scene = bpy.context.scene
    scene.gambit_expression = "neutral"
    scene.gambit_strength = scene.gambit_fitness = 3
    bpy.ops.gambit.fighter(name=fighter["name"])
    panel.show_action(scene, "guard")
    photograph(scene, path)


def photograph(scene, path):
    stage_camera(scene)
    light_fighter(scene)

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    # Hair is many see-through cards behind one another.
    scene.cycles.transparent_max_bounces = 64
    scene.view_settings.view_transform = "Standard"
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = PIXELS
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 90
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def stage_camera(scene):
    camera = bpy.data.objects.new("Portrait camera", bpy.data.cameras.new("Portrait camera"))
    scene.collection.objects.link(camera)
    camera.data.sensor_width = 36
    camera.data.lens = 36 * DISTANCE_METRES / FRAME_METRES
    # The fighter faces -y.
    turn = math.radians(TURN_DEGREES)
    middle = Vector((0, 0, MIDDLE_HEIGHT))
    camera.location = middle + DISTANCE_METRES * Vector((-math.sin(turn), -math.cos(turn), 0))
    camera.rotation_euler = (math.pi / 2, 0, -turn)
    scene.camera = camera


def light_fighter(scene):
    """A television intro's lights in place of the game's: a warm key, a soft fill and two rims."""
    for obj in scene.objects:
        if obj.type == "LIGHT":
            obj.hide_render = True
    for name, colour, energy, turn in (
        ("Portrait key", (1.0, 0.93, 0.85), 3.4, (48, 0, -32)),
        ("Portrait fill", (0.66, 0.74, 1.0), 0.9, (72, 0, 55)),
        ("Portrait rim left", (0.55, 0.75, 1.0), 3.5, (68, 0, -140)),
        ("Portrait rim right", (1.0, 0.8, 0.6), 3.0, (68, 0, 140)),
    ):
        light = bpy.data.lights.new(name, "SUN")
        light.color, light.energy = colour, energy
        light.angle = math.radians(20)
        obj = bpy.data.objects.new(name, light)
        scene.collection.objects.link(obj)
        obj.rotation_euler = Euler([math.radians(a) for a in turn])


render_portraits()

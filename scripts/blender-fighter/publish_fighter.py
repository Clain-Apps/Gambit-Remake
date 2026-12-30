# Puts the fighters into the game exactly as "Gambit fighters.blend" holds them, without rebuilding it: the
# shared animations, then one model for each saved fighter. It runs in a Blender of its own, started from
# the project folder, so the one you are working in is left alone:
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\blender-fighter\publish_fighter.py
# A new saved fighter also needs their name in blenderFighters, in src/shared-types/game/fighter-look.ts.
import os
import subprocess
import sys

import bpy

FOLDER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(FOLDER))
BLEND = os.path.join(os.path.dirname(REPO), "Gambit-Blender", "Gambit fighters.blend")
OUTPUT = os.path.join(REPO, "public", "fighter-model")


def publish_fighter():
    if not bpy.app.background:
        raise RuntimeError("Run this in a background Blender: it takes the open file apart")
    sys.path.append(FOLDER)
    sys.dont_write_bytecode = True

    def run(script, **given):
        path = os.path.join(FOLDER, script)
        with open(path, encoding="utf-8") as file:
            namespace = dict(given, __file__=path)
            exec(compile(file.read(), path, "exec"), namespace)
        return namespace

    def open_file():
        """A fresh copy of the file, with the Gambit panel loaded and nobody on screen."""
        bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False)
        panel = sys.modules.get("gambit_panel")
        if panel is None:
            import gambit_panel as panel

            panel.register()
        bpy.context.window.scene = bpy.data.scenes["Fighters"]
        return panel

    export = run("export_fighter.py")
    panel = open_file()
    panel.undress()
    os.makedirs(os.path.join(OUTPUT, "fighters"), exist_ok=True)
    export["export_soft_relief"](OUTPUT)
    # Only read for the animations' timing: the actions are already in the file.
    animate = run("animate_fighter.py")
    print("PUBLISHED animations", export["export_animations"](animate, OUTPUT))
    fighters = panel.read_fighters()
    paths = []
    for fighter in fighters:
        panel = open_file()
        name = fighter["name"].lower().replace(" ", "-")
        paths.append(os.path.join(OUTPUT, "fighters", name + ".glb"))
        print("PUBLISHED", name, export["export_fighter"](panel, fighter, paths[-1]))
    subprocess.run(["node", os.path.join(FOLDER, "shrink-fighter-models.mjs"), *paths], check=True, cwd=REPO)


publish_fighter()

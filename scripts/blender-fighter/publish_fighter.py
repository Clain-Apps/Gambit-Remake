# Exports the game fighter as it stands in the open file, without rebuilding it, so that shaping done by hand
# is kept. Run in "Gambit fighters.blend"; it takes off whoever is on screen and does not save the file.
#   exec(open(r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter\publish_fighter.py").read())
import bpy

FOLDER = r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter"


def publish_fighter():
    def run(script, **given):
        path = FOLDER + "\\" + script
        with open(path, encoding="utf-8") as file:
            namespace = dict(given, __file__=path)
            exec(compile(file.read(), path, "exec"), namespace)
        return namespace

    run("gambit_panel.py")["undress"]()
    bpy.context.window.scene = bpy.data.scenes["Fighters"]
    # Only read for the animations' timing: the actions are already in the file.
    animate = run("animate_fighter.py")
    return run("export_fighter.py", animate=animate)["exported_bytes"]


result = publish_fighter()

# The one file to install in Blender (Preferences > Add-ons > Install from Disk). It loads the Gambit
# panel and the backups from this project, so changes to them arrive without installing again.
import importlib
import sys

FOLDER = r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter"
PARTS = ("gambit_panel", "gambit_backups")

bl_info = {"name": "Gambit fighters", "blender": (5, 0, 0), "category": "3D View"}


def load():
    if FOLDER not in sys.path:
        sys.path.append(FOLDER)
    # Blender's own add-ons folder must not get compiled files of the project's.
    sys.dont_write_bytecode = True
    return [importlib.import_module(name) for name in PARTS]


def register():
    for module in load():
        module.register()


def unregister():
    for module in load():
        module.unregister()

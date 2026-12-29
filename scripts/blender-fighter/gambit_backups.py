# Keeps a few backups of the .blend file in a "backups" folder beside it. A save makes one once enough
# has changed since the last backup, however many saves that took, and the oldest are thrown away.
# Each backup is also put online by upload_backup.py.
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

import bpy
import numpy as np

KEPT = 5
# How much has to change before a save is worth a backup.
ENOUGH = 8
# Any change at all is worth one when the last is this old.
OLDEST_HOURS = 24


def folder():
    return os.path.join(bpy.path.abspath("//"), "backups")


def digest(*values):
    made = hashlib.sha1()
    for value in values:
        made.update(value if isinstance(value, bytes) else repr(value).encode())
    return made.hexdigest()


def numbers(collection, attribute, size):
    values = np.empty(len(collection) * size, np.float32)
    collection.foreach_get(attribute, values)
    return values.round(4).tobytes()


def fingerprint():
    """Every thing worth keeping, as name: [weight, digest]."""
    found = {}
    for mesh in bpy.data.meshes:
        found["mesh " + mesh.name] = [4, digest(numbers(mesh.vertices, "co", 3))]
        if mesh.shape_keys:
            for key in mesh.shape_keys.key_blocks:
                found[f"shape {mesh.name} {key.name}"] = [3, digest(numbers(key.data, "co", 3))]
    for action in bpy.data.actions:
        curves = [
            (curve.data_path, curve.array_index, numbers(curve.keyframe_points, "co", 2))
            for layer in action.layers
            for strip in layer.strips
            for bag in strip.channelbags
            for curve in bag.fcurves
        ]
        found["action " + action.name] = [3, digest(curves)]
    for material in bpy.data.materials:
        # The Gambit panel's colours are only a way of looking, not work to keep.
        if material.node_tree and not material.name.startswith("Gambit"):
            nodes = [n.bl_idname for n in material.node_tree.nodes if not n.name.startswith("Gambit")]
            found["material " + material.name] = [2, digest(sorted(nodes))]
    for image in bpy.data.images:
        if image.packed_file:
            found["image " + image.name] = [2, digest(image.packed_file.data)]
    for obj in bpy.data.objects:
        found["object " + obj.name] = [1, digest(obj.type, [round(v, 4) for row in obj.matrix_basis for v in row])]
    fighters = os.path.join(bpy.path.abspath("//"), "fighters.json")
    if os.path.exists(fighters):
        with open(fighters, encoding="utf-8") as file:
            for fighter in json.load(file):
                found["fighter " + fighter["name"]] = [1, digest(sorted(fighter.items()))]
    return found


def measure_change(before, after):
    changed = {name for name in before.keys() | after.keys() if before.get(name) != after.get(name)}
    return sum((after.get(name) or before[name])[0] for name in changed)


def read_last():
    path = os.path.join(folder(), "last.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def fighters_file():
    return os.path.join(bpy.path.abspath("//"), "fighters.json")


def put_online(path):
    """Starts the upload and returns at once."""
    # Blender's own Python, as this program's is Blender itself.
    python = os.path.join(sys.prefix, "bin", "python.exe")
    script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "upload_backup.py")
    subprocess.Popen([python, "-I", script, path], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))


def last_upload():
    path = os.path.join(folder(), "online.log")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as file:
        lines = file.read().splitlines()
    return lines[-1] if lines else None


def back_up(reason="saved", only_if_worth_it=False):
    """Copies the file as it now is. Returns the backup's path, or None when there was no need."""
    if not bpy.data.filepath:
        return None
    now = datetime.datetime.now()
    found = fingerprint()
    last = read_last()
    if only_if_worth_it and last:
        change = measure_change(last["found"], found)
        hours = (now - datetime.datetime.fromisoformat(last["at"])).total_seconds() / 3600
        if change == 0 or (change < ENOUGH and hours < OLDEST_HOURS):
            return None
    os.makedirs(folder(), exist_ok=True)
    path = os.path.join(folder(), f"{now:%Y-%m-%d %H%M%S} {reason}.blend")
    # Writing the copy is a save too, which must not start another backup.
    global is_backing_up
    is_backing_up = True
    try:
        bpy.ops.wm.save_as_mainfile(filepath=path, copy=True, compress=True)
    finally:
        is_backing_up = False
    if os.path.exists(fighters_file()):
        shutil.copy(fighters_file(), path.removesuffix(".blend") + " fighters.json")
    with open(os.path.join(folder(), "last.json"), "w", encoding="utf-8") as file:
        json.dump({"at": now.isoformat(), "found": found}, file)
    remove_old_backups(folder())
    put_online(path)
    return path


is_backing_up = False


# Only the backups made here count. A copy somebody named by hand would sort after every date, stay
# for good and push out each new backup before it had gone online.
def remove_old_backups(directory):
    made_here = re.compile(r"\d{4}-\d{2}-\d{2} \d{6} .*\.blend")
    # Names start with the date, so the oldest come first.
    backups = sorted(name for name in os.listdir(directory) if made_here.fullmatch(name))
    for name in backups[:-KEPT]:
        os.remove(os.path.join(directory, name))
        fighters = os.path.join(directory, name.removesuffix(".blend") + " fighters.json")
        if os.path.exists(fighters):
            os.remove(fighters)


@bpy.app.handlers.persistent
def after_save(*_arguments):
    if not is_backing_up and bpy.data.filepath.endswith("Gambit fighters.blend"):
        back_up(only_if_worth_it=True)


class GAMBIT_OT_back_up(bpy.types.Operator):
    bl_idname = "gambit.back_up"
    bl_label = "Back up now"
    bl_description = "Keep a copy of the file as it is now, such as before trying something risky"

    def execute(self, _context):
        path = back_up("by hand")
        self.report({"INFO"}, f"Backed up to {path}" if path else "Save the file first")
        return {"FINISHED"}


class GAMBIT_PT_backups(bpy.types.Panel):
    bl_label = "5. Backups"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Gambit"

    def draw(self, _context):
        self.layout.operator("gambit.back_up", icon="FILE_TICK")
        last = read_last()
        if last:
            self.layout.label(text="Last: " + last["at"][:16].replace("T", " "))
        online = last_upload()
        if online:
            failed = "FAILED" in online
            self.layout.label(
                text="Online upload failed: see backups/online.log" if failed else "Online: " + online[:16],
                icon="ERROR" if failed else "NONE",
            )


CLASSES = (GAMBIT_OT_back_up, GAMBIT_PT_backups)


def register():
    for cls in CLASSES:
        bpy.utils.register_class(cls)
    bpy.app.handlers.save_post.append(after_save)


def unregister():
    for cls in reversed(CLASSES):
        bpy.utils.unregister_class(cls)
    for handler in list(bpy.app.handlers.save_post):
        if handler.__name__ == after_save.__name__:
            bpy.app.handlers.save_post.remove(handler)

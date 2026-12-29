# Rebuilds the whole game fighter from the master and exports it. Open "Gambit fighters.blend" (in the
# private "Gambit-Blender" repository) in Blender, with the MPFB add-on enabled, and run:
#   exec(open(r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter\make_fighter.py").read())
# It never changes the master fighter, and does not save the file.
import bpy

FOLDER = r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter"


def run(script, **given):
    path = FOLDER + "\\" + script
    with open(path) as file:
        namespace = dict(given, __file__=path)
        exec(compile(file.read(), path, "exec"), namespace)
    return namespace


def make_fighter():
    # Whoever is on screen in the Gambit panel is taken off first, so that the export is plain.
    run("gambit_backups.py")["back_up"]("before rebuild")
    panel = run("gambit_panel.py")
    panel["undress"]()
    fighters_scene = bpy.data.scenes.get("Fighters")
    workshop = bpy.data.scenes["Workshop (not needed day to day)"]
    # The build works beside the master.
    bpy.context.window.scene = workshop
    # Copies left behind by an earlier check sheet would otherwise follow the old rig.
    if fighters_scene:
        for obj in list(fighters_scene.collection.objects):
            if obj.type in ("MESH", "ARMATURE"):
                bpy.data.objects.remove(obj, do_unlink=True)
    build = run("build_game_fighter.py")
    run("sculpt_muscle.py", build=build)
    run("shape_torso.py")["shape_torso"](bpy.data.collections[build["COLLECTION"]])
    run("bake_textures.py", build=build)
    run("build_mouth.py")
    run("soften_shoulders.py")
    animate = run("animate_fighter.py")
    animate["animate"]()
    export = run("export_fighter.py", animate=animate)
    run("shade_skin_by_fitness.py")
    run("game_view.py")["make_game_view"]()
    for image in bpy.data.images:
        if image.name.startswith(("skin_", "gear_", "shorts_colour")):
            image.pack()
    # The game copy is only shown in its own scene.
    linked = workshop.collection.children.get("Game fighter")
    if linked:
        workshop.collection.children.unlink(linked)
    bpy.context.window.scene = bpy.data.scenes["Fighters"]
    run("build_looks.py")
    return {"triangles": build["result"], "exported_bytes": export["exported_bytes"]}


result = make_fighter()

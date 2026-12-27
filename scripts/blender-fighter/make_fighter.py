# Rebuilds the whole game fighter from the master and exports it. Open "first figher.blend" in Blender
# (with the MPFB add-on enabled) and run:
#   exec(open(r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter\make_fighter.py").read())
# It never changes the master fighter, and does not save the file.
import bpy

FOLDER = r"F:\Repos\Active Repos\Gambit-Remake\scripts\blender-fighter"


def run(script, **given):
    path = FOLDER + "\\" + script
    with open(path) as file:
        namespace = dict(given)
        exec(compile(file.read(), path, "exec"), namespace)
    return namespace


def make_fighter():
    # Copies left behind by an earlier check sheet would otherwise follow the old rig.
    game_view = bpy.data.scenes.get("Game view")
    if game_view:
        for obj in list(game_view.collection.objects):
            if obj.type in ("MESH", "ARMATURE"):
                bpy.data.objects.remove(obj, do_unlink=True)
    build = run("build_game_fighter.py")
    run("bake_textures.py", build=build)
    animate = run("animate_fighter.py")
    animate["animate"]()
    export = run("export_fighter.py", build=build, animate=animate)
    run("game_view.py")["make_game_view"]()
    for image in bpy.data.images:
        if image.name.startswith(("skin_", "gear_", "shorts_colour")):
            image.pack()
    # The game copy stands where the master does, so it is hidden in the working scene.
    layer = bpy.context.scene.view_layers[0].layer_collection.children.get("Game fighter")
    if layer:
        layer.hide_viewport = True
    return {"triangles": build["result"], "exported_bytes": export["exported_bytes"]}


result = make_fighter()

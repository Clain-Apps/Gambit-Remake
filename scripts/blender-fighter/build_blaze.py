# Builds Blaze, a fighter who is a finished model made outside the fighters file, with a skeleton of their
# own. Their mesh and pictures are used as they are (only thinned for a phone); the skeleton has Mixamo
# bone names, fitted to their joints, and carries the shared movements re-posed for their proportions.
# It writes "Blaze.blend" in Gambit-Blender and Blaze's files under public/fighter-model. It runs in a
# Blender of its own, started from the project folder:
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\blender-fighter\build_blaze.py
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

FOLDER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(FOLDER))
ART = os.path.join(os.path.dirname(REPO), "Gambit-Blender")
SOURCE = os.path.join(ART, "reference", "blaze", "blaze")
TEMPLATE = os.path.join(ART, "Gambit fighters.blend")
OUTPUT = os.path.join(REPO, "public", "fighter-model")

GAME_HEIGHT = 1.749
# The crown of the skull under the mohawk, and the soles, as the model came.
CROWN, SOLES = 0.867, -0.9433
# Moves the model so that the hips stand over the middle of the floor, where the movements expect them.
CENTRING = -0.04
BODY_TRIANGLES, HEAD_AND_HAND_TRIANGLES = 34000, 16000
COLOUR_PIXELS, DETAIL_PIXELS, MARK_PIXELS = 2048, 1024, 1024

# Where each joint is, in metres once scaled and before centring, for the left side, which is +x.
# Each bone runs from its head to the point given.
MIDDLE_BONES = {
    "Hips": ((0, 0.035, 0.955), (0, 0.030, 1.050)),
    "Spine": ((0, 0.030, 1.050), (0, 0.028, 1.160)),
    "Spine1": ((0, 0.028, 1.160), (0, 0.048, 1.285)),
    "Spine2": ((0, 0.048, 1.285), (0, 0.068, 1.510)),
    "Neck": ((0, 0.068, 1.510), (0, 0.052, 1.575)),
    "Head": ((0, 0.052, 1.575), (0, 0.045, 1.755)),
}
LEFT_BONES = {
    "UpLeg": ((0.095, 0.035, 0.915), (0.115, 0.027, 0.500)),
    "Leg": ((0.115, 0.027, 0.500), (0.132, 0.047, 0.085)),
    "Foot": ((0.132, 0.047, 0.085), (0.141, -0.075, 0.028)),
    "ToeBase": ((0.141, -0.075, 0.028), (0.145, -0.150, 0.018)),
    "Shoulder": ((0.045, 0.060, 1.470), (0.172, 0.066, 1.440)),
    "Arm": ((0.172, 0.066, 1.440), (0.440, 0.084, 1.445)),
    "ForeArm": ((0.440, 0.084, 1.445), (0.700, 0.052, 1.440)),
    "Hand": ((0.700, 0.052, 1.440), (0.805, 0.024, 1.433)),
}
# The joints along each finger, from the knuckle to the tip.
LEFT_FINGERS = {
    "Thumb": ((0.722, 0.016, 1.425), (0.757, -0.010, 1.414), (0.792, -0.028, 1.404), (0.824, -0.042, 1.400)),
    "Index": ((0.805, -0.006, 1.434), (0.846, -0.009, 1.433), (0.876, -0.010, 1.431), (0.905, -0.012, 1.427)),
    "Middle": ((0.805, 0.024, 1.437), (0.850, 0.023, 1.436), (0.884, 0.022, 1.433), (0.919, 0.021, 1.427)),
    "Ring": ((0.805, 0.052, 1.437), (0.847, 0.053, 1.435), (0.879, 0.053, 1.432), (0.912, 0.053, 1.428)),
    "Pinky": ((0.800, 0.078, 1.434), (0.835, 0.078, 1.434), (0.862, 0.078, 1.433), (0.895, 0.077, 1.431)),
}


def read_template():
    """The shared skeleton's family tree and which way each of its bones is rolled, so that Blaze's bones
    are rolled the same way. Nothing else is taken from it."""
    bpy.ops.wm.open_mainfile(filepath=TEMPLATE, load_ui=False)
    rig = bpy.data.collections["Game fighter"].objects["FighterRig"]
    return {
        bone.name.split(":")[1]: {
            "parent": bone.parent.name.split(":")[1] if bone.parent else None,
            "along": tuple(bone.tail_local - bone.head_local),
            "roll": tuple(bone.z_axis),
        }
        for bone in rig.data.bones
    }


def import_model():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=SOURCE + ".fbx")
    body = next(obj for obj in bpy.data.objects if obj.type == "MESH")
    body.name = body.data.name = "Body"
    select_only(body)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    places = read_places(body)
    places[:, 2] -= SOLES
    places *= GAME_HEIGHT / (CROWN - SOLES)
    places[:, 1] += CENTRING
    body.data.vertices.foreach_set("co", places.ravel())
    body.data.update()
    return body


def read_places(obj):
    places = np.empty(len(obj.data.vertices) * 3, np.float32)
    obj.data.vertices.foreach_get("co", places)
    return places.reshape(-1, 3)


def select_only(*objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[-1]


def count_triangles(obj):
    return sum(len(polygon.vertices) - 2 for polygon in obj.data.polygons)


def thin(body):
    """Fewer triangles, keeping more of them in the face and hands, which are looked at."""

    def is_detailed(place):
        return (place.z > 1.54 and abs(place.x) < 0.2) or abs(place.x) > 0.66

    def decimate(detailed, keep):
        select_only(body)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.context.tool_settings.mesh_select_mode = (False, False, True)
        mesh = bmesh.from_edit_mesh(body.data)
        for face in mesh.faces:
            face.select_set(False)
        chosen = [face for face in mesh.faces if is_detailed(face.calc_center_median()) == detailed]
        for face in chosen:
            face.select_set(True)
        triangles = len(chosen)
        bmesh.update_edit_mesh(body.data)
        bpy.ops.mesh.decimate(ratio=keep / triangles)
        bpy.ops.object.mode_set(mode="OBJECT")

    decimate(False, BODY_TRIANGLES)
    decimate(True, HEAD_AND_HAND_TRIANGLES)
    for polygon in body.data.polygons:
        polygon.use_smooth = True


def load_picture(suffix, pixels, is_data):
    image = bpy.data.images.load(SOURCE + suffix + ".png")
    if is_data:
        image.colorspace_settings.name = "Non-Color"
    image.scale(pixels, pixels)
    image.name = "blaze" + (suffix or "_colour")
    image.pack()
    return image


def dress(body):
    """Their own pictures on one material, named "Skin" because that is what the game looks for."""
    material = bpy.data.materials.new("Skin")
    material.use_nodes = True
    material.use_backface_culling = True
    tree = material.node_tree
    surface = tree.nodes["Principled BSDF"]

    def picture(suffix, pixels, is_data):
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = load_picture(suffix, pixels, is_data)
        return node.outputs["Color"]

    tree.links.new(picture("", COLOUR_PIXELS, False), surface.inputs["Base Color"])
    tree.links.new(picture("_roughness", DETAIL_PIXELS, True), surface.inputs["Roughness"])
    tree.links.new(picture("_metallic", DETAIL_PIXELS, True), surface.inputs["Metallic"])
    relief = tree.nodes.new("ShaderNodeNormalMap")
    tree.links.new(picture("_normal", DETAIL_PIXELS, True), relief.inputs["Color"])
    tree.links.new(relief.outputs["Normal"], surface.inputs["Normal"])
    body.data.materials.clear()
    body.data.materials.append(material)


def build_rig(template):
    """A skeleton of Blaze's own, named as Mixamo names bones."""

    def mirrored(point):
        return (-point[0], point[1], point[2])

    bones = dict(MIDDLE_BONES)
    for side, place in (("Left", tuple), ("Right", mirrored)):
        for name, (head, tail) in LEFT_BONES.items():
            bones[side + name] = (place(head), place(tail))
        for finger, joints in LEFT_FINGERS.items():
            for number in (1, 2, 3):
                bones[f"{side}Hand{finger}{number}"] = (place(joints[number - 1]), place(joints[number]))
    if bones.keys() != template.keys():
        raise RuntimeError(f"Bones differ from the shared skeleton: {bones.keys() ^ template.keys()}")

    collection = bpy.data.collections.new("Game fighter")
    bpy.context.scene.collection.children.link(collection)
    rig = bpy.data.objects.new("FighterRig", bpy.data.armatures.new("Blaze.rig"))
    collection.objects.link(rig)
    select_only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    shift = Vector((0, CENTRING, 0))
    for name, (head, tail) in bones.items():
        bone = rig.data.edit_bones.new("mixamorig:" + name)
        bone.head, bone.tail = Vector(head) + shift, Vector(tail) + shift
    for name, facts in template.items():
        bone = rig.data.edit_bones["mixamorig:" + name]
        if facts["parent"]:
            bone.parent = rig.data.edit_bones["mixamorig:" + facts["parent"]]
        turn = Vector(facts["along"]).rotation_difference(bone.tail - bone.head)
        bone.align_roll(turn @ Vector(facts["roll"]))
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def skin(body, rig):
    select_only(body, rig)
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    places = read_places(body)
    head = body.vertex_groups["mixamorig:Head"]
    # The skull and mohawk are solid: nothing but the head may move them.
    skull = [int(i) for i in np.flatnonzero((places[:, 2] > 1.62) & (np.abs(places[:, 0]) < 0.2))]
    for group in body.vertex_groups:
        group.remove(skull)
    head.add(skull, 1.0, "REPLACE")
    select_only(body)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    loose = sum(1 for vertex in body.data.vertices if not any(g.weight > 0 for g in vertex.groups))
    if loose:
        raise RuntimeError(f"{loose} points follow no bone")


def mark_face(body):
    """Where the face is, which the game colours when somebody feels ill."""
    places = read_places(body)
    amount = np.clip((places[:, 2] - 1.55) / 0.02, 0, 1) * np.clip((1.73 - places[:, 2]) / 0.02, 0, 1)
    amount *= np.clip((0.02 - places[:, 1]) / 0.04, 0, 1) * (np.abs(places[:, 0]) < 0.1)
    attribute = body.data.attributes.new("_FACEFLUSH", "FLOAT", "POINT")
    attribute.data.foreach_set("value", amount.astype(np.float32))


def map_picture_to_body(body, pixels):
    """For every pixel of the skin picture, the point of the body it is drawn on."""
    mesh = body.data
    mesh.calc_loop_triangles()
    places = read_places(body)
    layer = mesh.uv_layers.active.data
    spots = np.full((pixels, pixels, 3), np.nan, np.float32)
    for triangle in mesh.loop_triangles:
        a, b, c = (np.array(layer[i].uv) * pixels - 0.5 for i in triangle.loops)
        area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(area) < 1e-9:
            continue
        low = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0)
        high = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1, pixels - 1)
        x, y = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
        second = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area
        third = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area
        first = 1 - second - third
        # A little over the edges, so that no seam shows.
        inside = (first > -0.15) & (second > -0.15) & (third > -0.15)
        corners = places[list(triangle.vertices)]
        found = first[..., None] * corners[0] + second[..., None] * corners[1] + third[..., None] * corners[2]
        spots[y[inside], x[inside]] = found[inside]
    return spots


def paint_marks(body, folder):
    """Sweat, bruises and the marks of an assault, painted where they belong on Blaze's own skin picture."""
    spots = map_picture_to_body(body, MARK_PIXELS)
    drawn = ~np.isnan(spots[..., 0])
    spots = np.nan_to_num(spots, nan=99.0) - np.array((0, CENTRING, 0), np.float32)
    noise = np.random.default_rng(7)
    # Lumps about 2 and 6 cm across, the same wherever the picture is cut.
    lumps = sum(
        np.sin(spots @ noise.normal(0, scale, 3).astype(np.float32) + noise.uniform(0, 6.3)) for scale in (60, 60, 190, 190)
    ) / 4

    def blob(centre, radius, strength):
        away = np.linalg.norm((spots - np.array(centre, np.float32)) / np.array(radius, np.float32), axis=-1)
        return np.clip((1.25 - away - 0.35 * lumps) / 0.6, 0, 1) * strength * drawn

    def layered(marks):
        colour = np.zeros((MARK_PIXELS, MARK_PIXELS, 4), np.float32)
        for centre, radius, tint, strength in marks:
            amount = blob(centre, radius, strength)[..., None]
            colour[..., :3] = colour[..., :3] * (1 - amount) + np.array(tint, np.float32) / 255 * amount
            colour[..., 3:] = colour[..., 3:] + amount * (1 - colour[..., 3:])
        return colour

    def save(name, pixels):
        image = bpy.data.images.new(name, MARK_PIXELS, MARK_PIXELS, alpha=True)
        image.pixels.foreach_set(np.ascontiguousarray(pixels, np.float32).ravel())
        image.filepath_raw = os.path.join(folder, name + ".webp")
        image.file_format = "WEBP"
        image.save(quality=85)

    purple, blue, red, blood = (78, 34, 66), (50, 40, 74), (112, 38, 36), (96, 8, 8)
    bruises = [
        ((0.035, -0.055, 1.675), (0.028, 0.04, 0.018), purple, 0.75),  # round the left eye
        ((-0.055, -0.045, 1.635), (0.035, 0.05, 0.03), red, 0.55),  # right cheek
        ((0.125, -0.04, 1.19), (0.07, 0.11, 0.075), purple, 0.65),  # left ribs
        ((-0.11, -0.055, 1.27), (0.05, 0.09, 0.05), red, 0.5),
        ((-0.04, -0.08, 1.10), (0.06, 0.08, 0.05), red, 0.4),  # stomach
        ((0.27, 0.02, 1.45), (0.06, 0.09, 0.07), blue, 0.5),  # left upper arm
        ((-0.09, -0.02, 0.44), (0.08, 0.09, 0.07), purple, 0.5),  # right shin
    ]
    assault = [
        ((-0.035, -0.055, 1.675), (0.035, 0.045, 0.025), blue, 0.9),  # the other eye
        ((0.04, -0.075, 1.705), (0.028, 0.03, 0.005), blood, 0.95),  # split brow
        ((0.038, -0.07, 1.68), (0.006, 0.03, 0.035), blood, 0.8),  # and what runs from it
        ((0.012, -0.078, 1.607), (0.016, 0.03, 0.012), blood, 0.9),  # split lip
        ((0.0, -0.075, 1.64), (0.018, 0.03, 0.016), red, 0.7),  # nose
        ((0.07, -0.085, 1.35), (0.09, 0.06, 0.006), blood, 0.85),  # cut across the chest
        ((-0.13, -0.02, 1.17), (0.09, 0.13, 0.10), purple, 0.85),
        ((0.02, 0.17, 1.30), (0.14, 0.09, 0.12), blue, 0.7),  # the back
        ((-0.33, 0.04, 1.45), (0.08, 0.09, 0.07), purple, 0.7),
    ]
    save("skin-bruises", layered(bruises))
    save("skin-assault", layered(assault))

    wet = np.zeros(drawn.shape, np.float32)
    for centre, radius, strength in (
        ((0, -0.07, 1.71), (0.09, 0.09, 0.05), 1.0),  # forehead
        ((0, -0.03, 1.55), (0.09, 0.11, 0.05), 0.8),  # neck
        ((0, -0.08, 1.38), (0.19, 0.1, 0.11), 0.9),  # chest
        ((0, -0.08, 1.14), (0.09, 0.1, 0.13), 0.7),
        ((0, 0.15, 1.32), (0.19, 0.11, 0.22), 0.9),  # back
        ((0.23, 0.02, 1.47), (0.12, 0.12, 0.08), 0.8),
        ((-0.23, 0.02, 1.47), (0.12, 0.12, 0.08), 0.8),
    ):
        wet = np.maximum(wet, blob(centre, radius, strength))
    wet *= np.clip(0.75 + 0.5 * lumps, 0, 1)
    save("skin-sweat", np.dstack((wet, wet, wet, np.ones_like(wet))))


def animate(rig):
    """The movements every fighter has, posed again for Blaze's own limbs, each on a muted track."""
    path = os.path.join(FOLDER, "animate_fighter.py")
    with open(path, encoding="utf-8") as file:
        movements = {"__file__": path}
        exec(compile(file.read(), path, "exec"), movements)
    bpy.context.scene.render.fps = movements["FRAMES_PER_SECOND"]
    names = movements["animate"]()
    for name in names:
        action = bpy.data.actions["fighter." + name]
        track = rig.animation_data.nla_tracks.new()
        track.name = action.name
        strip = track.strips.new(action.name, 0, action)
        strip.action_slot = action.slots[0]
        track.mute = True


def export(body, rig, path):
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    select_only(body, rig)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_image_format="WEBP",
        export_image_quality=88,
        export_skins=True,
        export_influence_nb=4,
        export_attributes=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_armature=True,
        export_meshopt_compression_enable=True,
    )


def build_blaze():
    if not bpy.app.background:
        raise RuntimeError("Run this in a background Blender: it starts from an empty file")
    sys.dont_write_bytecode = True
    template = read_template()
    body = import_model()
    dress(body)
    thin(body)
    rig = build_rig(template)
    for collection in list(body.users_collection):
        collection.objects.unlink(body)
    bpy.data.collections["Game fighter"].objects.link(body)
    skin(body, rig)
    mark_face(body)

    folder = os.path.join(OUTPUT, "blaze")
    os.makedirs(folder, exist_ok=True)
    paint_marks(body, folder)
    # The game swaps this in for an unfit body. Blaze has one build, so it is their own relief again.
    relief = bpy.data.images["blaze_normal"]
    relief.filepath_raw = os.path.join(folder, "skin-normal-soft.webp")
    relief.file_format = "WEBP"
    relief.save(quality=92)
    relief.pack()

    animate(rig)
    export(body, rig, os.path.join(OUTPUT, "fighters", "blaze.glb"))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, "Blaze.blend"), compress=True)
    print("BUILT triangles", count_triangles(body), "bytes", os.path.getsize(os.path.join(OUTPUT, "fighters", "blaze.glb")))


build_blaze()

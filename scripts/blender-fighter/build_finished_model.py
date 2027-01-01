# Builds a fighter who is a finished model made outside the fighters file, with a skeleton of their own.
# Their mesh and pictures are used as they are (thinned for a phone where needed); the skeleton has Mixamo
# bone names, fitted to their joints, and carries the shared movements re-posed for their proportions.
# It writes the model's own .blend in Gambit-Blender, and for one that is in the game its files under
# public/fighter-model. It runs in a Blender of its own, started from the project folder, with the name of
# one of MODELS after "--":
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\blender-fighter\build_finished_model.py -- blaze
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

FOLDER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(FOLDER))
ART = os.path.join(os.path.dirname(REPO), "Gambit-Blender")
TEMPLATE = os.path.join(ART, "Gambit fighters.blend")
OUTPUT = os.path.join(REPO, "public", "fighter-model")

GAME_HEIGHT = 1.749
DETAIL_PIXELS, MARK_PIXELS = 1024, 1024
COLOUR_PIXELS = 2048
BODY_TRIANGLES, HEAD_AND_HAND_TRIANGLES = 34000, 16000

# Each finished model: where its files are, and where its joints are in metres once scaled and before
# centring, for the left side, which is +x. Each bone runs from its head to the point given, and each finger
# from the knuckle to the tip. "crown" and "soles" are heights in the model as it came, and "centring" moves
# it so that the hips stand over the middle of the floor, where the movements expect them.
MODELS = {
    "blaze": {
        "source": ("blaze", "blaze"),
        "blend": "Blaze.blend",
        # The crown of the skull under the mohawk, and the soles.
        "crown": 0.867, "soles": -0.9433, "centring": -0.04,
        "skull_above": 1.62,
        # Too heavy for a phone as it came, and split in places that are meant to be apart.
        "is_thinned": True, "is_welded": False,
        "has_physiques": False,
        "is_smoothed": False,
        # It has relief and shine pictures of its own, and it is in the game.
        "has_surface_pictures": True, "is_in_game": True,
        "middle_bones": {
            "Hips": ((0, 0.035, 0.955), (0, 0.030, 1.050)),
            "Spine": ((0, 0.030, 1.050), (0, 0.028, 1.160)),
            "Spine1": ((0, 0.028, 1.160), (0, 0.048, 1.285)),
            "Spine2": ((0, 0.048, 1.285), (0, 0.068, 1.510)),
            "Neck": ((0, 0.068, 1.510), (0, 0.052, 1.575)),
            "Head": ((0, 0.052, 1.575), (0, 0.045, 1.755)),
        },
        "left_bones": {
            "UpLeg": ((0.095, 0.035, 0.915), (0.115, 0.027, 0.500)),
            "Leg": ((0.115, 0.027, 0.500), (0.132, 0.047, 0.085)),
            "Foot": ((0.132, 0.047, 0.085), (0.141, -0.075, 0.028)),
            "ToeBase": ((0.141, -0.075, 0.028), (0.145, -0.150, 0.018)),
            "Shoulder": ((0.045, 0.060, 1.470), (0.172, 0.066, 1.440)),
            "Arm": ((0.172, 0.066, 1.440), (0.440, 0.084, 1.445)),
            "ForeArm": ((0.440, 0.084, 1.445), (0.700, 0.052, 1.440)),
            "Hand": ((0.700, 0.052, 1.440), (0.805, 0.024, 1.433)),
        },
        "left_fingers": {
            "Thumb": ((0.722, 0.016, 1.425), (0.757, -0.010, 1.414), (0.792, -0.028, 1.404), (0.824, -0.042, 1.400)),
            "Index": ((0.805, -0.006, 1.434), (0.846, -0.009, 1.433), (0.876, -0.010, 1.431), (0.905, -0.012, 1.427)),
            "Middle": ((0.805, 0.024, 1.437), (0.850, 0.023, 1.436), (0.884, 0.022, 1.433), (0.919, 0.021, 1.427)),
            "Ring": ((0.805, 0.052, 1.437), (0.847, 0.053, 1.435), (0.879, 0.053, 1.432), (0.912, 0.053, 1.428)),
            "Pinky": ((0.800, 0.078, 1.434), (0.835, 0.078, 1.434), (0.862, 0.078, 1.433), (0.895, 0.077, 1.431)),
        },
    },
    # Moth at strength 1, fitness 3 and 5, made with Meshy.
    "moth-meshy": {
        "source": ("moth-meshy", "moth"),
        "blend": "Moth Meshy.blend",
        "crown": 0.4998, "soles": -0.4998, "centring": -0.02,
        # Lower than the skull needs, so that the ear and nose rings go with the head.
        "skull_above": 1.59,
        # Light already. Its points are doubled along the picture's seams, which the skinning cannot cross.
        "is_thinned": False, "is_welded": True,
        # The nine bodies are made from it: shape_finished_physiques.py.
        "has_physiques": True,
        # Meshy shows it smooth, but its file marks nearly every edge as hard.
        "is_smoothed": True,
        "has_surface_pictures": False, "is_in_game": False,
        "middle_bones": {
            "Hips": ((0, 0.020, 0.955), (0, 0.018, 1.050)),
            "Spine": ((0, 0.018, 1.050), (0, 0.015, 1.160)),
            "Spine1": ((0, 0.015, 1.160), (0, 0.025, 1.285)),
            "Spine2": ((0, 0.025, 1.285), (0, 0.045, 1.500)),
            "Neck": ((0, 0.045, 1.500), (0, 0.015, 1.575)),
            "Head": ((0, 0.015, 1.575), (0, 0.005, 1.750)),
        },
        "left_bones": {
            "UpLeg": ((0.095, 0.020, 0.915), (0.115, 0.012, 0.500)),
            "Leg": ((0.115, 0.012, 0.500), (0.134, 0.035, 0.100)),
            "Foot": ((0.134, 0.035, 0.100), (0.142, -0.080, 0.035)),
            "ToeBase": ((0.142, -0.080, 0.035), (0.146, -0.165, 0.025)),
            "Shoulder": ((0.045, 0.040, 1.460), (0.175, 0.052, 1.430)),
            "Arm": ((0.175, 0.052, 1.430), (0.430, 0.064, 1.422)),
            "ForeArm": ((0.430, 0.064, 1.422), (0.670, 0.040, 1.419)),
            "Hand": ((0.670, 0.040, 1.419), (0.758, 0.029, 1.423)),
        },
        "left_fingers": {
            "Thumb": ((0.683, 0.021, 1.412), (0.712, 0.001, 1.405), (0.743, -0.017, 1.398), (0.779, -0.026, 1.392)),
            "Index": ((0.758, 0.008, 1.424), (0.793, 0.002, 1.422), (0.822, -0.002, 1.416), (0.848, -0.005, 1.410)),
            "Middle": ((0.759, 0.029, 1.424), (0.800, 0.028, 1.421), (0.831, 0.027, 1.415), (0.860, 0.025, 1.408)),
            "Ring": ((0.757, 0.051, 1.423), (0.793, 0.051, 1.420), (0.822, 0.051, 1.414), (0.848, 0.050, 1.408)),
            "Pinky": ((0.756, 0.068, 1.420), (0.779, 0.069, 1.418), (0.800, 0.070, 1.413), (0.822, 0.071, 1.408)),
        },
    },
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


def source_path(model, ending):
    return os.path.join(ART, "reference", *model["source"]) + ending


def import_model(model):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=source_path(model, ".fbx"))
    body = next(obj for obj in bpy.data.objects if obj.type == "MESH")
    body.name = body.data.name = "Body"
    select_only(body)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    places = read_places(body)
    places[:, 2] -= model["soles"]
    places *= GAME_HEIGHT / (model["crown"] - model["soles"])
    places[:, 1] += model["centring"]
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


def load_picture(name, model, suffix, pixels, is_data):
    image = bpy.data.images.load(source_path(model, suffix + ".png"))
    if is_data:
        image.colorspace_settings.name = "Non-Color"
    image.scale(pixels, pixels)
    image.name = name + (suffix or "_colour")
    image.pack()
    return image


def dress(body, name, model):
    """Their own pictures on one material, named "Skin" because that is what the game looks for."""
    material = bpy.data.materials.new("Skin")
    material.use_nodes = True
    material.use_backface_culling = True
    tree = material.node_tree
    surface = tree.nodes["Principled BSDF"]

    def picture(suffix, pixels, is_data):
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = load_picture(name, model, suffix, pixels, is_data)
        return node.outputs["Color"]

    tree.links.new(picture("", COLOUR_PIXELS, False), surface.inputs["Base Color"])
    if model["has_surface_pictures"]:
        tree.links.new(picture("_roughness", DETAIL_PIXELS, True), surface.inputs["Roughness"])
        tree.links.new(picture("_metallic", DETAIL_PIXELS, True), surface.inputs["Metallic"])
        relief = tree.nodes.new("ShaderNodeNormalMap")
        tree.links.new(picture("_normal", DETAIL_PIXELS, True), relief.inputs["Color"])
        tree.links.new(relief.outputs["Normal"], surface.inputs["Normal"])
    else:
        surface.inputs["Roughness"].default_value = 0.6
    body.data.materials.clear()
    body.data.materials.append(material)


def build_rig(template, model, name):
    """A skeleton of the model's own, named as Mixamo names bones."""

    def mirrored(point):
        return (-point[0], point[1], point[2])

    bones = dict(model["middle_bones"])
    for side, place in (("Left", tuple), ("Right", mirrored)):
        for limb, (head, tail) in model["left_bones"].items():
            bones[side + limb] = (place(head), place(tail))
        for finger, joints in model["left_fingers"].items():
            for number in (1, 2, 3):
                bones[f"{side}Hand{finger}{number}"] = (place(joints[number - 1]), place(joints[number]))
    if bones.keys() != template.keys():
        raise RuntimeError(f"Bones differ from the shared skeleton: {bones.keys() ^ template.keys()}")

    collection = bpy.data.collections.new("Game fighter")
    bpy.context.scene.collection.children.link(collection)
    rig = bpy.data.objects.new("FighterRig", bpy.data.armatures.new(name + ".rig"))
    collection.objects.link(rig)
    select_only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    shift = Vector((0, model["centring"], 0))
    for bone_name, (head, tail) in bones.items():
        bone = rig.data.edit_bones.new("mixamorig:" + bone_name)
        bone.head, bone.tail = Vector(head) + shift, Vector(tail) + shift
    for bone_name, facts in template.items():
        bone = rig.data.edit_bones["mixamorig:" + bone_name]
        if facts["parent"]:
            bone.parent = rig.data.edit_bones["mixamorig:" + facts["parent"]]
        turn = Vector(facts["along"]).rotation_difference(bone.tail - bone.head)
        bone.align_roll(turn @ Vector(facts["roll"]))
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def weld(body):
    select_only(body)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.00001)
    bpy.ops.object.mode_set(mode="OBJECT")


def smooth(body):
    select_only(body)
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
    body.data.shade_smooth()
    for edge in body.data.edges:
        edge.use_edge_sharp = False


def follow_nearest(body):
    """Gives a loose part, which the skinning cannot reach, the bones of the nearest point it did reach."""
    points = body.data.vertices
    reached = [v for v in points if any(g.weight > 0 for g in v.groups)]
    nearest = KDTree(len(reached))
    for vertex in reached:
        nearest.insert(vertex.co, vertex.index)
    nearest.balance()
    for vertex in points:
        if any(g.weight > 0 for g in vertex.groups):
            continue
        source = points[nearest.find(vertex.co)[1]]
        for group, weight in [(g.group, g.weight) for g in source.groups]:
            body.vertex_groups[group].add([vertex.index], weight, "REPLACE")


def skin(body, rig, model):
    select_only(body, rig)
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    places = read_places(body)
    head = body.vertex_groups["mixamorig:Head"]
    # The skull and mohawk are solid: nothing but the head may move them.
    skull = [int(i) for i in np.flatnonzero((places[:, 2] > model["skull_above"]) & (np.abs(places[:, 0]) < 0.2))]
    for group in body.vertex_groups:
        group.remove(skull)
    head.add(skull, 1.0, "REPLACE")
    follow_nearest(body)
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


def paint_marks(body, folder, centring):
    """Sweat, bruises and the marks of an assault, painted where they belong on Blaze's own skin picture."""
    spots = map_picture_to_body(body, MARK_PIXELS)
    drawn = ~np.isnan(spots[..., 0])
    spots = np.nan_to_num(spots, nan=99.0) - np.array((0, centring, 0), np.float32)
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


def build_finished_model(name):
    if not bpy.app.background:
        raise RuntimeError("Run this in a background Blender: it starts from an empty file")
    sys.dont_write_bytecode = True
    model = MODELS[name]
    sys.path.append(FOLDER)
    from shape_finished_physiques import add_physiques, paint_physiques, read_game_physiques

    game = read_game_physiques(TEMPLATE) if model["has_physiques"] else None
    template = read_template()
    body = import_model(model)
    dress(body, name, model)
    if model["is_welded"]:
        weld(body)
    if model["is_smoothed"]:
        smooth(body)
    if model["is_thinned"]:
        thin(body)
    rig = build_rig(template, model, name)
    for collection in list(body.users_collection):
        collection.objects.unlink(body)
    bpy.data.collections["Game fighter"].objects.link(body)
    skin(body, rig, model)
    if game:
        add_physiques(body, rig, game)
        paint_physiques(body, rig, map_picture_to_body(body, MARK_PIXELS))
    animate(rig)
    if model["is_in_game"]:
        write_game_files(body, rig, name, model)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, model["blend"]), compress=True)
    print("BUILT", name, "triangles", count_triangles(body))


def write_game_files(body, rig, name, model):
    mark_face(body)
    folder = os.path.join(OUTPUT, name)
    os.makedirs(folder, exist_ok=True)
    paint_marks(body, folder, model["centring"])
    # The game swaps this in for an unfit body. A finished model has one build, so it is its own relief again.
    relief = bpy.data.images[name + "_normal"]
    relief.filepath_raw = os.path.join(folder, "skin-normal-soft.webp")
    relief.file_format = "WEBP"
    relief.save(quality=92)
    relief.pack()
    export(body, rig, os.path.join(OUTPUT, "fighters", name + ".glb"))


if __name__ == "__main__":
    build_finished_model(sys.argv[sys.argv.index("--") + 1])

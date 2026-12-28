# Bakes the maps of the game fighter and gives it materials that export. Run after
# build_game_fighter.py, with its namespace passed in as `build`.
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

REPO = r"F:\Repos\Active Repos\Gambit-Remake"
OUTPUT = os.path.join(REPO, "public", "fighter-model")
MASTERS = os.path.join(os.path.dirname(bpy.data.filepath), "textures", "game")
os.makedirs(OUTPUT, exist_ok=True)
os.makedirs(MASTERS, exist_ok=True)

collection = bpy.data.collections[build["COLLECTION"]]
rig = collection.objects["FighterRig"]
body = collection.objects["Body"]
offset = bpy.context.scene["fighter_offset"]


def new_image(name, width, height, data=False):
    old = bpy.data.images.get(name)
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new(name, width, height, alpha=True)
    if data:
        image.colorspace_settings.name = "Non-Color"
    return image


def read_pixels(image):
    values = np.empty(image.size[0] * image.size[1] * 4, np.float32)
    image.pixels.foreach_get(values)
    return values.reshape(image.size[1], image.size[0], 4)


def save(image, pixels=None, path=None):
    if pixels is not None:
        image.pixels.foreach_set(np.ascontiguousarray(pixels, np.float32).ravel())
    image.filepath_raw = path or os.path.join(MASTERS, image.name + ".png")
    image.file_format = "PNG"
    image.save()


def save_webp(image, name, quality=90):
    scene = bpy.context.scene
    settings = scene.render.image_settings
    before = (settings.file_format, settings.color_mode, settings.quality, scene.view_settings.view_transform)
    settings.file_format, settings.color_mode, settings.quality = "WEBP", "RGBA", quality
    scene.view_settings.view_transform = "Raw" if image.colorspace_settings.name == "Non-Color" else "Standard"
    image.save_render(os.path.join(OUTPUT, name), scene=scene)
    settings.file_format, settings.color_mode, settings.quality = before[:3]
    scene.view_settings.view_transform = before[3]


def temporary_object(name, source, positions):
    mesh = source.data.copy()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mesh.shape_keys:
        obj.shape_key_clear()
    mesh.vertices.foreach_set("co", np.asarray(positions, np.float32).ravel())
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return obj


def bake_target(material, image):
    tree = material.node_tree
    node = tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    tree.nodes.active = node


def bare_material(name):
    material = bpy.data.materials.get(name)
    if material:
        bpy.data.materials.remove(material)
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    return material


def select_for_bake(active, others=()):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in others:
        obj.select_set(True)
    active.select_set(True)
    bpy.context.view_layer.objects.active = active


def bake_skin():
    # Where the arm meets the chest a ray can hit the wrong surface and leave a pixel facing into the body,
    # which shows as a mark in the armpit. Such pixels take the colour of the good ones around them.
    def fill_stray_normals(image):
        width, height = image.size
        pixels = np.empty(width * height * 4, np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(height, width, 4)
        stray = (pixels[..., 3] > 0) & (pixels[..., 2] < 0.7)
        while stray.any():
            rows, columns = np.nonzero(stray)
            around_rows = np.clip(rows[:, None] + (-1, 1, 0, 0), 0, height - 1)
            around_columns = np.clip(columns[:, None] + (0, 0, -1, 1), 0, width - 1)
            good = ~stray[around_rows, around_columns]
            count = good.sum(1)
            ready = count > 0
            if not ready.any():
                break
            total = (pixels[around_rows, around_columns] * good[..., None]).sum(1)
            pixels[rows[ready], columns[ready]] = total[ready] / count[ready, None]
            stray[rows[ready], columns[ready]] = False
        image.pixels.foreach_set(pixels.ravel())

    master = bpy.data.objects["Human"]
    full = build["mixed_coordinates"](master)
    targets = build["read_all_targets"]()
    body_group = master.vertex_groups["body"].index
    in_body = [any(g.group == body_group for g in v.groups) for v in master.data.vertices]

    # Colour, straight off the master's own layout.
    source = temporary_object("bake.colour", master, full - (0, 0, offset))
    build["delete_vertices"](source, [i for i, inside in enumerate(in_body) if not inside])
    material = bpy.data.materials["Fighter skin"].copy()
    tree = material.node_tree
    emission = tree.nodes.new("ShaderNodeEmission")
    tree.links.new(tree.nodes["Shaved mix"].outputs["Result"], emission.inputs["Color"])
    tree.links.new(emission.outputs[0], tree.nodes["Material Output"].inputs["Surface"])
    colour = new_image("skin_colour", 2048, 2048)
    bake_target(material, colour)
    source.data.materials.clear()
    source.data.materials.append(material)
    select_for_bake(source)
    bpy.ops.object.bake(type="EMIT", margin=12)
    bpy.data.objects.remove(source, do_unlink=True)

    # Relief: a toned body and a soft one, each baked from a smooth version of itself.
    reliefs = {}
    for name, fitness, strength_of_bump in (("toned", 5, 0.32), ("soft", 1, 0.1)):
        delta = build["physique_delta"](targets, 3, fitness)
        high = temporary_object("bake.high", master, full + delta - (0, 0, offset))
        build["delete_vertices"](high, [i for i, inside in enumerate(in_body) if not inside])
        high_material = bpy.data.materials["Fighter skin"].copy()
        high_material.node_tree.nodes["Bump"].inputs["Strength"].default_value = strength_of_bump
        high.data.materials.clear()
        high.data.materials.append(high_material)
        high.modifiers.new("Smooth", "SUBSURF").render_levels = 2
        high.modifiers[0].levels = 2

        keys = body.data.shape_keys.key_blocks
        low_positions = build["coordinates"](keys[f"physique_s3_f{fitness}"])
        low = temporary_object("bake.low", body, low_positions)
        low_material = bare_material("bake.low")
        image = new_image(f"skin_normal_{name}", 2048, 2048, data=True)
        bake_target(low_material, image)
        low.data.materials.clear()
        low.data.materials.append(low_material)
        select_for_bake(low, [high])
        bpy.ops.object.bake(
            type="NORMAL", use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.03, margin=12
        )
        fill_stray_normals(image)
        reliefs[name] = image
        for obj in (high, low):
            bpy.data.objects.remove(obj, do_unlink=True)
    return colour, reliefs


# The spot on the body of every pixel of the skin maps, for painting marks in the right places.
def map_positions(size):
    mesh = body.data
    mesh.calc_loop_triangles()
    uv = np.array([mesh.uv_layers.active.uv[i].vector for i in range(len(mesh.loops))])
    points = build["vertex_positions"](body)
    positions = np.zeros((size, size, 3), np.float32)
    cover = np.zeros((size, size), bool)
    for triangle in mesh.loop_triangles:
        q = uv[list(triangle.loops)] * size - 0.5
        low = np.clip(np.floor(q.min(0) - 1).astype(int), 0, size - 1)
        high = np.clip(np.ceil(q.max(0) + 1).astype(int), 0, size - 1)
        x, y = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
        d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9:
            continue
        a = ((q[1, 1] - q[2, 1]) * (x - q[2, 0]) + (q[2, 0] - q[1, 0]) * (y - q[2, 1])) / d
        b = ((q[2, 1] - q[0, 1]) * (x - q[2, 0]) + (q[0, 0] - q[2, 0]) * (y - q[2, 1])) / d
        c = 1 - a - b
        inside = (a >= -0.02) & (b >= -0.02) & (c >= -0.02)
        shares = np.stack([a[inside], b[inside], c[inside]], 1)
        positions[y[inside], x[inside]] = shares @ points[list(triangle.vertices)]
        cover[y[inside], x[inside]] = True
    return positions, cover


def landmark(bone, along=0.0):
    data = rig.data.bones["mixamorig:" + bone]
    return np.array(data.head_local.lerp(data.tail_local, along))


def lumpy_noise(positions, cover, scale):
    result = np.zeros(cover.shape, np.float32)
    result[cover] = [noise.noise(Vector(p) * scale) for p in positions[cover].tolist()]
    return result


def paint_patches(positions, cover, patches, colour, ragged):
    rgba = np.zeros(cover.shape + (4,), np.float32)
    rgba[..., :3] = colour
    for centre, radius, strength in patches:
        distance = np.linalg.norm(positions - centre, axis=2) / radius + ragged * 0.55
        rgba[..., 3] = np.maximum(rgba[..., 3], np.clip((1.15 - distance) * 1.8, 0, 1) * strength * cover)
    return rgba


def paint_marks():
    size = 1024
    positions, cover = map_positions(size)
    ragged = lumpy_noise(positions, cover, 38)

    head = landmark("Head")
    top = positions[cover][:, 2].max()
    face_front = positions[cover & (np.abs(positions[..., 2] - (top - 0.12)) < 0.01)][:, 1].min()

    def face(x, up):
        return np.array((x, face_front + 0.02 + abs(x) * 0.25, head[2] + up))

    def on_front(x, z):
        near = cover & (np.abs(positions[..., 0] - x) < 0.02) & (np.abs(positions[..., 2] - z) < 0.02)
        return np.array((x, positions[near][:, 1].min() if near.any() else 0, z))

    chest, belly = landmark("Spine2")[2] + 0.05, landmark("Spine1")[2] - 0.02
    bruises = paint_patches(positions, cover, [
        (face(0.035, 0.085), 0.028, 0.75), (face(-0.04, 0.035), 0.024, 0.55),
        (on_front(-0.1, belly), 0.07, 0.6), (on_front(0.12, chest - 0.08), 0.055, 0.45),
        (landmark("LeftArm", 0.5) + (0.02, -0.04, 0), 0.05, 0.5),
    ], (0.27, 0.09, 0.22), ragged)
    bruises[..., :3] = np.where((ragged > 0.15)[..., None], (0.34, 0.12, 0.12), bruises[..., :3])

    cuts = paint_patches(positions, cover, [
        (face(0.035, 0.085), 0.034, 0.95), (face(-0.025, 0.02), 0.03, 0.85), (face(-0.045, 0.07), 0.028, 0.8),
        (on_front(-0.09, chest - 0.02), 0.09, 0.8), (on_front(0.11, belly), 0.085, 0.8),
        (on_front(-0.04, belly - 0.07), 0.05, 0.7), (landmark("RightArm", 0.4) + (0, -0.04, 0), 0.06, 0.75),
        (landmark("LeftUpLeg", 0.75) + (0, -0.06, 0), 0.07, 0.7),
    ], (0.22, 0.05, 0.13), ragged)
    blood = np.zeros(cover.shape, bool)
    for x, up, length in ((0.042, 0.09, 0.035), (-0.012, 0.04, 0.045)):
        start = face(x, up)
        across = np.abs(positions[..., 0] - x + ragged * 0.004)
        blood |= cover & (across < 0.0032) & (positions[..., 2] < start[2]) & (positions[..., 2] > start[2] - length) \
            & (positions[..., 1] < start[1] + 0.02)
    cuts[blood] = (0.35, 0.015, 0.02, 0.95)

    # Sweat is a mask: white where skin gets wet. The game makes those places glossier and darker.
    wet = np.clip(0.35 + 1.4 * lumpy_noise(positions, cover, 14), 0, 1)
    beads = np.clip((lumpy_noise(positions, cover, 260) - 0.35) * 6, 0, 1)
    upper = np.clip((positions[..., 2] - 0.85) / 0.35, 0.15, 1)
    sweat = np.ones(cover.shape + (4,), np.float32)
    sweat[..., :3] = (np.clip(wet * 0.7 + beads, 0, 1) * upper * cover)[..., None]

    for name, pixels, data in (("skin_bruises", bruises, False), ("skin_assault", cuts, False), ("skin_sweat", sweat, True)):
        image = new_image(name, size, size, data=data)
        save(image, pixels)
        save_webp(image, name.replace("_", "-") + ".webp", 85)


def shorts_image():
    source = bpy.data.images["fighter_shorts_trimmed.png"]
    if "shorts_colour" in bpy.data.images:
        bpy.data.images.remove(bpy.data.images["shorts_colour"])
    image = source.copy()
    image.name = "shorts_colour"
    image.scale(1024, 512)
    save(image)
    return image


def resized(image, width, height):
    copy = image.copy()
    copy.scale(width, height)
    pixels = read_pixels(copy)
    bpy.data.images.remove(copy)
    return pixels


def gear_image():
    size, half = 1024, 512
    atlas = np.zeros((size, size, 4), np.float32)
    atlas[..., 3] = 1
    v, u = np.mgrid[0:half, 0:half] / half
    # Wraps: turns of cloth winding up the forearm.
    along = -0.085 + v * 0.167
    for column, tone in enumerate(((46, 40, 41), (196, 178, 150))):
        phase = (along / 0.0135 + u) % 1.0
        shade = 0.62 + 0.45 * np.sin(math.pi * np.minimum(phase * 1.15, 1)) ** 0.6
        grain = np.random.default_rng(column).normal(1, 0.07, (half // 2, half // 2)).repeat(2, 0).repeat(2, 1)
        atlas[half:, column * half:(column + 1) * half, :3] = np.clip(
            np.array(tone) / 255 * (shade * grain)[..., None], 0, 1)
    # Hair: locks of dark wine red, lighter towards the tips.
    random = np.random.default_rng(3)
    root, middle, tip = (np.array(c) / 255 for c in ((30, 11, 15), (82, 27, 37), (130, 54, 64)))
    heights = v[:, :1]
    gradient = np.where(heights < 0.5, root + (middle - root) * heights * 2, middle + (tip - middle) * (heights * 2 - 1))
    streaks = random.uniform(0.55, 1.45, half // 3 + 1).repeat(3)[:half]
    atlas[:half, :half, :3] = np.clip(gradient[:, None, :] * streaks[None, :, None], 0, 1)
    atlas[:half, half:] = resized(bpy.data.images["fighter_eye"], half, half)
    atlas[:half, half:, 3] = 1
    image = new_image("gear_colour", size, size)
    save(image, atlas)
    return image


def pack_gear_uvs():
    hair = collection.objects["Hair"].data.uv_layers.active
    for item in hair.uv:
        item.vector = (item.vector.x * 0.5, item.vector.y * 0.5)
    eyes = collection.objects["Eyes"].data.uv_layers.active
    for item in eyes.uv:
        item.vector = (0.5 + item.vector.x % 1.0 * 0.5, item.vector.y % 1.0 * 0.5)

    mesh = collection.objects["Wraps"].data
    layer = mesh.uv_layers.active or mesh.uv_layers.new(name="UVMap")
    master_rig = bpy.data.objects["Human.rig"]
    for polygon in mesh.polygons:
        column = mesh.attributes["side"].data[polygon.index].value
        side = ("Right", "Left")[column]
        wrist = master_rig.data.bones[f"mixamorig:{side}Hand"].head_local - Vector((0, 0, offset))
        elbow = master_rig.data.bones[f"mixamorig:{side}ForeArm"].head_local - Vector((0, 0, offset))
        axis = (wrist - elbow).normalized()
        across = axis.orthogonal().normalized()
        over = axis.cross(across)
        corners = []
        for loop in polygon.loop_indices:
            d = mesh.vertices[mesh.loops[loop].vertex_index].co - wrist
            corners.append(((math.atan2(d.dot(over), d.dot(across)) / (2 * math.pi)) % 1.0, (d.dot(axis) + 0.085) / 0.167))
        wraps_round = max(u for u, _ in corners) - min(u for u, _ in corners) > 0.5
        for loop, (u, v) in zip(polygon.loop_indices, corners):
            if wraps_round and u > 0.5:
                u -= 1
            layer.uv[loop].vector = (
                column * 0.5 + min(max(u, 0.004), 0.996) * 0.5,
                0.5 + min(max(v, 0.004), 0.996) * 0.5,
            )
    mesh.attributes.remove(mesh.attributes["side"])


def game_material(name, colour, roughness, normal=None, cut_out=False, two_sided=False):
    material = bare_material(name)
    tree = material.node_tree
    shader = tree.nodes["Principled BSDF"]
    texture = tree.nodes.new("ShaderNodeTexImage")
    texture.image = colour
    tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = 0.5
    if normal:
        relief = tree.nodes.new("ShaderNodeTexImage")
        relief.image = normal
        bump = tree.nodes.new("ShaderNodeNormalMap")
        tree.links.new(relief.outputs["Color"], bump.inputs["Color"])
        tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    if cut_out:
        # The glTF exporter reads this pair of nodes as alpha masking at one half.
        threshold = tree.nodes.new("ShaderNodeMath")
        threshold.operation = "GREATER_THAN"
        threshold.inputs[1].default_value = 0.5
        tree.links.new(texture.outputs["Alpha"], threshold.inputs[0])
        tree.links.new(threshold.outputs[0], shader.inputs["Alpha"])
    material.use_backface_culling = not two_sided
    return material


def assign(name, material):
    mesh = collection.objects[name].data
    mesh.materials.clear()
    mesh.materials.append(material)
    for polygon in mesh.polygons:
        polygon.material_index = 0


def bake():
    scene = bpy.context.scene
    engine = scene.render.engine
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    hidden = [o for o in scene.objects if o.name.startswith(("Human", "Fighter.", "Stage."))]
    states = [o.hide_render for o in hidden]
    for obj in hidden:
        obj.hide_render = True
    try:
        colour, reliefs = bake_skin()
    finally:
        scene.render.engine = engine
        for obj, state in zip(hidden, states):
            obj.hide_render = state
    save(colour)
    for image in reliefs.values():
        save(image)
    # The soft relief travels beside the model; the game blends it with the toned one by fitness.
    soft = reliefs["soft"].copy()
    soft.scale(1024, 1024)
    soft.colorspace_settings.name = "Non-Color"
    save_webp(soft, "skin-normal-soft.webp", 92)
    bpy.data.images.remove(soft)

    paint_marks()
    pack_gear_uvs()
    assign("Body", game_material("Skin", colour, 0.5, normal=reliefs["toned"]))
    assign("Shorts", game_material("Shorts", shorts_image(), 0.85, cut_out=True, two_sided=True))
    gear = game_material("Gear", gear_image(), 0.7, two_sided=True)
    for name in ("Wraps", "Hair", "Eyes"):
        assign(name, gear)


bake()
result = "baked"

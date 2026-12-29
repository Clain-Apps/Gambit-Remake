# Builds the extra looks the Gambit panel can put on the fighter: hairstyles, shorts, pants and boxing
# gloves, each fitted to the game fighter's body. They are kept in a collection of their own, which the
# export never picks up. make_fighter.py runs this last; it can also be run alone on a built file.
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

LOOKS = "Fighter looks"
GAME = "Game fighter"
BONE = "mixamorig:"

body = bpy.data.collections[GAME].objects["Body"]
rig = bpy.data.collections[GAME].objects["FighterRig"]


def coordinates(key_block):
    points = np.empty(len(key_block.data) * 3, np.float32)
    key_block.data.foreach_get("co", points)
    return points.reshape(-1, 3).astype(np.float64)


body_keys = {
    key.name: coordinates(key) for key in body.data.shape_keys.key_blocks
    if key.name == "Basis" or key.name.startswith("physique_")
}
basis = body_keys["Basis"]


def bone_groups():
    """The bones that move the body. Asked afresh each time, as hiding skin adds and removes groups."""
    return [group.name.removeprefix(BONE) for group in body.vertex_groups]


def weight_of(*bones):
    """How much of each body point the named bones move."""
    wanted = {i for i, name in enumerate(bone_groups()) if name in bones}
    return np.array([sum(g.weight for g in v.groups if g.group in wanted) for v in body.data.vertices])


def bone_head(name):
    return np.array(rig.data.bones[BONE + name].head_local)


def smooth_step(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def normals_at(mesh, points):
    copy = mesh.copy()
    if copy.shape_keys:
        holder = bpy.data.objects.new("normals", copy)
        holder.shape_key_clear()
        bpy.data.objects.remove(holder)
    copy.vertices.foreach_set("co", np.asarray(points, np.float32).ravel())
    copy.update()
    normals = np.array([vertex.normal for vertex in copy.vertices])
    bpy.data.meshes.remove(copy)
    return normals


# ---------- making objects


def looks_collection():
    old = bpy.data.collections.get(LOOKS)
    if old:
        for obj in list(old.objects):
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)
        bpy.data.collections.remove(old)
    collection = bpy.data.collections.new(LOOKS)
    bpy.data.scenes["Fighters"].collection.children.link(collection)
    return collection


def wear(obj):
    """Hangs a finished part on the skeleton."""
    obj.parent = rig
    obj.matrix_parent_inverse = Matrix()
    modifier = obj.modifiers.new("Armature", "ARMATURE")
    modifier.object = rig
    obj.hide_set(True)
    obj.hide_render = True


def rigid_part(name, vertices, faces, uvs, weights, follows):
    """A part that keeps its shape, moving and growing with the body points it sits on for each physique."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in vertices], [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    groups = {}
    for index, row in enumerate(weights):
        for bone, weight in row.items():
            if bone not in groups:
                groups[bone] = obj.vertex_groups.new(name=BONE + bone)
            groups[bone].add([index], float(weight), "REPLACE")

    points = np.array(vertices)
    here = basis[follows]
    obj.shape_key_add(name="Basis")
    for key_name, body_points in body_keys.items():
        if key_name == "Basis":
            continue
        there = body_points[follows]
        growth = np.linalg.norm(there - there.mean(0)) / np.linalg.norm(here - here.mean(0))
        moved = there.mean(0) + (points - here.mean(0)) * growth
        key = obj.shape_key_add(name=key_name)
        key.data.foreach_set("co", np.asarray(moved, np.float32).ravel())
    wear(obj)
    return obj


def hides(name, unseen):
    """Takes the skin a part covers out of sight while it is worn, so that none can show through it."""
    group_name = "under " + name
    old = body.vertex_groups.get(group_name)
    if old:
        body.vertex_groups.remove(old)
    body.vertex_groups.new(name=group_name).add([int(i) for i in np.flatnonzero(unseen)], 1.0, "REPLACE")
    modifier_name = "Gambit hides " + name
    modifier = body.modifiers.get(modifier_name) or body.modifiers.new(modifier_name, "MASK")
    modifier.vertex_group = group_name
    modifier.invert_vertex_group = True
    modifier.show_viewport = modifier.show_render = False


def material_from(name, pixels, roughness):
    height, width = pixels.shape[:2]
    old = bpy.data.images.get(name)
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new(name, width, height, alpha=True)
    rgba = np.ones((height, width, 4), np.float32)
    rgba[..., :3] = np.clip(pixels, 0, 1)
    image.pixels.foreach_set(rgba.ravel())
    image.pack()

    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    material.use_backface_culling = False
    tree = material.node_tree
    tree.nodes.clear()
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    shader = tree.nodes.new("ShaderNodeBsdfPrincipled")
    texture = tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    shader.inputs["Roughness"].default_value = roughness
    tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    tree.links.new(shader.outputs[0], output.inputs["Surface"])
    return material


# ---------- cloth pictures. Across a picture goes once round a leg, front in the middle; up is hem to waist.


def noise(size, cells, seed):
    random = np.random.default_rng(seed)
    grid = random.random((cells + 1, cells + 1)).astype(np.float32)
    grid[:, -1] = grid[:, 0]
    at = np.linspace(0, cells, size, endpoint=False)
    low, share = at.astype(int), at % 1
    share = share * share * (3 - 2 * share)
    rows = grid[low] * (1 - share)[:, None] + grid[low + 1] * share[:, None]
    return rows[:, low] * (1 - share) + rows[:, low + 1] * share


def cloth(colour, weave, folds, seed, size=512):
    """Plain fabric of one colour, with its grain and soft creases."""
    grain = 1 + (noise(size, 180, seed) - 0.5) * weave
    creases = 1 + (noise(size, 7, seed + 1) - 0.5) * folds + (noise(size, 19, seed + 2) - 0.5) * folds * 0.5
    return np.array(colour, np.float32) / 255 * (grain * creases)[..., None]


def place(size=512):
    v, u = np.mgrid[0:size, 0:size] / size
    return u, v


def stripe(pixels, where, colour):
    pixels[where] = np.array(colour, np.float32) / 255 * (pixels[where].mean(-1, keepdims=True) * 0.6 + 0.75)


def seams(pixels, u, colour=None):
    for side in (0.25, 0.75):
        line = np.abs(u - side) < 0.004
        pixels[line] *= 0.6
        if colour:
            stitches = (np.abs(np.abs(u - side) - 0.012) < 0.0025) & ((np.mgrid[0:512, 0:512][0] // 5) % 2 == 0)
            pixels[stitches] = np.array(colour, np.float32) / 255


def boxing_trunks():
    u, v = place()
    pixels = cloth((158, 24, 30), 0.05, 0.3, 11)
    for side in (0.25, 0.75):
        stripe(pixels, np.abs(u - side) < 0.035, (232, 226, 214))
    stripe(pixels, v > 0.87, (232, 226, 214))
    pixels[(v > 0.87) & (np.sin(u * 2 * math.pi * 90) > 0.6)] *= 0.86
    stripe(pixels, v < 0.035, (232, 226, 214))
    return pixels


def fight_shorts():
    u, v = place()
    pixels = cloth((34, 35, 39), 0.16, 0.12, 21)
    for side in (0.25, 0.75):
        stripe(pixels, np.abs(u - side) < 0.018, (150, 152, 158))
    pixels[v > 0.86] *= 1.35
    pixels[np.abs(v - 0.86) < 0.006] *= 0.55
    pixels[np.abs(v - 0.07) < 0.004] *= 1.6
    seams(pixels, u)
    return pixels


def camo_shorts():
    u, v = place()
    pixels = cloth((112, 108, 74), 0.22, 0.28, 31)
    for colour, cells, level, seed in (((74, 80, 52), 9, 0.56, 32), ((150, 134, 98), 11, 0.63, 33),
                                       ((48, 44, 34), 13, 0.66, 34)):
        patches = noise(512, cells, seed) + (noise(512, 40, seed + 9) - 0.5) * 0.18
        pixels[patches > level] = cloth(colour, 0.22, 0.28, 31)[patches > level]
    pixels[v > 0.91] *= 0.72
    for side in (0.25, 0.75):
        across, up = np.abs(u - side), v - 0.3
        pocket = (across < 0.085) & (np.abs(up) < 0.13)
        pixels[pocket & ((across > 0.078) | (np.abs(up) > 0.12))] *= 0.55
        pixels[pocket & (np.abs(up - 0.07) < 0.008)] *= 0.55
    pixels[v < 0.05] *= 0.8
    return pixels


def gi_pants():
    u, v = place()
    pixels = cloth((214, 208, 194), 0.13, 0.22, 41)
    stripe(pixels, v > 0.93, (38, 34, 34))
    pixels[np.abs(v - 0.93) < 0.004] *= 0.6
    for line in (0.035, 0.05, 0.065):
        pixels[np.abs(v - line) < 0.0025] *= 0.8
    seams(pixels, u)
    return pixels


def jeans():
    u, v = place()
    pixels = cloth((56, 80, 116), 0.28, 0.3, 51)
    pixels *= (1 + 0.07 * np.sign(np.sin((u + v) * 2 * math.pi * 110)))[..., None]
    wear_marks = np.exp(-((v - 0.62) / 0.16) ** 2) * np.exp(-((u - 0.5) / 0.1) ** 2)
    pixels += wear_marks[..., None] * 0.13
    stripe(pixels, v > 0.945, (50, 70, 100))
    pixels[np.abs(v - 0.945) < 0.004] *= 0.55
    stitch = (184, 128, 62)
    for line in (0.962, 0.985, 0.02):
        pixels[(np.abs(v - line) < 0.0025) & (np.sin(u * 2 * math.pi * 120) > -0.2)] = np.array(stitch) / 255
    for middle in (0.3, 0.7):
        pocket = np.abs(np.hypot((u - middle) / 0.14, (v - 0.945) / 0.13) - 1) < 0.022
        pixels[pocket & (v < 0.945)] = np.array(stitch) / 255
    seams(pixels, u, stitch)
    return pixels


# ---------- shorts and pants: the body's own surface, lifted off it and let out


# Heights are in metres from the floor. "ease" is how far the cloth stands off the skin, and "hang" how far
# it falls straight from the widest part of the leg instead of following it (1 is a tube).
LEGWEAR = {
    "Boxing trunks": {"waist": 1.075, "hem": 0.57, "ease": 0.014, "hang": 0.7, "flare": 0.014, "paint": boxing_trunks,
                      "roughness": 0.38},
    "Fight shorts": {"waist": 1.0, "hem": 0.70, "ease": 0.005, "hang": 0.0, "flare": 0.0, "paint": fight_shorts,
                     "roughness": 0.55},
    "Camo shorts": {"waist": 1.03, "hem": 0.47, "ease": 0.014, "hang": 0.75, "flare": 0.012, "paint": camo_shorts,
                    "roughness": 0.9},
    "Gi trousers": {"waist": 1.05, "hem": 0.12, "ease": 0.017, "hang": 0.8, "flare": 0.012, "paint": gi_pants,
                    "roughness": 0.9},
    "Jeans": {"waist": 1.03, "hem": 0.095, "ease": 0.008, "hang": 0.3, "flare": 0.004, "paint": jeans,
              "roughness": 0.8},
}
CROTCH = 0.87


def leg_axis(side, heights):
    """The middle of one leg at each height, following the hip, knee and ankle."""
    joints = [bone_head(side + name) for name in ("Foot", "Leg", "UpLeg")]
    levels = [joint[2] for joint in joints]
    return np.stack([np.interp(heights, levels, [joint[axis] for joint in joints]) for axis in (0, 1)], 1)


def round_the_leg(points):
    """For each point: its leg's middle, its distance from it and the angle round it, the front being 0."""
    is_left = points[:, 0] >= 0
    middle = np.where(is_left[:, None], leg_axis("Left", points[:, 2]), leg_axis("Right", points[:, 2]))
    # Above the crotch the cloth goes round the whole body.
    whole = smooth_step(points[:, 2], CROTCH - 0.04, CROTCH + 0.07)[:, None]
    middle = middle * (1 - whole) + np.array((0.0, -0.015)) * whole
    out = points[:, :2] - middle
    return middle, np.linalg.norm(out, axis=1), np.arctan2(out[:, 0], -out[:, 1]), is_left


def let_out(points, normals, spec, trunk_points):
    """Where the cloth lies for one physique."""
    cloth_points = points + normals * spec["ease"]
    height = points[:, 2]
    middle, radius, angle, is_left = round_the_leg(cloth_points)
    if spec["hang"]:
        # How wide the body is in every direction at every height, so that loose cloth can fall from it.
        sectors = ((angle + math.pi) / (2 * math.pi) * 16).astype(int) % 16
        _, trunk_radius, _, _ = round_the_leg(trunk_points)
        levels = ((height - spec["hem"]) / 0.06).astype(int)
        widest = {}
        for side, sector, level, distance in zip(is_left, sectors, levels, radius):
            if height.min() < 2:
                key = (side, sector, level)
                widest[key] = max(widest.get(key, 0), distance)
        target = radius.copy()
        for i, (side, sector, level) in enumerate(zip(is_left, sectors, levels)):
            near = [widest.get((side, (sector + turn) % 16, level + up), 0) for turn in (-1, 0, 1) for up in (0, 1, 2)]
            target[i] = max(radius[i], sum(sorted(near)[-4:]) / 4)
        down = np.clip((CROTCH - height) / (CROTCH - spec["hem"]), 0, 1)
        loose = spec["hang"] * smooth_step(CROTCH + 0.01 - height, 0.0, 0.14)
        radius = radius + (target - radius) * loose + spec["flare"] * down
        cloth_points[:, 0] = middle[:, 0] + np.sin(angle) * radius
        cloth_points[:, 1] = middle[:, 1] - np.cos(angle) * radius
        # The two legs of the cloth do not pass into each other.
        below = height < CROTCH - 0.03
        cloth_points[below & is_left, 0] = np.maximum(cloth_points[below & is_left, 0], 0.004)
        cloth_points[below & ~is_left, 0] = np.minimum(cloth_points[below & ~is_left, 0], -0.004)
    return cloth_points


def evened(mesh, offsets, rounds, held):
    edges = np.array([edge.vertices for edge in mesh.edges])
    for _ in range(rounds):
        total = np.zeros_like(offsets)
        count = np.zeros(len(offsets))
        for one, other in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, one], offsets[edges[:, other]])
            np.add.at(count, edges[:, one], 1)
        average = total / np.maximum(count, 1)[:, None]
        offsets = np.where(held[:, None], offsets, (offsets + average) / 2)
    return offsets


def make_legwear(name, spec):
    mesh = body.data.copy()
    mesh.name = "Legs." + name
    obj = body.copy()
    obj.data = mesh
    obj.name = "Legs." + name
    obj.modifiers.clear()
    obj.animation_data_clear()
    collection.objects.link(obj)
    for key in list(mesh.shape_keys.key_blocks)[::-1]:
        if key.name not in body_keys:
            obj.shape_key_remove(key)
    for key in mesh.shape_keys.key_blocks:
        key.value = 0

    trunk = weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg",
                      "LeftFoot", "RightFoot") > 0.5
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    doomed = [bm.verts[int(i)] for i in np.flatnonzero(~trunk)]
    bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    for height, keeps_above in ((spec["waist"], False), (spec["hem"], True)):
        bmesh.ops.bisect_plane(
            bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, height), plane_no=(0, 0, 1),
            clear_inner=keeps_above, clear_outer=not keeps_above, dist=1e-5,
        )
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    keys = {key.name: coordinates(key) for key in mesh.shape_keys.key_blocks}
    held = np.zeros(len(mesh.vertices), bool)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    held[[v.index for v in bm.verts if v.is_boundary]] = True
    bm.free()
    for key_name, points in keys.items():
        normals = normals_at(mesh, points)
        shaped = let_out(points, normals, spec, points)
        offsets = evened(mesh, shaped - points, 14 if spec["hang"] else 4, held)
        # Evening out must not sink the cloth into the skin.
        depth = (offsets * normals).sum(1)
        offsets += normals * np.clip(spec["ease"] * 0.8 - depth, 0, None)[:, None]
        mesh.shape_keys.key_blocks[key_name].data.foreach_set("co", np.asarray(points + offsets, np.float32).ravel())
        if key_name == "Basis":
            mesh.vertices.foreach_set("co", np.asarray(points + offsets, np.float32).ravel())

    # The picture's place on each corner.
    shaped = coordinates(mesh.shape_keys.key_blocks[0])
    _, _, angle, _ = round_the_leg(shaped)
    across = angle / (2 * math.pi) + 0.5
    up = (shaped[:, 2] - spec["hem"]) / (spec["waist"] - spec["hem"])
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    layer = mesh.uv_layers.new(name="UVMap")
    for polygon in mesh.polygons:
        corners = [across[mesh.loops[i].vertex_index] for i in polygon.loop_indices]
        is_split = max(corners) - min(corners) > 0.5
        for i, u in zip(polygon.loop_indices, corners):
            vertex = mesh.loops[i].vertex_index
            layer.data[i].uv = (u + 1 if is_split and u < 0.5 else u, float(np.clip(up[vertex], 0.002, 0.998)))
        polygon.use_smooth = True
        polygon.material_index = 0
    mesh.materials.clear()
    mesh.materials.append(material_from("Legs " + name, spec["paint"](), spec["roughness"]))
    wear(obj)

    # Loose cloth shows a little way up the leg, so the skin stays further up inside its hem.
    # A whole face of skin goes when one of its corners does, so the margins are wider than a face.
    margin = 0.04 + 0.04 * spec["hang"]
    hem = spec["hem"] + (margin if spec["hem"] > 0.3 else 0.05)
    hides(name, trunk & (basis[:, 2] > hem) & (basis[:, 2] < spec["waist"] - 0.045))


# ---------- boxing gloves


def hand_weights(side):
    return weight_of(*[name for name in bone_groups() if name.startswith(side + "Hand")])


def clenched_points():
    """Where the body's points are with the fists closed, as they are in the guard stance."""
    data = rig.animation_data_create()
    before = (data.action, bpy.context.scene.frame_current)
    action = bpy.data.actions["fighter.guard"]
    data.action = action
    data.action_slot = action.slots[0]
    scene = bpy.data.scenes["Fighters"]
    scene.frame_set(0)
    keys = body.data.shape_keys.key_blocks
    values = [key.value for key in keys]
    for key in keys:
        key.value = 0
    shown = [(m, m.show_viewport) for m in body.modifiers if m.type == "MASK"]
    for modifier, _ in shown:
        modifier.show_viewport = False
    graph = bpy.context.evaluated_depsgraph_get()
    graph.update()
    mesh = body.evaluated_get(graph).to_mesh()
    points = np.array([v.co for v in mesh.vertices])
    matrices = {side: np.array(rig.pose.bones[BONE + side + "Hand"].matrix) for side in ("Left", "Right")}
    body.evaluated_get(graph).to_mesh_clear()
    for key, value in zip(keys, values):
        key.value = value
    for modifier, was_shown in shown:
        modifier.show_viewport = was_shown
    data.action = before[0]
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    return points, matrices


def ball(centre, half, squareness=0.8):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    for vertex in bm.verts:
        d = np.array(vertex.co)
        vertex.co = Vector(centre + np.sign(d) * np.abs(d) ** squareness * half)
    return bm


def union(parts, voxel):
    """One smooth surface round several overlapping balls."""
    whole = bmesh.new()
    for part in parts:
        mesh = bpy.data.meshes.new("part")
        part.to_mesh(mesh)
        part.free()
        whole.from_mesh(mesh)
        bpy.data.meshes.remove(mesh)
    mesh = bpy.data.meshes.new("union")
    whole.to_mesh(mesh)
    whole.free()
    obj = bpy.data.objects.new("union", mesh)
    bpy.context.scene.collection.objects.link(obj)
    remesh = obj.modifiers.new("Remesh", "REMESH")
    remesh.mode, remesh.voxel_size = "VOXEL", voxel
    smooth = obj.modifiers.new("Smooth", "SMOOTH")
    smooth.factor, smooth.iterations = 0.6, 8
    slim = obj.modifiers.new("Slim", "DECIMATE")
    slim.ratio = 0.25
    graph = bpy.context.evaluated_depsgraph_get()
    result = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    points = [np.array(v.co) for v in result.vertices]
    faces = [list(p.vertices) for p in result.polygons]
    bpy.data.meshes.remove(result)
    return points, faces


def leather():
    u, v = place(256)
    pixels = cloth((150, 26, 28), 0.08, 0.2, 61, 256)
    cuff = cloth((222, 216, 204), 0.1, 0.12, 62, 256)
    cuff[np.abs(v - 0.75) < 0.05] *= 0.25
    pixels[v > 0.5] = cuff[v > 0.5]
    return pixels


def make_gloves():
    posed, matrices = clenched_points()
    vertices, faces, uvs, weights = [], [], [], []
    covered = np.zeros(len(basis), bool)
    follows = np.zeros(len(basis), bool)
    for side in ("Left", "Right"):
        hand = hand_weights(side) > 0.5
        follows |= hand
        thumb = weight_of(*[side + "HandThumb" + n for n in "123"]) > 0.4
        bone = np.array(rig.data.bones[BONE + side + "Hand"].matrix_local)
        inverse = np.linalg.inv(matrices[side])

        def local(points):
            return points @ inverse[:3, :3].T + inverse[:3, 3]

        fist = local(posed[hand & ~thumb])
        thumb_points = local(posed[thumb])
        low, high = fist.min(0), fist.max(0)
        centre, half = (low + high) / 2, (high - low) / 2 + 0.014
        knuckles = centre + (0.0, half[1] * 0.25, 0.0)
        thumb_middle = thumb_points.mean(0)
        parts = [
            ball(centre, half, 0.82),
            ball(knuckles, half * (1.08, 0.85, 1.12), 0.9),
            ball(thumb_middle * 0.75 + centre * 0.25, np.ptp(thumb_points, axis=0) / 2 + 0.02, 0.9),
        ]
        points, glove_faces = union(parts, 0.008)
        first = len(vertices)
        for point in points:
            vertices.append(bone[:3, :3] @ point + bone[:3, 3])
            uvs.append((float(point[0] * 3 % 1), float(0.02 + (point[1] * 3 % 1) * 0.45)))
            weights.append({side + "Hand": 1.0})
        faces += [[first + i for i in face] for face in glove_faces]

        # The cuff: rings round the wrist, turning with the hand at one end and the forearm at the other.
        wrist, elbow = bone_head(side + "Hand"), bone_head(side + "ForeArm")
        back = (elbow - wrist) / np.linalg.norm(elbow - wrist)
        along = (basis - wrist) @ back
        forearm = weight_of(side + "ForeArm", side + "Hand") > 0.5
        side_a = np.cross(back, (0.0, 0.0, 1.0))
        side_a /= np.linalg.norm(side_a)
        side_b = np.cross(back, side_a)
        first = len(vertices)
        stations, around = (-0.035, 0.005, 0.04, 0.08, 0.11), 24
        for index, station in enumerate(stations):
            slice_ = forearm & (np.abs(along - max(station, 0.0)) < 0.04)
            out = (basis[slice_] - wrist) - np.outer(along[slice_], back)
            radius = max(np.percentile(np.linalg.norm(out, axis=1), 92), 0.03) + (0.012 if station < 0.1 else 0.007)
            share = float(np.clip(1 - station / 0.07, 0, 1))
            for turn in range(around):
                angle = turn / around * 2 * math.pi
                vertices.append(wrist + back * station + (side_a * math.cos(angle) + side_b * math.sin(angle)) * radius)
                uvs.append((turn / around, 0.52 + 0.46 * index / (len(stations) - 1)))
                weights.append({side + "Hand": share, side + "ForeArm": 1 - share})
        for ring in range(len(stations) - 1):
            for turn in range(around):
                a, b = first + ring * around + turn, first + ring * around + (turn + 1) % around
                faces.append([a, b, b + around, a + around])
        covered |= hand | (forearm & (along < 0.085))

    obj = rigid_part("Gloves", vertices, faces, uvs, weights, np.flatnonzero(follows))
    # Each hand grows about its own middle, not about the point between the two.
    for key_name, body_points in body_keys.items():
        if key_name == "Basis":
            continue
        moved = np.array(vertices)
        for side, sign in (("Left", 1), ("Right", -1)):
            hand = hand_weights(side) > 0.5
            here, there = basis[hand], body_points[hand]
            growth = np.linalg.norm(there - there.mean(0)) / np.linalg.norm(here - here.mean(0))
            mine = np.array(vertices)[:, 0] * sign > 0
            moved[mine] = there.mean(0) + (moved[mine] - here.mean(0)) * growth
        obj.data.shape_keys.key_blocks[key_name].data.foreach_set("co", np.asarray(moved, np.float32).ravel())
    obj.data.materials.append(material_from("Gloves", leather(), 0.45))
    hides("Gloves", covered)


# ---------- hair


head_points = weight_of("Head") > 0.6
TOP = float(basis[head_points, 2].max())
MIDDLE = np.array((0.0, float(basis[head_points & (basis[:, 2] > TOP - 0.08), 1].mean()), TOP - 0.1))


def hairline(points):
    """The height the hair starts at, for each way round the head from the middle of the forehead."""
    out = points - MIDDLE
    turn = np.abs(np.arctan2(out[:, 0], -out[:, 1]))
    return TOP - np.interp(turn, np.radians((0, 40, 65, 90, 130, 180)), (0.043, 0.040, 0.062, 0.078, 0.125, 0.150))


def scalp():
    """The surface hair grows from, and roots spread evenly over it."""
    body.data.calc_loop_triangles()
    head_triangles = np.array([list(t.vertices) for t in body.data.loop_triangles if all(head_points[list(t.vertices)])])
    surface = BVHTree.FromPolygons([Vector(p) for p in basis], head_triangles.tolist())
    corners = basis[head_triangles]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    random = np.random.default_rng(3)
    chosen = random.choice(len(corners), 30000, p=areas / areas.sum())
    share = random.random((30000, 2))
    share = np.where((share.sum(1) > 1)[:, None], 1 - share, share)
    points = corners[chosen, 0] + (corners[chosen, 1] - corners[chosen, 0]) * share[:, :1] \
        + (corners[chosen, 2] - corners[chosen, 0]) * share[:, 1:]
    return surface, points[points[:, 2] > hairline(points)]


def spread(points, count):
    chosen = [int(np.argmax(points[:, 2]))]
    distance = np.linalg.norm(points - points[chosen[0]], axis=1)
    while len(chosen) < count:
        chosen.append(int(np.argmax(distance)))
        distance = np.minimum(distance, np.linalg.norm(points - points[chosen[-1]], axis=1))
    return points[chosen]


def hugging(surface, point, lift):
    """The place a given height off the head nearest to a point, and which way is out there."""
    spot, normal, _, _ = surface.find_nearest(Vector(point))
    return np.array(spot) + np.array(normal) * lift, np.array(normal)


def lock(mesh, line, width, column, out):
    """A flat strip of hair along a line."""
    first = len(mesh["vertices"])
    for station, centre in enumerate(line):
        along = line[min(station + 1, len(line) - 1)] - line[max(station - 1, 0)]
        side = np.cross(along, out[station])
        side /= np.linalg.norm(side) or 1
        share = station / (len(line) - 1)
        for edge in (-1, 1):
            mesh["vertices"].append(centre + side * edge * width * (1 - share ** 3 * 0.85) / 2)
            # The part of the gear picture the mohawk's hair is painted on.
            mesh["uvs"].append((column * 0.1225 + 0.066 + edge * 0.055, share * 0.5))
    for station in range(len(line) - 1):
        a = first + station * 2
        mesh["faces"].append([a, a + 1, a + 3, a + 2])


def rope(mesh, line, radius, column):
    """A round lock of hair along a line."""
    first, around = len(mesh["vertices"]), 6
    for station, centre in enumerate(line):
        along = line[min(station + 1, len(line) - 1)] - line[max(station - 1, 0)]
        along /= np.linalg.norm(along) or 1
        a = np.cross(along, (0.3, 0.2, 0.93))
        a /= np.linalg.norm(a) or 1
        b = np.cross(along, a)
        share = station / (len(line) - 1)
        thick = radius * (1.0 + 0.16 * math.sin(station * 2.6)) * (0.45 if share == 1 else 1)
        for turn in range(around):
            angle = turn / around * 2 * math.pi
            mesh["vertices"].append(centre + (a * math.cos(angle) + b * math.sin(angle)) * thick)
            mesh["uvs"].append((column * 0.1225 + 0.015 + 0.1 * abs(turn - 3) / 3, share * 0.5))
    for station in range(len(line) - 1):
        for turn in range(around):
            a, b = first + station * around + turn, first + station * around + (turn + 1) % around
            mesh["faces"].append([a, b, b + around, a + around])
    tip = first + (len(line) - 1) * around
    mesh["faces"].append([tip + turn for turn in range(around)])


def combed(surface, root, toward, length, lift, random, stations=6):
    """A line that lies over the head, running the way toward(point) says."""
    point, normal = hugging(surface, root, 0.002)
    line, out = [point], [normal]
    for station in range(1, stations):
        way = toward(point)
        way = way - normal * (way @ normal) + random.normal(0, 0.12, 3)
        way /= np.linalg.norm(way) or 1
        share = station / (stations - 1)
        point, normal = hugging(surface, point + way * length / (stations - 1), 0.002 + lift * math.sin(share * 2.6))
        line.append(point)
        out.append(normal)
    return line, out


def slicked_back(surface, roots, mesh, random):
    for order, root in enumerate(spread(roots, 650)):
        line, out = combed(surface, root, lambda p: np.array((p[0] * 0.6, 1.0, -0.25)), 0.11,
                           0.006 + random.random() * 0.008, random)
        lock(mesh, line, 0.017, order % 4, out)


def top_knot(surface, roots, mesh, random):
    knot, up = hugging(surface, MIDDLE + (0.0, 0.07, 0.11), 0.024)
    for order, root in enumerate(spread(roots, 600)):
        reach = float(np.linalg.norm(knot - root))
        line, out = combed(surface, root, lambda p: knot - p, min(reach * 1.05, 0.14), 0.004, random)
        lock(mesh, line, 0.018, order % 4, out)
    # The knot itself: strips wound round a ball.
    for order in range(70):
        axis = random.normal(0, 1, 3)
        axis /= np.linalg.norm(axis)
        a = np.cross(axis, (0.0, 0.0, 1.0))
        a /= np.linalg.norm(a) or 1
        b = np.cross(axis, a)
        start, radius = random.random() * 6.3, 0.026 + random.random() * 0.008
        turns = [a * math.cos(start + t * 0.7) + b * math.sin(start + t * 0.7) for t in range(6)]
        shift = axis * random.normal(0, 0.012)
        lock(mesh, [knot + up * 0.006 + shift + turn * radius for turn in turns], 0.015, order % 4, turns)


def dreadlocks(surface, roots, mesh, random):
    for order, root in enumerate(spread(roots, 120)):
        point, normal = hugging(surface, root, 0.006)
        line = [point]
        way = np.array((point[0] * 2.0, 1.0, 0.1))
        length = 0.15 + random.random() * 0.09
        lift = 0.007 + random.random() * 0.012
        for station in range(1, 11):
            # Back over the head first, then falling under their own weight.
            fall = min(1.0, station / 7)
            step = way / np.linalg.norm(way) * (1 - fall) + np.array((0.0, 0.0, -1.0)) * fall
            step = step + random.normal(0, 0.14, 3)
            next_point = line[-1] + step / np.linalg.norm(step) * length / 10
            spot, out, _, _ = surface.find_nearest(Vector(next_point))
            spot, out = np.array(spot), np.array(out)
            if (next_point - spot) @ out < lift:
                next_point = spot + out * lift
            line.append(next_point)
        rope(mesh, line, 0.0065 + random.random() * 0.002, order % 4)
    # Short hair underneath, so that no scalp shows between the locks.
    for order, root in enumerate(spread(roots, 260)):
        line, out = combed(surface, root, lambda p: np.array((0.0, 1.0, -0.3)), 0.05, 0.002, random, 4)
        lock(mesh, line, 0.024, order % 4, out)


def make_hair(name, style, surface, roots):
    mesh = {"vertices": [], "faces": [], "uvs": []}
    style(surface, roots, mesh, np.random.default_rng(9))
    obj = rigid_part("Hair." + name, mesh["vertices"], mesh["faces"], mesh["uvs"],
                     [{"Head": 1.0}] * len(mesh["vertices"]), np.flatnonzero(head_points))
    obj.data.materials.append(bpy.data.materials["Gear"])


# ---------- the face: coloured eyes and the part of the skin that flushes


def spiral_picture(size=256):
    """A rainbow wound round the middle of the eye."""
    v, u = np.mgrid[0:size, 0:size] / size * 2 - 1
    radius, angle = np.hypot(u, v), np.arctan2(v, u)
    hue = (angle / (2 * math.pi) + radius * 2.2) % 1.0
    pixels = np.clip(np.abs((hue[..., None] + np.array((0.0, 2 / 3, 1 / 3))) % 1.0 * 6 - 3) - 1, 0, 1)
    arm = np.sin(angle * 2 + radius * 17) > 0.45
    pixels[arm] *= 0.15
    pixels[radius < 0.12] = 0
    return pixels


def red_picture(size=256):
    v, u = np.mgrid[0:size, 0:size] / size * 2 - 1
    radius = np.hypot(u, v)
    pixels = np.zeros((size, size, 3))
    pixels[...] = np.array((0.95, 0.06, 0.02))
    pixels[radius > 0.8] *= 0.45
    pixels[radius < 0.36] = (0.06, 0.0, 0.0)
    return pixels


def make_eyes(name, picture, radius):
    """A disc lying on each eyeball, under the lids, to colour the eye without touching the eyes."""
    eyes = bpy.data.collections[GAME].objects["Eyes"]
    blocks = eyes.data.shape_keys.key_blocks if eyes.data.shape_keys else None
    shapes = {key.name: coordinates(key) for key in blocks if key.name in body_keys} if blocks else {}
    still = shapes.get("Basis", np.array([v.co for v in eyes.data.vertices]))
    surface = BVHTree.FromPolygons([Vector(p) for p in still], [list(p.vertices) for p in eyes.data.polygons])
    vertices, faces, uvs, nearest = [], [], [], []
    rings, around = 5, 24
    for sign in (1, -1):
        mine = still[still[:, 0] * sign > 0]
        front = mine[mine[:, 1] < mine[:, 1].min() + 0.0015].mean(0)
        first = len(vertices)
        for ring in range(rings + 1):
            for turn in range(around if ring else 1):
                angle = turn / around * 2 * math.pi
                offset = np.array((math.cos(angle), 0.0, math.sin(angle))) * radius * ring / rings
                hit = surface.ray_cast(Vector(front + offset + (0.0, -0.03, 0.0)), Vector((0.0, 1.0, 0.0)))[0]
                spot = np.array(hit) if hit else front + offset
                vertices.append(spot + (0.0, -0.0004, 0.0))
                uvs.append((0.5 + 0.5 * math.cos(angle) * ring / rings, 0.5 + 0.5 * math.sin(angle) * ring / rings))
                nearest.append(int(np.argmin(np.linalg.norm(still - spot, axis=1))))
        for turn in range(around):
            faces.append([first, first + 1 + turn, first + 1 + (turn + 1) % around])
        for ring in range(rings - 1):
            for turn in range(around):
                a, b = first + 1 + ring * around + turn, first + 1 + ring * around + (turn + 1) % around
                faces.append([a, a + around, b + around, b])

    obj = rigid_part("Eyes." + name, vertices, faces, uvs, [{"Head": 1.0}] * len(vertices),
                     np.flatnonzero(head_points))
    # Where the eyes have shapes of their own, the discs go with them rather than with the head.
    for key_name, points in shapes.items():
        if key_name != "Basis":
            moved = np.array(vertices) + points[nearest] - still[nearest]
            obj.data.shape_keys.key_blocks[key_name].data.foreach_set("co", np.asarray(moved, np.float32).ravel())
    material = material_from("Eyes " + name, picture, 0.25)
    # Lit from within, so that the colour reads from across the arena.
    tree = material.node_tree
    texture = next(n for n in tree.nodes if n.type == "TEX_IMAGE")
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    tree.links.new(texture.outputs["Color"], shader.inputs["Emission Color"])
    shader.inputs["Emission Strength"].default_value = 0.6
    obj.data.materials.append(material)


def mark_face():
    """How much of each body point is face, for colouring a face that flushes or turns green."""
    old = body.data.attributes.get("Face flush")
    if old:
        body.data.attributes.remove(old)
    chin = MIDDLE[2] - 0.085
    amount = weight_of("Head", "Neck") * smooth_step(basis[:, 2], chin - 0.06, chin + 0.02)
    attribute = body.data.attributes.new("Face flush", "FLOAT", "POINT")
    attribute.data.foreach_set("value", amount.astype(np.float32))


def build_looks():
    for modifier in list(body.modifiers):
        if modifier.type == "MASK":
            body.modifiers.remove(modifier)
    # The shorts and wraps the game wears hide their skin here too.
    for name in ("Shorts", "Wraps"):
        group = body.vertex_groups["under " + name]
        hides_again = body.modifiers.new("Gambit hides " + name, "MASK")
        hides_again.vertex_group = group.name
        hides_again.invert_vertex_group = True

    for name, spec in LEGWEAR.items():
        make_legwear(name, spec)
    make_gloves()
    surface, roots = scalp()
    for name, style in (("Slicked back", slicked_back), ("Top knot", top_knot), ("Dreadlocks", dreadlocks)):
        make_hair(name, style, surface, roots)
    make_eyes("Red", red_picture(), 0.0062)
    make_eyes("Spiral", spiral_picture(), 0.0068)
    mark_face()
    return {obj.name: len(obj.data.polygons) for obj in collection.objects}


collection = looks_collection()
result = build_looks()

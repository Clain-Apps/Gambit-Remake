# Builds what the fighter "Brawler" wears, after the artwork in reference/brawler: the braided mohawk over
# shaved sides, the pointed beard, the torn three-quarter cargos and the laced boots. Each goes into the
# "Fighter looks" collection for the Gambit panel. Run in "Gambit fighters.blend".
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates, hides  # noqa: E402

sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    Shape, basis, body, cloth_weights, gathered_band, grain, joined_to, laced_shoes, leg_middle, lock,
    loft_of_trousers, make, material_from, nearest_points, physiques, plain, points, remeshed, round_leg,
    skin_weights, surface, threads, waist_height, weight_of,
)

random = np.random.default_rng(41)

HEAD = weight_of("Head") > 0.6
TOP = float(points[HEAD, 2].max())
MIDDLE = np.array((0.0, float(points[HEAD & (points[:, 2] > TOP - 0.08), 1].mean()), TOP - 0.1))


def strand_picture(size=512):
    """Pale hairs running up the picture, for the dye to colour."""
    streaks = np.tile(grain(size, 190, 61)[0], (size, 1)) * 0.75 + np.tile(grain(size, 55, 62)[0], (size, 1)) * 0.25
    mottle = 0.85 + grain(size, 40, 63) * 0.3
    return np.clip((0.35 + 1.05 * streaks) * mottle, 0, 1)[..., None] * np.ones(3)


def skin_under(place):
    spot, normal, _, _ = surface.find_nearest(Vector(place))
    return np.array(spot), np.array(normal)


def skin_shell(chosen, cuts, lift_at, uv_at):
    """A second skin over the faces that are chosen, cut finer and lifted off by what lift_at says."""
    bm = bmesh.new()
    made = {}
    for triangle in body.data.loop_triangles:
        corners = list(triangle.vertices)
        if all(HEAD[corners]) and any(chosen(points[i]) for i in corners):
            for i in corners:
                if i not in made:
                    made[i] = bm.verts.new(tuple(points[i]))
            bm.faces.new([made[i] for i in corners])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not chosen(np.array(v.co))], context="VERTS")
    bm.normal_update()
    bm.verts.index_update()
    shape = Shape()
    for vert in bm.verts:
        place = np.array(vert.co)
        shape.vertices.append(place + np.array(vert.normal) * lift_at(place))
        shape.uvs.append(uv_at(place))
    shape.faces += [[v.index for v in face.verts] for face in bm.faces]
    bm.free()
    return shape


# ---------- the shaved sides and the braid


def hairline(place):
    out = place - MIDDLE
    turn = abs(math.degrees(math.atan2(out[0], -out[1])))
    return TOP - np.interp(turn, (0, 35, 55, 68, 82, 100, 125, 150, 180),
                           (0.038, 0.036, 0.055, 0.088, 0.066, 0.072, 0.115, 0.140, 0.145))


def stubble():
    """A see-through speckle over the scalp, so that the skin tone under it still shows."""
    def chosen(place):
        is_ear = place[2] < TOP - 0.07 and abs(place[0]) > 0.079
        return not is_ear and place[2] > hairline(place)

    def uv_at(place):
        out = (place - MIDDLE) / np.linalg.norm(place - MIDDLE)
        from_top = math.acos(np.clip(out[2], -1, 1)) / math.pi
        turn = math.atan2(out[1], out[0])
        return 0.5 + math.cos(turn) * from_top * 0.7, 0.5 + math.sin(turn) * from_top * 0.7

    shape = skin_shell(chosen, 2, lambda place: 0.0007, uv_at)
    size = 1024
    speckle = grain(size, 512, 71) * 0.7 + grain(size, 260, 72) * 0.3
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = (0.12, 0.075, 0.055)
    pixels[..., 3] = np.clip((speckle - 0.42) * 3.2, 0, 0.85)
    old = bpy.data.images.get("Hair Stubble")
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new("Hair Stubble", size, size, alpha=True)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    material = bpy.data.materials.get("Stubble") or bpy.data.materials.new("Stubble")
    material.use_nodes = True
    material.surface_render_method = "DITHERED"
    tree = material.node_tree
    tree.nodes.clear()
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    shader = tree.nodes.new("ShaderNodeBsdfPrincipled")
    texture = tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    shader.inputs["Roughness"].default_value = 0.8
    tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    tree.links.new(texture.outputs["Alpha"], shader.inputs["Alpha"])
    tree.links.new(shader.outputs[0], output.inputs["Surface"])
    return shape, material


# How far out the braid's middle stands from what it lies on, and where its tie sits.
BRAID_LIFT, TIE_HEIGHT, TUFT_END = 0.021, 1.385, 1.30


def braid_path():
    """The line the braid follows: from the forehead over the crown, then hanging down to lie on the back."""
    line = []
    # over the skull, from the hairline to the back of the head
    for degrees in range(-56, 101, 4):
        way = np.array((0.0, math.sin(math.radians(degrees)), math.cos(math.radians(degrees))))
        hit, normal, _, _ = surface.ray_cast(Vector(MIDDLE + way * 0.4), Vector(-way))
        rise = min(1.0, (degrees + 56) / 30)
        line.append(np.array(hit) + np.array(normal) * BRAID_LIFT * (0.45 + 0.55 * rise))
    # down past the neck, standing off it, and onto the back
    top = line[-1]
    levels, depths = [], []
    for z in np.arange(1.30, top[2] - 0.02, 0.02):
        hit, _, _, _ = surface.ray_cast(Vector((0.0, 0.6, z)), Vector((0.0, -1.0, 0.0)))
        levels.append(z)
        depths.append(hit.y + BRAID_LIFT)
    for z in np.arange(top[2] - 0.012, TUFT_END - 0.001, -0.012):
        share = np.clip((top[2] - z) / (top[2] - 1.42), 0, 1)
        hanging = top[1] + (np.interp(1.42, levels, depths) - top[1]) * math.sin(share * math.pi / 2)
        lying = np.interp(z, levels, depths) if z < levels[-1] else 0.0
        line.append(np.array((0.0, max(hanging, lying), z)))
    line = np.array(line)
    # even steps along it
    along = np.concatenate(([0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))))
    steps = np.arange(0, along[-1], 0.004)
    return np.stack([np.interp(steps, along, line[:, axis]) for axis in range(3)], 1)


def braid_frames(line):
    """For each step of the braid, which way is sideways and which way is out from the body."""
    frames = []
    side = np.array((1.0, 0.0, 0.0))
    for i in range(len(line)):
        along = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        along /= np.linalg.norm(along)
        out = np.cross(side, along)
        out /= np.linalg.norm(out)
        if out @ (line[i] - np.array((0.0, MIDDLE[1], min(line[i][2], MIDDLE[2])))) < 0:
            out = -out
        frames.append((side, out))
    return frames


def braided_mohawk():
    line = braid_path()
    frames = braid_frames(line)
    tie = int(np.argmin(np.abs(line[:, 2] - TIE_HEIGHT) + (line[:, 1] < MIDDLE[1]) * 10))
    shape = Shape()
    wave = 0.062
    for strand in range(3):
        rows = []
        for i in range(tie + 1):
            side, out = frames[i]
            turn = i * 0.004 / wave * 2 * math.pi + strand * 2 * math.pi / 3
            # narrower at the forehead and towards the tie
            size = min(1.0, 0.45 + i * 0.004 / 0.07) * (1 - 0.35 * (i / tie) ** 3)
            centre = line[i] + side * math.sin(turn) * 0.0135 * size + out * math.sin(2 * turn) * 0.006 * size
            along = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
            ahead = side * math.cos(turn) * 0.0135 * size * 2 * math.pi / wave + along / np.linalg.norm(along)
            ahead /= np.linalg.norm(ahead)
            one = np.cross(ahead, out)
            one /= np.linalg.norm(one)
            two = np.cross(ahead, one)
            radius = 0.0108 * size * (1 + 0.14 * math.sin(turn * 2 + 1))
            rows.append([
                centre + (one * math.cos(t) + two * math.sin(t)) * radius
                for t in np.arange(10) / 10 * 2 * math.pi
            ])
        shape.grid(rows, uv=lambda i, j: (strand * 0.31 + abs(j - 5) * 0.05, i * 0.004 / 0.12))
    side, out = frames[tie]
    band = [line[tie] + (side * math.cos(t) * 0.017 + out * math.sin(t) * 0.012)
            for t in np.arange(20) / 20 * 2 * math.pi]
    ties = Shape()
    for down in (0.0, 0.006, 0.012):
        ties.tube([p - (0.0, 0.0, down) for p in band], 0.0032, 6, closed=True)
    # the loose end below the tie
    for _ in range(140):
        angle = random.random() * 2 * math.pi
        spread = math.sqrt(random.random())
        way = side * math.cos(angle) * spread + out * math.sin(angle) * spread * 0.7
        points_of = []
        reach = 0.6 + random.random() * 0.4
        for step in range(8):
            share = step / 7
            i = min(tie + 2 + int(share * reach * (len(line) - 3 - tie)), len(line) - 1)
            points_of.append(line[i] + way * (0.007 + 0.017 * math.sin(min(share * 1.5, 1) * math.pi / 2))
                             * (1 - share ** 3 * 0.7))
        lock(shape, points_of, out, 0.006, 0.8, random)

    cap, stubble_material = stubble()
    hair = material_from("Hair Braid", strand_picture(), 0.6, tint=True)
    vertices = np.array(shape.vertices)
    station = np.array([np.argmin(np.linalg.norm(line - v, axis=1)) for v in vertices])
    # What each step of the braid rides on: the head while it lies on the skull, the back below it.
    back = np.flatnonzero((np.abs(points[:, 0]) < 0.03) & (points[:, 1] > -0.02) & (points[:, 2] > 1.28)
                          & (points[:, 2] < 1.62))
    scalp = np.flatnonzero(HEAD)
    on_head = np.clip((line[:, 2] - 1.55) / 0.07, 0, 1)
    on_head[line[:, 1] < MIDDLE[1] + 0.05] = 1
    head_follow, back_follow = nearest_points(line, scalp), nearest_points(line, back)
    follows = np.where(on_head > 0.5, head_follow, back_follow)
    rows = []
    for i in station:
        row = {bone: w * (1 - on_head[i]) for bone, w in skin_weights[back_follow[i]].items()}
        row["Head"] = row.get("Head", 0) + on_head[i]
        rows.append(row)
    braid = make("Hair.Braided mohawk", shape.vertices, shape.faces, shape.uvs, rows, hair, follows[station])

    def add(extra, material, weights_of, follows_of):
        first = len(braid.data.vertices)
        joined_to(braid, extra, material, {})
        for index, row in enumerate(weights_of):
            for bone, weight in row.items():
                name = "mixamorig:" + bone
                group = braid.vertex_groups.get(name) or braid.vertex_groups.new(name=name)
                group.add([first + index], weight, "REPLACE")
        rest = np.array(extra.vertices)
        for name, moved in physiques.items():
            key = braid.data.shape_keys.key_blocks[name]
            placed = coordinates(key)
            placed[first:] = rest + moved[follows_of]
            key.data.foreach_set("co", np.asarray(placed, np.float32).ravel())

    add(ties, material_from("Braid tie", plain((44, 34, 34), 0.3, 66, 64), 0.7),
        [rows[int(np.argmin(np.linalg.norm(vertices - v, axis=1)))] for v in ties.vertices],
        np.full(len(ties.vertices), follows[tie]))
    add(cap, stubble_material, [{"Head": 1.0}] * len(cap.vertices),
        nearest_points(np.array(cap.vertices), scalp))


# ---------- the beard and moustache

LIPS_LOW, LIPS_HIGH, NOSE_BASE = 1.561, 1.579, 1.595
BEARD_POINT = np.array((0.0, -0.152, 1.462))


def beard_top(across):
    """The height the beard reaches up to, this far to the side of the middle of the face."""
    return np.interp(across, (0.0, 0.022, 0.030, 0.040, 0.050, 0.062, 0.072, 0.095),
                     (1.558, 1.561, 1.587, 1.580, 1.577, 1.590, 1.625, 1.650))


def in_beard(place):
    x, y, z = place
    across = abs(x)
    if y > -0.045 or z < 1.515 or across > 0.073:
        return False
    is_moustache = LIPS_HIGH < z < NOSE_BASE - 0.002 - across * 0.12 and across < 0.042
    if not is_moustache and (z > beard_top(across) or (across < 0.029 and LIPS_LOW < z < LIPS_HIGH)):
        return False
    # not the throat, nor the inside of the mouth
    spot, normal = skin_under(place)
    hit, _, _, _ = surface.ray_cast(Vector(spot + normal * 0.002), Vector(normal), 0.025)
    return hit is None and normal[2] > -0.93


def thickness(place):
    x, y, z = place
    chin = math.exp(-((z - 1.54) / 0.028) ** 2 - (x / 0.045) ** 2)
    edge = np.clip((beard_top(abs(x)) - z) / 0.014, 0.12, 1)
    if LIPS_HIGH < z < NOSE_BASE and abs(x) < 0.042:
        return 0.0035
    # close cropped towards the ears
    cropped = np.clip((0.078 - abs(x)) / 0.028, 0.15, 1)
    return 0.0006 + edge * (0.0035 * cropped + 0.006 * chin)


def beard():
    shape = skin_shell(in_beard, 3, thickness, lambda p: (p[0] * 9 + p[1] * 3, p[2] * 8))
    corners = np.array([[shape.vertices[i] for i in face] for face in shape.faces])
    areas = np.array([np.linalg.norm(np.cross(c[1] - c[0], c[2] - c[0])) for c in corners])
    for index in random.choice(len(corners), 2600, p=areas / areas.sum()):
        a, b = random.random(2)
        if a + b > 1:
            a, b = 1 - a, 1 - b
        root = corners[index][0] + (corners[index][1] - corners[index][0]) * a \
            + (corners[index][2] - corners[index][0]) * b
        _, out = skin_under(root)
        x, _, z = root
        chin = math.exp(-((z - 1.535) / 0.022) ** 2 - (x / 0.032) ** 2)
        if z > LIPS_HIGH and abs(x) < 0.040:
            # the moustache sweeps out and down to each side
            way, length = np.array((math.copysign(0.9, x), -0.15, -0.45)), 0.014 + random.random() * 0.012
        elif chin > 0.35:
            # the long hair of the chin gathers to a point
            way, length = BEARD_POINT - root, np.linalg.norm(BEARD_POINT - root) * (0.55 + random.random() * 0.5)
        else:
            inner = min(1, 0.04 / max(abs(x), 0.04)) ** 2
            way, length = np.array((-x * 2.0, -0.25, -1.0)), 0.006 + random.random() * 0.011 * inner
        way = way + random.normal(0, 0.12, 3) * np.linalg.norm(way)
        way /= np.linalg.norm(way)
        line = []
        for step in range(5):
            share = step / 4
            place = root + way * length * share + out * (0.004 if abs(x) < 0.055 else 0.001) * math.sin(share * 2.6)
            spot, normal = skin_under(place)
            if np.linalg.norm(place - spot) < 0.02 and (place - spot) @ normal < 0.001:
                place = spot + normal * 0.001
            line.append(place)
        lock(shape, line, out, 0.0034 + 0.002 * chin, 0.9, random)

    material = material_from("Beard", strand_picture(), 0.7, tint=True)
    places = np.array(shape.vertices)
    open_skin = np.flatnonzero(HEAD & np.array([in_beard(p) for p in points]))
    follows = nearest_points(places, open_skin)
    obj = make("FacialHair.Pointed beard", shape.vertices, shape.faces, shape.uvs,
               [{"Head": 1.0}] * len(shape.vertices), material, follows)
    # It goes with the face under it in every expression.
    keys = body.data.shape_keys.key_blocks
    for key in keys:
        if key.name.startswith("face_"):
            moved = coordinates(key) - basis
            made = obj.shape_key_add(name=key.name)
            made.value = 0
            made.data.foreach_set("co", np.asarray(places + moved[follows], np.float32).ravel())


# ---------- the hand wraps


def maroon_wraps():
    """The game fighter's own wraps in one dark red, as its own two are painted unlike each other."""
    name = "Hands.Maroon wraps"
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.meshes.remove(old.data)
    own = bpy.data.collections["Game fighter"].objects["Wraps"]
    obj = own.copy()
    obj.data = own.data.copy()
    obj.name = obj.data.name = name
    bpy.data.collections["Fighter looks"].objects.link(obj)
    obj.data.materials.clear()
    obj.data.materials.append(material_from(name, plain((92, 30, 34), 0.45, 151), 0.75))
    for polygon in obj.data.polygons:
        polygon.material_index = 0
    obj.hide_set(True)
    obj.hide_render = True


# ---------- torn three-quarter cargos

HEM = 0.435
# Read off the artwork's front, side and back views: height, half width and half depth of one leg.
LEG = (
    (0.40, 0.066, 0.076), (0.47, 0.078, 0.086), (0.53, 0.092, 0.100), (0.60, 0.098, 0.110), (0.68, 0.096, 0.112),
    (0.78, 0.100, 0.116), (0.86, 0.096, 0.114), (0.92, 0.082, 0.102),
)
# The seat, round the whole body: height, half width, half depth and where its middle is.
SEAT = (
    (0.73, 0.050, 0.060, 0.000), (0.79, 0.140, 0.090, -0.002), (0.85, 0.176, 0.108, -0.006),
    (0.91, 0.182, 0.118, -0.008), (0.98, 0.166, 0.116, -0.010), (1.07, 0.152, 0.102, -0.012),
)
# Where the orange stitching runs, as degrees round a leg from the front (90 is its outer side) and height.
STITCHING = (
    ((46, 1.01), (62, 0.90), (58, 0.76), (30, 0.66), (48, 0.57), (42, HEM)),
    ((135, 1.02), (118, 0.93), (108, 0.76), (132, 0.66), (146, 0.56), (138, HEM)),
)


def folds(point):
    """How far the cloth creases in or out here, in metres."""
    x, y, z = point
    turn = round_leg(point) * (1 if x >= 0 else -1)
    wobble = noise.noise(Vector((x * 14, y * 14, z * 9)))
    rolls = math.sin((z + 0.02 * math.sin(turn * 2 + x * 9) + wobble * 0.03) * 2 * math.pi / 0.075)
    shift = math.copysign(abs(rolls) ** 0.6, rolls) * 0.008 * math.exp(-((z - 0.54) / 0.08) ** 2)
    slant = noise.noise(Vector((turn * 2.1 + z * 5, z * 11 - turn * 1.3, x * 3)))
    shift += (1 - abs(slant) * 2.4) * 0.006
    return shift * (0.15 if z > 0.97 else 1)


def cargo_picture(size=1024):
    """Worn black canvas with its stitching. Across goes once round a leg with the front in the middle; up is
    the height from the floor, in the lower nine tenths. The top tenth is the pockets."""
    v, u = (np.mgrid[0:size, 0:size] + 0.5) / size
    pixels = plain((34, 31, 32), 0.34, 131, size)
    stain = np.clip((grain(size, 27, 132) * 0.55 + grain(size, 110, 133) * 0.45 - 0.58) * 3, 0, 1)[..., None]
    pixels = pixels * (1 - stain * 0.4) + np.array((92, 74, 60)) / 255 * stain * 0.4
    height = v / 0.9 * 1.2
    degrees = (u - 0.5) * 360
    orange = np.array((196, 104, 34)) / 255

    def stitched(distance, along):
        """A double row of stitches either side of a line that many metres off."""
        row = (np.abs(distance - 0.0045) < 0.0012) & ((along / 0.011) % 1 < 0.72) & (v < 0.9)
        pixels[row] = orange
        pixels[(distance < 0.0014) & (v < 0.9)] *= 0.6

    for path in STITCHING:
        turns, heights = [t for t, _ in path][::-1], [h for _, h in path][::-1]
        line = np.interp(height, heights, turns)
        off = np.abs(degrees - line) / 360 * 0.6
        stitched(np.where((height >= HEM - 0.03) & (height <= heights[-1]), off, 1), height)
    # the pockets and their flaps, with stitching round the rim
    pocket = v >= 0.9
    across, up = u * 2 % 1, (v - 0.9) / 0.1
    rim = np.minimum(np.minimum(across, 1 - across) * 0.14, np.minimum(up, 1 - up) * 0.19)
    pixels[pocket & (np.abs(rim - 0.012) < 0.0016) & ((across * 13 + up * 17) % 1 < 0.72)] = orange
    return pixels


def torn_cargos():
    mesh = remeshed(loft_of_trousers(LEG, SEAT, HEM), 0.006, 15000)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for vert in bm.verts:
        vert.co += vert.normal * folds(vert.co)
        spot, normal, _, _ = surface.find_nearest(vert.co)
        gap = (vert.co - spot).dot(normal)
        if gap < 0.009 and (vert.co - spot).length < 0.05:
            vert.co += normal * (0.009 - gap)
    bmesh.ops.bisect_plane(
        bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, waist_height(0)),
        plane_no=(0, -0.15, 1), clear_outer=True,
    )
    ragged = lambda p: HEM + noise.noise(Vector((p[0] * 52, p[1] * 52, 1.3))) * 0.022
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < ragged(v.co)], context="VERTS")
    edge = np.array([v.co for v in bm.verts if v.is_boundary and v.co.z < HEM + 0.05])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    cloth = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [list(p.vertices) for p in mesh.polygons])

    def cloth_uv(point):
        turn = round_leg(point)
        return turn / (2 * math.pi) + 0.5, point[2] / 1.2 * 0.9

    shape = Shape()
    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]

    def on_cloth(start, towards, lift):
        hit, normal, _, _ = cloth.ray_cast(Vector(start), Vector(towards).normalized())
        if hit is None:
            hit, normal, _, _ = cloth.find_nearest(Vector(start))
        return np.array(hit) + np.array(normal) * lift

    # a cargo pocket and its flap on the outside of each thigh
    for sign in (1, -1):
        side = "Left" if sign > 0 else "Right"

        def panel(low, high, half_wide, lift, bulge, column):
            rows = []
            for i in range(11):
                up = i / 10
                z = low + (high - low) * up
                row = []
                for j in range(13):
                    across = j / 12 * 2 - 1
                    y = leg_middle(side, z)[1] + 0.012 + across * half_wide
                    rim = max(abs(across), abs(up * 2 - 1))
                    out = 0.001 if rim >= 0.99 else lift + bulge * (1 - rim ** 6)
                    row.append(on_cloth((sign * 0.6, y, z), (-sign, 0, 0), out))
                rows.append(row if sign > 0 else row[::-1])
            shape.grid(rows, closed=False, uv=lambda i, j: (column + j / 12 * 0.49, 0.901 + i / 10 * 0.098))

        panel(0.575, 0.755, 0.066, 0.007, 0.012, 0.0)
        panel(0.74, 0.795, 0.072, 0.017, 0.007, 0.5)
    frayed = Shape()
    threads(frayed, cloth, edge, random)

    band = Shape()
    def cloth_edge(way):
        hit, _, _, _ = cloth.ray_cast(Vector((way[0] * 0.5, way[1] * 0.5 - 0.012, 0.98)), Vector(-way))
        return hit.y if hit else 0.0
    gathered_band(band, cloth, -0.046, 0.002, 0.0015, 52, 0.0026, lambda z: (0.0, -0.012), 0.5,
                  tilt=lambda way: waist_height(cloth_edge(way)))

    cord = Shape()
    front = on_cloth((0.0, -0.6, waist_height(-0.12) - 0.022), (0, 1, 0), 0.008)
    knot = [front + np.array((math.cos(t) * 0.009, -0.003, math.sin(t) * 0.006))
            for t in np.arange(12) / 12 * 2 * math.pi]
    cord.tube(knot, 0.0048, closed=True)
    for sign, length in ((-1, 0.135), (1, 0.115)):
        hang = [on_cloth((sign * (0.008 + 0.020 * s), -0.6, front[2] - length * s), (0, 1, 0), 0.008)
                for s in np.linspace(0, 1, 12)]
        cord.tube(hang, 0.0042)
        cord.tube([hang[-1], hang[-1] + (0.0, 0.0, -0.014)], 0.0065)

    places = np.array(shape.vertices)
    edges_of = bpy.data.meshes.new("edges")
    edges_of.from_pydata([tuple(v) for v in places], [], shape.faces)
    weights, moved, _ = cloth_weights(edges_of, places)
    bpy.data.meshes.remove(edges_of)
    obj = make("Legs.Torn cargos", shape.vertices, shape.faces, shape.uvs, weights,
               material_from("Legs Torn cargos", cargo_picture(), 0.85), growth=1)
    obj.shape_key_add(name="Basis")
    for number, key_name in enumerate(physiques):
        key = obj.shape_key_add(name=key_name)
        key.data.foreach_set("co", np.asarray(places + moved[:, number], np.float32).ravel())
    joined_to(obj, band, material_from("Cargo waistband", plain((28, 26, 28), 0.3, 134), 0.8))
    joined_to(obj, frayed, material_from("Cargo thread", plain((84, 76, 70), 0.4, 135, 64), 0.9))
    joined_to(obj, cord, material_from("Cargo drawstring", plain((92, 88, 86), 0.35, 136, 64), 0.85), {"Hips": 1.0})

    trunk = weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg") > 0.5
    hides(body, "Torn cargos", trunk & (basis[:, 2] > HEM + 0.06) & (basis[:, 2] < 0.97))


# ---------- laced boots


def boots():
    leather = plain((38, 34, 34), 0.45, 141, 512)
    v, u = np.mgrid[0:512, 0:512] / 512
    for line in (0.12, 0.38, 0.62, 0.88):
        leather[np.abs(u - line - 0.04 * np.sin(v * 9)) < 0.005] *= 0.5
    leather[np.abs(v - 0.96) < 0.012] *= 0.6
    leather *= np.clip(0.85 + grain(512, 9, 142)[..., None] * 0.34, 0, 1.1)
    laced_shoes("Boots", 0.195, 0.024, 1.0, 0.0, leather, (66, 56, 50), (70, 64, 62), 0.6)


for build in (braided_mohawk, beard, maroon_wraps, torn_cargos, boots):
    build()
result = {
    name: len(bpy.data.objects[name].data.polygons)
    for name in ("Hair.Braided mohawk", "FacialHair.Pointed beard", "Legs.Torn cargos", "Feet.Boots")
}

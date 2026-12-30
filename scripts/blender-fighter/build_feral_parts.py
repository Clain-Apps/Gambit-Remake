# Builds what the fighter "Feral" wears, after the artwork in reference/feral: the shaggy mullet over shaved
# sides, the thin moustache and goatee, and the baggy joggers patched and sewn up with yellow thread. Each
# goes into the "Fighter looks" collection for the Gambit panel. Run in "Gambit fighters.blend".
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    HEAD, MIDDLE, TOP, Shape, basis, body, cloth_of, cloth_uv, follow_face, gathered_band, grain, hide_under,
    joined_to, leg_middle, lock, make, material_from, nearest_points, on_cloth, plain, points, skin_shell,
    skin_under, skin_weights, strand_picture, stubble, surface, swept_line, trouser_surface, trousers, waistband,
)

random = np.random.default_rng(83)


# ---------- the shaggy mullet


def hairline(place):
    """The shaved line: high up the sides, so that only the top and the back keep their length."""
    out = place - MIDDLE
    turn = abs(math.degrees(math.atan2(out[0], -out[1])))
    return TOP - np.interp(turn, (0, 35, 55, 68, 82, 100, 125, 150, 180),
                           (0.038, 0.036, 0.055, 0.088, 0.066, 0.072, 0.115, 0.140, 0.145))


def shaggy_picture(size=512):
    """Strands running up the picture: darker at the root, paler towards the tip."""
    v = np.mgrid[0:size, 0:size][0] / size
    return np.clip(strand_picture(size) * (0.5 + 0.75 * np.clip(v * 1.4, 0, 1))[..., None], 0, 1)


def roots_between(low_turn, high_turn, wide, count):
    """Places spread evenly over the unshaved strip of the scalp, from the front (-) to the nape (+)."""
    body.data.calc_loop_triangles()
    scalp = np.array([list(t.vertices) for t in body.data.loop_triangles if all(HEAD[list(t.vertices)])])
    corners = points[scalp]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    chosen = random.choice(len(corners), 50000, p=areas / areas.sum())
    share = random.random((50000, 2))
    share = np.where((share.sum(1) > 1)[:, None], 1 - share, share)
    places = corners[chosen, 0] + (corners[chosen, 1] - corners[chosen, 0]) * share[:, :1] \
        + (corners[chosen, 2] - corners[chosen, 0]) * share[:, 1:]
    out = places - MIDDLE
    degrees = np.degrees(np.arctan2(out[:, 1], out[:, 2]))
    above = np.array([place[2] > hairline(place) for place in places])
    places = places[above & (np.abs(places[:, 0]) < wide) & (degrees > low_turn) & (degrees < high_turn)]
    spread = [int(np.argmax(places[:, 2]))]
    distance = np.linalg.norm(places - places[spread[0]], axis=1)
    while len(spread) < count:
        spread.append(int(np.argmax(distance)))
        distance = np.minimum(distance, np.linalg.norm(places - places[spread[-1]], axis=1))
    return places[spread]


def hanging_line(root, drop_to, stations=12):
    """A long wavy lock from the back of the head, lying down over the neck and the top of the back."""
    spot, normal = skin_under(root)
    line = [spot + normal * 0.004]
    wave = random.random() * 6.3
    length = line[0][2] - drop_to
    for station in range(1, stations):
        share = station / (stations - 1)
        z = line[0][2] - length * share
        hit, _, _, _ = surface.ray_cast(Vector((line[0][0] * (1 - share * 0.35), 0.6, z)), Vector((0.0, -1.0, 0.0)))
        behind = hit.y if hit else 0.0
        stand = 0.012 + 0.02 * math.sin(min(share * 1.3, 1) * math.pi)
        y = max(behind + stand, line[0][1] + 0.035 * math.sin(share * math.pi / 2) - 0.02 * share)
        x = line[0][0] * (1 - share * 0.35) + math.sin(share * 11 + wave) * 0.014 * share + (root[0] * 0.5) * share * share
        line.append(np.array((x, y + math.cos(share * 10 + wave) * 0.010 * share, z)))
    return line, np.array((0.0, 1.0, 0.3))


def shaggy_mullet():
    shape = Shape()
    # the choppy fringe, thrown forward over the forehead
    for root in roots_between(-75, -12, 0.052, 210):
        line, out = swept_line(root, (random.normal(0, 0.3), -1.0, 0.25), 0.040 + random.random() * 0.040, 0.014,
                               0.75, random)
        lock(shape, line, out, 0.0065 + random.random() * 0.004, 1.0, random)
    # spikes standing over the crown
    for root in roots_between(-35, 45, 0.050, 300):
        line, out = swept_line(root, (random.normal(0, 0.3), random.normal(0.5, 0.4), 0.55),
                               0.042 + random.random() * 0.038, 0.018, 0.45, random)
        lock(shape, line, out, 0.006 + random.random() * 0.004, 1.0, random)
    # the long tail at the back
    for root in roots_between(20, 130, 0.060, 190):
        line, out = hanging_line(root, 1.420 + abs(root[0]) * 1.2 + random.random() * 0.130)
        lock(shape, line, out, 0.010 + random.random() * 0.010, 1.0, random)
    # short hair underneath, so that no scalp shows where the long locks part
    for root in roots_between(-70, 130, 0.052, 260):
        line, out = swept_line(root, (0.0, 0.8, -0.2), 0.028, 0.008, 0.2, random, 5)
        lock(shape, line, out, 0.015, 0.5, random)

    cap, stubble_material = stubble(hairline)
    vertices = np.array(shape.vertices)
    scalp = np.flatnonzero(HEAD)
    back = np.flatnonzero((np.abs(points[:, 0]) < 0.09) & (points[:, 1] > -0.02) & (points[:, 2] > 1.36)
                          & (points[:, 2] < 1.66))
    # The head carries the hair; where it hangs below the skull it goes more and more with the back.
    on_head = np.clip((vertices[:, 2] - 1.50) / 0.10, 0, 1)
    on_head[vertices[:, 1] < MIDDLE[1] + 0.06] = 1
    head_follow, back_follow = nearest_points(vertices, scalp), nearest_points(vertices, back)
    rows = []
    for share, under in zip(on_head, back_follow):
        row = {bone: w * (1 - share) for bone, w in skin_weights[under].items()}
        row["Head"] = row.get("Head", 0) + share
        rows.append(row)
    hair = material_from("Hair Shaggy", shaggy_picture(), 0.65, tint=True)
    obj = make("Hair.Shaggy mullet", shape.vertices, shape.faces, shape.uvs, rows, hair,
               np.where(on_head > 0.5, head_follow, back_follow))
    joined_to(obj, cap, stubble_material, {"Head": 1.0})


# ---------- the moustache and goatee


def in_stubble(place):
    """The shadow of a beard: along the jaw, round the mouth and on the chin."""
    x, y, z = place
    across = abs(x)
    if y > -0.055 or z < 1.517 or across > 0.068:
        return False
    moustache = 1.579 < z < 1.593 - across * 0.1 and across < 0.034
    top = np.interp(across, (0.0, 0.022, 0.030, 0.040, 0.055, 0.068), (1.558, 1.561, 1.580, 1.565, 1.565, 1.595))
    if not moustache and (z > top or (across < 0.029 and 1.561 < z < 1.579)):
        return False
    spot, normal = skin_under(place)
    hit, _, _, _ = surface.ray_cast(Vector(spot + normal * 0.002), Vector(normal), 0.025)
    return hit is None and normal[2] > -0.93


def goatee():
    shape = skin_shell(in_stubble, 3, lambda place: 0.0008, lambda p: (p[0] * 9 + p[1] * 3, p[2] * 8))
    shadow = len(shape.faces)
    open_skin = np.flatnonzero(HEAD & np.array([in_stubble(p) for p in points]))
    # hairs: a thin moustache, and a short pointed tuft on the chin
    for index in random.choice(len(open_skin), 800):
        root = points[open_skin[index]] + random.normal(0, 0.002, 3)
        spot, out = skin_under(root)
        x, _, z = spot
        if 1.579 < z < 1.594 and abs(x) < 0.033:
            way, length = np.array((math.copysign(1.0, x), -0.1, -0.35)), 0.004 + random.random() * 0.005
        elif z < 1.556 and abs(x) < 0.024:
            way, length = np.array((-x * 6, -0.45, -1.0)), 0.005 + random.random() * 0.009
        else:
            continue
        way = way / np.linalg.norm(way) + random.normal(0, 0.12, 3)
        line = [spot + out * 0.001 + way * length * s + out * 0.002 * math.sin(s * 2.6) for s in np.linspace(0, 1, 4)]
        lock(shape, line, out, 0.0013, 0.7, random)

    size = 512
    speckle = grain(size, 256, 85) * 0.7 + grain(size, 120, 86) * 0.3
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = (0.09, 0.055, 0.038)
    pixels[..., 3] = np.clip((speckle - 0.48) * 3.0, 0, 0.75)
    old = bpy.data.images.get("Beard Shadow")
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new("Beard Shadow", size, size, alpha=True)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    shaded = stubble_material_from("Beard shadow", image)

    hair = material_from("Goatee", strand_picture(), 0.7, tint=True)
    places = np.array(shape.vertices)
    follows = nearest_points(places, open_skin)
    obj = make("FacialHair.Goatee", shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(shape.vertices),
               hair, follows)
    obj.data.materials.append(shaded)
    for polygon in obj.data.polygons[:shadow]:
        polygon.material_index = 1
    follow_face(obj, places, follows)


def stubble_material_from(name, image):
    """A see-through picture laid on the skin."""
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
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
    return material


# ---------- the stitched joggers

# Height, half width and half depth of one leg, then of the seat round the whole body with where its middle is.
LEG = (
    (0.15, 0.056, 0.062), (0.19, 0.064, 0.072), (0.24, 0.104, 0.112), (0.34, 0.112, 0.124), (0.48, 0.108, 0.124),
    (0.62, 0.106, 0.124), (0.76, 0.112, 0.128), (0.86, 0.106, 0.122), (0.92, 0.084, 0.104),
)
SEAT = (
    (0.73, 0.052, 0.062, 0.000), (0.79, 0.146, 0.092, -0.002), (0.85, 0.182, 0.110, -0.006),
    (0.91, 0.186, 0.120, -0.008), (0.98, 0.170, 0.118, -0.010), (1.07, 0.154, 0.104, -0.012),
)
CUFF = 0.15
# Seams sewn up with thread, as degrees round a leg from the front (90 is its outer side) and height.
SEWN = (
    ((-42, 0.85), (-10, 0.82), (22, 0.79), (28, 0.68), (22, 0.56), (32, 0.44), (30, 0.40)),
    ((158, 0.76), (168, 0.62), (156, 0.48), (166, 0.34), (158, 0.22), (162, CUFF)),
)
# Strips of yellow tape sewn flat.
TAPE = (
    ((78, 1.02), (66, 0.95), (68, 0.87)),
    ((62, 0.33), (50, 0.26), (58, 0.19), (70, CUFF)),
)


def jogger_picture(size=1024):
    """Crumpled black nylon with yellow stitching. Across goes once round a leg with the front in the middle;
    up is the height, in the lower nine tenths. The top tenth is the knee patch."""
    v, u = (np.mgrid[0:size, 0:size] + 0.5) / size
    pixels = plain((34, 31, 33), 0.35, 191, size)
    dust = np.clip((grain(size, 21, 192) * 0.6 + grain(size, 80, 193) * 0.4 - 0.55) * 3, 0, 1)[..., None]
    pixels = pixels * (1 - dust * 0.4) + np.array((84, 68, 56)) / 255 * dust * 0.4
    height = v / 0.9 * 1.2
    degrees = (u - 0.5) * 360
    thread = np.array((134, 132, 46)) / 255
    legs = v < 0.9

    def off(path):
        turns, heights = [t for t, _ in path], [h for _, h in path]
        order = np.argsort(heights)
        line = np.interp(height, np.array(heights)[order], np.array(turns)[order])
        within = (height >= min(heights)) & (height <= max(heights)) & legs
        return np.where(within, (degrees - line) / 360 * 0.62, 1)

    for path in SEWN:
        distance = off(path)
        pixels[np.abs(distance) < 0.0016] = thread * 0.75
        pixels[(np.abs(distance) < 0.009) & ((height / 0.022) % 1 < 0.16)] = thread
    for path in TAPE:
        pixels[np.abs(off(path)) < 0.0045] = thread * 0.85
    # the patch over the left knee: faded brown cloth, sewn round
    patch = v >= 0.9
    across, up = u, (v - 0.9) / 0.1
    pixels[patch] = pixels[patch] * 0.3 + np.array((74, 58, 44)) / 255 * 0.7
    edge_u = np.minimum(across, 1 - across) * 0.13
    edge_v = np.minimum(up, 1 - up) * 0.12
    rim = np.minimum(edge_u, edge_v)
    pixels[patch & (np.abs(rim - 0.009) < 0.0011)] = thread * 0.8
    crossing = ((across * 0.13 + up * 0.12) / 0.018) % 1 < 0.16
    pixels[patch & (rim < 0.017) & crossing] = thread
    return pixels


def stitched_joggers():
    mesh = trouser_surface(LEG, SEAT, CUFF, ((0.24, 0.07, 0.012), (0.40, 0.10, 0.006), (0.56, 0.09, 0.006)), 2400)
    # big sharp creases, as stiff nylon folds
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for vert in bm.verts:
        x, y, z = vert.co
        crease = noise.noise(Vector((x * 6, y * 6, z * 12 + math.atan2(y, x - math.copysign(0.1, x)) * 1.6)))
        fade = np.clip((0.95 - z) / 0.15, 0, 1) * np.clip((z - CUFF - 0.03) / 0.06, 0, 1)
        vert.co += vert.normal * max((abs(crease) * 2 - 0.45) * 0.022, -0.006) * fade
        spot, normal, _, _ = surface.find_nearest(vert.co)
        gap = (vert.co - spot).dot(normal)
        if gap < 0.008 and (vert.co - spot).length < 0.05:
            vert.co += normal * (0.008 - gap)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    cloth = cloth_of(mesh)
    shape = Shape()
    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]
    creased = len(shape.faces)

    rows = []
    for i in range(9):
        z = 0.375 + 0.135 * i / 8
        rows.append([on_cloth(cloth, (leg_middle("Left", z)[0] + (j / 8 - 0.5) * 0.12, -0.6, z), (0, 1, 0), 0.0035)
                     for j in range(9)])
    shape.grid(rows, closed=False, uv=lambda i, j: (0.02 + j / 8 * 0.96, 0.902 + i / 8 * 0.096))
    for side in ("Left", "Right"):
        gathered_band(shape, cloth, CUFF - 0.006, CUFF + 0.048, 0.0015, 24, 0.0026,
                      lambda z: tuple(leg_middle(side, z)), 0.09)

    obj = trousers("Stitched joggers", shape, jogger_picture(), 0.72)
    # the creases show as flat facets
    for polygon in obj.data.polygons[:creased]:
        polygon.use_smooth = False
    joined_to(obj, *waistband(cloth, (30, 27, 29), "Stitched joggers", 0.0034))
    hide_under("Stitched joggers", CUFF)


for build in (shaggy_mullet, goatee, stitched_joggers):
    build()
result = {
    name: len(bpy.data.objects[name].data.polygons)
    for name in ("Hair.Shaggy mullet", "FacialHair.Goatee", "Legs.Stitched joggers")
}

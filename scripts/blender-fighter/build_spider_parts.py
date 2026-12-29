# Builds what the fighter "Spider" wears, after the artwork in reference/spider: the side-swept hair dyed at
# the tips, and the torn black shorts slit up each side over purple tights. Both go into the "Fighter looks"
# collection for the Gambit panel. Run in "Gambit fighters.blend".
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import hides  # noqa: E402

sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    Shape, basis, body, cloth_weights, gathered_band, grain, leg_middle, make, material_from, nearest_points,
    physiques, plain, points, remeshed, surface, waist_room, weight_of,
)

random = np.random.default_rng(29)

# ---------- the side-swept hair

HEAD = weight_of("Head") > 0.6
TOP = float(points[HEAD, 2].max())
MIDDLE = np.array((0.0, float(points[HEAD & (points[:, 2] > TOP - 0.08), 1].mean()), TOP - 0.1))


def hair_picture(size=512):
    """Strands running up the picture: black at the root, pale towards the tip, where the dye takes."""
    v = np.mgrid[0:size, 0:size][0] / size
    streaks = grain(size, 160, 41)[0]
    strands = 0.55 + 0.9 * np.tile(streaks, (size, 1))
    dyed = np.clip((v - 0.62 - (np.tile(grain(size, 40, 43)[0], (size, 1)) - 0.5) * 0.45) / 0.3, 0, 1)
    pale = 0.035 + dyed * 0.965
    return np.clip(pale * strands, 0, 1)[..., None] * np.ones(3)


def lock(shape, line, outward, width, dye_reach):
    """A narrow strip of hair along a line, pointed at its end. dye_reach is how far up the picture it goes."""
    rows = []
    for station, centre in enumerate(line):
        along = line[min(station + 1, len(line) - 1)] - line[max(station - 1, 0)]
        side = np.cross(along, outward)
        side /= np.linalg.norm(side) or 1
        share = station / (len(line) - 1)
        half = width * (1 - share ** 2 * 0.94) / 2
        rows.append([centre - side * half, centre + outward * half * 0.5, centre + side * half])
    column = random.random() * 0.8
    shape.grid(rows, closed=False, uv=lambda i, j: (column + j * 0.08, i / (len(line) - 1) * dye_reach))


def swept_line(root, way, length, lift, fall, stations=9):
    """From a root, running the way given, standing off the head and then dropping towards its end."""
    spot, normal, _, _ = surface.find_nearest(Vector(root))
    point, out = np.array(spot), np.array(normal)
    line = [point + out * 0.002]
    way = np.array(way, float)
    way /= np.linalg.norm(way)
    for station in range(1, stations):
        share = station / (stations - 1)
        step = way + out * (0.9 * (1 - share * 2)) + np.array((0.0, 0.0, -fall * share * share * 2.2))
        step = step + random.normal(0, 0.09, 3)
        point = line[-1] + step / np.linalg.norm(step) * length / (stations - 1)
        spot, normal, _, _ = surface.find_nearest(Vector(point))
        spot, out = np.array(spot), np.array(normal)
        clearance = 0.003 + lift * math.sin(min(share * 1.5, 1) * math.pi / 2)
        if (point - spot) @ out < clearance:
            point = spot + out * clearance
        line.append(point)
    return line, out


def side_sweep():
    # Hair grows on a broad strip over the top of the head; the sides stay shaved.
    body.data.calc_loop_triangles()
    scalp = np.array([
        list(t.vertices) for t in body.data.loop_triangles if all(HEAD[list(t.vertices)])
    ])
    corners = points[scalp]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    chosen = random.choice(len(corners), 60000, p=areas / areas.sum())
    share = random.random((60000, 2))
    share = np.where((share.sum(1) > 1)[:, None], 1 - share, share)
    roots = corners[chosen, 0] + (corners[chosen, 1] - corners[chosen, 0]) * share[:, :1] \
        + (corners[chosen, 2] - corners[chosen, 0]) * share[:, 1:]
    out = roots - MIDDLE
    turn = np.degrees(np.abs(np.arctan2(out[:, 0], -out[:, 1])))
    hairline = TOP - np.interp(turn, (0, 40, 70, 110, 150, 180), (0.042, 0.038, 0.040, 0.050, 0.095, 0.115))
    # narrower on the side the hair falls away from
    on_top = (roots[:, 0] > -0.036) & (roots[:, 0] < 0.052) & (roots[:, 2] > hairline)
    roots = roots[on_top]
    spread = [int(np.argmax(roots[:, 2]))]
    distance = np.linalg.norm(roots - roots[spread[0]], axis=1)
    while len(spread) < 900:
        spread.append(int(np.argmax(distance)))
        distance = np.minimum(distance, np.linalg.norm(roots - roots[spread[-1]], axis=1))

    shape = Shape()
    front_edge = MIDDLE[1] - 0.045
    for root in roots[spread]:
        is_fringe = root[1] < front_edge and root[2] > TOP - 0.06
        is_crown = root[1] > MIDDLE[1] + 0.075
        if is_fringe:
            # forward and across, to hang over the fighter's left brow
            way, length, lift, fall = (0.55, -0.66, 0.1), 0.105 + random.random() * 0.065, 0.028, 1.15
        elif is_crown:
            # back and across, standing up in spikes and lying down towards the nape
            way, length, lift, fall = (0.4, 0.75, 0.35), 0.06 + random.random() * 0.075, 0.022, 0.7
        else:
            way, length, lift, fall = (0.45, -0.85, 0.2), 0.09 + random.random() * 0.06, 0.038, 0.6
        line, out = swept_line(root, way, length, lift * (0.5 + random.random()), fall)
        lock(shape, line, out, 0.009 + random.random() * 0.006, 0.45 + length * (6.0 if is_fringe else 3.6))
    # locks laid back from just ahead of the crown, over the line where the fringe and the back part
    for root in roots[spread]:
        if MIDDLE[1] + 0.015 < root[1] < MIDDLE[1] + 0.085:
            line, out = swept_line(root, (0.3, 0.9, 0.45), 0.075 + random.random() * 0.04, 0.026, 0.45)
            lock(shape, line, out, 0.012, 0.6)
    # short hair underneath, so that no scalp shows where the long locks part
    for root in roots[spread[:300]]:
        line, out = swept_line(root, (0.3, 0.9, 0.2), 0.035, 0.009, 0.2, 5)
        lock(shape, line, out, 0.014, 0.4)
    material = material_from("Hair Side sweep", hair_picture(), 0.75, tint=True)
    follows = nearest_points(np.array(shape.vertices), np.flatnonzero(HEAD))
    make("Hair.Side sweep", shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(shape.vertices),
         material, follows)


# ---------- torn shorts over tights

# Read off the artwork's front, side and back views: height, half width and half depth of one leg.
LEG = (
    (0.45, 0.106, 0.118), (0.56, 0.104, 0.116), (0.66, 0.100, 0.114), (0.76, 0.096, 0.114),
    (0.86, 0.092, 0.112), (0.92, 0.080, 0.100),
)
# The seat, round the whole body: height, half width, half depth and where its middle is.
SEAT = (
    (0.73, 0.050, 0.060, 0.000), (0.79, 0.140, 0.090, -0.002), (0.85, 0.176, 0.108, -0.006),
    (0.91, 0.180, 0.118, -0.008), (0.98, 0.164, 0.116, -0.010), (1.07, 0.150, 0.102, -0.012),
)
HEM, SLIT_TOP, TIGHTS_END = 0.475, 0.66, 0.29


def waist_height(y):
    """The band sits lower in front, under the belly, than at the back."""
    return 1.03 + 0.16 * np.clip(y, -0.16, 0.11)


def loft_of_shorts():
    bm = bmesh.new()

    def loft(rows):
        made = [[bm.verts.new(tuple(p)) for p in row] for row in rows]
        around = len(made[0])
        for low, high in zip(made, made[1:]):
            for j in range(around):
                bm.faces.new((low[j], low[(j + 1) % around], high[(j + 1) % around], high[j]))
        bm.faces.new(list(reversed(made[0])))
        bm.faces.new(made[-1])

    turns = np.arange(48) / 48 * 2 * math.pi
    heights = [h for h, _, _ in LEG]
    for side, sign in (("Left", 1), ("Right", -1)):
        rows = []
        for z in np.arange(HEM - 0.03, 0.921, 0.012):
            wide = np.interp(z, heights, [w for _, w, _ in LEG])
            deep = np.interp(z, heights, [d for _, _, d in LEG])
            middle = leg_middle(side, z)
            x = sign * max(abs(middle[0]) + 0.014 * np.clip((0.8 - z) / 0.3, 0, 1), wide * 0.6)
            rows.append([(x + wide * math.sin(t), middle[1] + 0.006 - deep * math.cos(t), z) for t in turns])
        loft(rows)
    rows = []
    levels = [h for h, *_ in SEAT]
    for z in np.arange(0.74, 1.07, 0.012):
        wide, deep, middle = (np.interp(z, levels, [row[i] for row in SEAT]) for i in (1, 2, 3))
        share = float(np.clip((z - 0.84) / 0.12, 0, 1))
        if share:
            room, front, back = waist_room(min(z, 1.03))
            wide += max(room + 0.010 - wide, 0) * share
            front = (middle - deep) + min(front - 0.010 - (middle - deep), 0) * share
            back = (middle + deep) + max(back + 0.010 - (middle + deep), 0) * share
            middle, deep = (front + back) / 2, (back - front) / 2
        rows.append([(wide * math.sin(t), middle - deep * math.cos(t), z) for t in turns])
    loft(rows)
    mesh = bpy.data.meshes.new("loft")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def slit_edge(point):
    """How far inside the slit up the outer side of a leg this point is: above nothing is cut."""
    x, y, z = point
    if z >= SLIT_TOP:
        return -1.0
    side, sign = ("Left", 1) if x >= 0 else ("Right", -1)
    middle = leg_middle(side, z)
    turn = math.atan2(y - middle[1] - 0.025, sign * (x - middle[0]))
    opening = 0.48 * (SLIT_TOP - z) / (SLIT_TOP - HEM)
    return opening - abs(turn)


def ragged_hem(point):
    return HEM + noise.noise(Vector((point[0] * 45, point[1] * 45, 3.1))) * 0.016


def shorts_picture(size=1024):
    """Washed out black cotton, stained brown in patches."""
    pixels = plain((34, 30, 33), 0.3, 51, size)
    stain = np.clip((grain(size, 23, 53) * 0.5 + grain(size, 90, 54) * 0.5 - 0.58) * 3.5, 0, 1)[..., None]
    pixels = pixels * (1 - stain * 0.55) + np.array((88, 66, 48)) / 255 * stain * 0.55
    faded = np.clip((grain(size, 6, 55) - 0.55) * 2.5, 0, 1)[..., None]
    return pixels * (1 + faded * 0.2)


def threads(shape, cloth, edge_points):
    """Loose threads hanging from a torn edge."""
    for _ in range(420):
        start = edge_points[random.integers(len(edge_points))]
        spot, normal, _, _ = cloth.find_nearest(Vector(start))
        normal = np.array(normal)
        across = np.cross(normal, (0.0, 0.0, 1.0))
        across /= np.linalg.norm(across) or 1
        root = start + normal * 0.0008
        tip = root + np.array((0.0, 0.0, -(0.005 + random.random() ** 3 * 0.024))) + across * random.normal(0, 0.004)
        first = len(shape.vertices)
        shape.vertices += [root - across * 0.0009, root + across * 0.0009, tip]
        shape.uvs += [(0.5, 0.5)] * 3
        shape.faces.append([first, first + 1, first + 2])


def clear_of_skin(vert):
    """Keeps the cloth outside the leg and the tights on it."""
    spot, normal, _, _ = surface.find_nearest(vert.co)
    gap = (vert.co - spot).dot(normal)
    if gap < 0.009 and (vert.co - spot).length < 0.05:
        vert.co += normal * (0.009 - gap)


def torn_shorts():
    mesh = remeshed(loft_of_shorts(), 0.006, 14000)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for vert in bm.verts:
        x, y, z = vert.co
        side = "Left" if x >= 0 else "Right"
        middle = leg_middle(side, z) if z < 0.73 else np.array((0.0, -0.01))
        turn = math.atan2(x - middle[0], -(y - middle[1]))
        hanging = noise.noise(Vector((turn * 3.1 + x * 4, z * 2.5, 0.7))) * 0.008
        crease = (1 - abs(noise.noise(Vector((turn * 2 + z * 6, z * 13 - turn, x * 3)))) * 2.4) * 0.005
        vert.co += vert.normal * (hanging + crease) * (0.2 if z > 0.97 else 1)
        clear_of_skin(vert)
    bmesh.ops.bisect_plane(
        bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, waist_height(0)),
        plane_no=(0, -0.16, 1), clear_outer=True,
    )
    doomed = [v for v in bm.verts if v.co.z < ragged_hem(v.co) or slit_edge(v.co) > 0]
    bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    edge = np.array([v.co for v in bm.verts if v.is_boundary and v.co.z < SLIT_TOP + 0.01])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    cloth = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [list(p.vertices) for p in mesh.polygons])

    shape = Shape()
    for vert in mesh.vertices:
        x, y, z = vert.co
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append((math.atan2(x, -y) / (2 * math.pi) * 2 + 1, z / 0.6))
    shape.faces += [list(p.vertices) for p in mesh.polygons]

    # the gathered waistband, tipped to follow the cut above it
    def cloth_edge(way):
        hit, _, _, _ = cloth.ray_cast(Vector((way[0] * 0.5, way[1] * 0.5 - 0.012, 0.98)), Vector(-way))
        return hit.y if hit else 0.0

    band = Shape()
    gathered_band(band, cloth, -0.046, 0.0, 0.0008, 46, 0.0026, lambda z: (0.0, -0.012), 0.5,
                  tilt=lambda way: waist_height(cloth_edge(way)))
    first = len(shape.vertices)
    for point in band.vertices:
        shape.vertices.append(point)
    shape.uvs += band.uvs
    shape.faces += [[first + i for i in face] for face in band.faces]

    threads_shape = Shape()
    threads(threads_shape, cloth, edge)

    def add(extra, name, material, growth=None):
        edges_of = bpy.data.meshes.new("edges")
        edges_of.from_pydata([tuple(v) for v in extra.vertices], [], extra.faces)
        places = np.array(extra.vertices)
        weights, moved, _ = cloth_weights(edges_of, places)
        bpy.data.meshes.remove(edges_of)
        obj = make(name, extra.vertices, extra.faces, extra.uvs, weights, material, growth=growth)
        obj.shape_key_add(name="Basis")
        for number, key_name in enumerate(physiques):
            key = obj.shape_key_add(name=key_name)
            key.data.foreach_set("co", np.asarray(places + moved[:, number], np.float32).ravel())
        return obj

    for point in threads_shape.vertices:
        shape.vertices.append(point)
    offset = len(shape.vertices) - len(threads_shape.vertices)
    shape.uvs += threads_shape.uvs
    thread_faces = [[offset + i for i in face] for face in threads_shape.faces]
    first_thread = len(shape.faces)
    shape.faces += thread_faces
    shorts = add(shape, "Legs.Slit shorts and tights", material_from("Legs Slit shorts", shorts_picture(), 0.85), 2)
    shorts.data.materials.append(material_from("Frayed thread", plain((112, 92, 72), 0.4, 57, 64), 0.9))
    for polygon in shorts.data.polygons[first_thread:]:
        polygon.material_index = 1
    tights(shorts)

    trunk = weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg") > 0.5
    under_shorts = (basis[:, 2] < 0.95) & (basis[:, 2] > SLIT_TOP + 0.03)
    under_tights = (basis[:, 2] <= SLIT_TOP + 0.03) & (basis[:, 2] > TIGHTS_END + 0.03)
    hides(body, "Slit shorts and tights", trunk & (under_shorts | under_tights))


def tights(shorts):
    """The body's own legs, lifted a little off the skin, joined to the shorts so that one choice wears both."""
    legs = weight_of("Hips", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot") > 0.6
    body.data.calc_loop_triangles()
    bm = bmesh.new()
    made = {}
    for triangle in body.data.loop_triangles:
        corners = list(triangle.vertices)
        if all(legs[corners]) and points[corners, 2].max() > TIGHTS_END and points[corners, 2].min() < 0.8:
            for i in corners:
                if i not in made:
                    made[i] = bm.verts.new(tuple(points[i]))
            bm.faces.new([made[i] for i in corners])
    index_of = {vert: index for index, vert in made.items()}
    bmesh.ops.bisect_plane(
        bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, TIGHTS_END), plane_no=(0, 0, 1),
        clear_inner=True,
    )
    bm.normal_update()
    bm.verts.index_update()
    order = [index_of.get(vert) for vert in bm.verts]
    order = [
        int(nearest_points(np.array([vert.co]), np.flatnonzero(legs))[0]) if index is None else index
        for vert, index in zip(bm.verts, order)
    ]
    for vert in bm.verts:
        # thicker where the hem folds back
        vert.co += vert.normal * (0.004 if vert.co.z < TIGHTS_END + 0.018 else 0.0028)
    extra = Shape()
    for vert, index in zip(bm.verts, order):
        x, y, z = vert.co
        middle = leg_middle("Left" if x >= 0 else "Right", z)
        extra.vertices.append(np.array(vert.co))
        extra.uvs.append((math.atan2(x - middle[0], -(y - middle[1])) / (2 * math.pi) + 0.5, z / 0.5))
    extra.faces += [[v.index for v in face.verts] for face in bm.faces]
    bm.free()

    knit = plain((54, 28, 58), 0.16, 61, 512)
    speck = np.clip((grain(512, 90, 63) - 0.62) * 4, 0, 1)[..., None]
    knit = knit * (1 - speck * 0.18) + np.array((120, 88, 84)) / 255 * speck * 0.18
    material = material_from("Tights", knit, 0.7)

    mesh = shorts.data
    joined = bmesh.new()
    joined.from_mesh(mesh)
    keys = dict(joined.verts.layers.shape.items())
    deform = joined.verts.layers.deform.verify()
    uv_layer = joined.loops.layers.uv.active
    added = []
    for place, index in zip(extra.vertices, order):
        vert = joined.verts.new(tuple(place))
        for name, key in keys.items():
            vert[key] = Vector(place + physiques[name][index] if name in physiques else place)
        for group in body.data.vertices[index].groups:
            bone = body.vertex_groups[group.group].name
            mine = shorts.vertex_groups.get(bone) or shorts.vertex_groups.new(name=bone)
            vert[deform][mine.index] = group.weight
        added.append(vert)
    for face in extra.faces:
        made_face = joined.faces.new([added[i] for i in face])
        made_face.material_index = len(mesh.materials)
        made_face.smooth = True
        for loop, i in zip(made_face.loops, face):
            u, v = extra.uvs[i]
            # A face over the seam of a wrapped picture carries on past its edge.
            is_split = max(extra.uvs[j][0] for j in face) - min(extra.uvs[j][0] for j in face) > 0.5
            loop[uv_layer].uv = (u + 1 if is_split and u < 0.5 else u, v)
    joined.to_mesh(mesh)
    joined.free()
    mesh.materials.append(material)


side_sweep()
torn_shorts()
result = {name: len(bpy.data.objects[name].data.polygons) for name in ("Hair.Side sweep", "Legs.Slit shorts and tights")}

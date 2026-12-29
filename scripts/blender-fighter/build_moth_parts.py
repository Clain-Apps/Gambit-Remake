# Builds what the fighter "Moth" wears, after the artwork in reference/moth: the leopard crop, the baggy
# nylon cargos, the chunky sneakers, the forearm bandage, finger rings and the piercings. Each goes into
# the "Fighter looks" collection for the Gambit panel. Run in "Gambit fighters.blend".
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates, hides, shaped_points, wear  # noqa: E402

BONE = "mixamorig:"
body = bpy.data.collections["Game fighter"].objects["Body"]
rig = bpy.data.collections["Game fighter"].objects["FighterRig"]
looks = bpy.data.collections["Fighter looks"]

points = shaped_points(body)
basis = coordinates(body.data.shape_keys.key_blocks["Basis"])
physiques = {
    key.name: coordinates(key) - basis
    for key in body.data.shape_keys.key_blocks if key.name.startswith("physique_")
}
normals = np.array([vertex.normal for vertex in body.data.vertices])
bone_names = [group.name.removeprefix(BONE) for group in body.vertex_groups]
skin_weights = [
    {bone_names[g.group]: g.weight for g in vertex.groups if BONE + bone_names[g.group] in rig.data.bones}
    for vertex in body.data.vertices
]
body.data.calc_loop_triangles()
surface = BVHTree.FromPolygons(
    [Vector(p) for p in points], [list(t.vertices) for t in body.data.loop_triangles]
)
random = np.random.default_rng(17)


def weight_of(*bones):
    return np.array([sum(row.get(bone, 0) for bone in bones) for row in skin_weights])


def head_of(name):
    return np.array(rig.data.bones[BONE + name].head_local)


def nearest_points(places, chosen):
    """For each place, the closest of the chosen body points."""
    tree = KDTree(len(chosen))
    for index in chosen:
        tree.insert(points[index], int(index))
    tree.balance()
    return np.array([tree.find(place)[1] for place in places])


# ---------- making objects


def make(name, vertices, faces, uvs, weights, material, follows=None, growth=None):
    """A finished part. follows names the body point each of its points moves with for every physique."""
    old = looks.objects.get(name)
    if old:
        mesh = old.data
        bpy.data.objects.remove(old, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in vertices], [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        at = [uvs[mesh.loops[i].vertex_index] for i in polygon.loop_indices]
        # A face over the seam of a wrapped picture carries on past its edge.
        is_split = max(u for u, _ in at) - min(u for u, _ in at) > 0.5 * growth if growth else False
        for loop, (u, v) in zip(polygon.loop_indices, at):
            layer.data[loop].uv = (u + growth if is_split and u < growth / 2 else u, v)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    looks.objects.link(obj)
    groups = {}
    for index, row in enumerate(weights):
        total = sum(row.values()) or 1
        for bone, weight in row.items():
            if weight / total > 0.005:
                if bone not in groups:
                    groups[bone] = obj.vertex_groups.new(name=BONE + bone)
                groups[bone].add([index], float(weight / total), "REPLACE")
    if follows is not None:
        obj.shape_key_add(name="Basis")
        rest = np.array(vertices)
        for key_name, moved in physiques.items():
            key = obj.shape_key_add(name=key_name)
            key.data.foreach_set("co", np.asarray(rest + moved[follows], np.float32).ravel())
    wear(obj, rig)
    return obj


def material_from(name, pixels, roughness, metallic=0.0, tint=False):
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
    shader.inputs["Metallic"].default_value = metallic
    colour = texture.outputs["Color"]
    if tint:
        # The panel's dye goes here. Black times any colour stays black.
        dye = tree.nodes.new("ShaderNodeRGB")
        dye.name = "Hair tip"
        dye.outputs[0].default_value = (0.56, 0.5, 0.025, 1)
        mix = tree.nodes.new("ShaderNodeMix")
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs[0].default_value = 1
        tree.links.new(colour, mix.inputs[6])
        tree.links.new(dye.outputs[0], mix.inputs[7])
        colour = mix.outputs[2]
    tree.links.new(colour, shader.inputs["Base Color"])
    tree.links.new(shader.outputs[0], output.inputs["Surface"])
    return material


def grain(size, cells, seed):
    """Smooth random values from 0 to 1 that tile."""
    values = np.random.default_rng(seed).random((cells, cells))
    at = np.linspace(0, cells, size, endpoint=False)
    low, share = at.astype(int), at % 1
    share = share * share * (3 - 2 * share)
    high = (low + 1) % cells
    rows = values[low] * (1 - share)[:, None] + values[high] * share[:, None]
    return rows[:, low] * (1 - share) + rows[:, high] * share


def plain(colour, variation, seed, size=256):
    shade = 1 + (grain(size, 90, seed) - 0.5) * variation + (grain(size, 9, seed + 1) - 0.5) * variation
    return np.array(colour) / 255 * shade[..., None]


class Shape:
    """Points and faces gathered before they become one object."""

    def __init__(self):
        self.vertices, self.faces, self.uvs = [], [], []

    def grid(self, rows, closed=True, uv=None):
        """Joins rings (or lines) of points of equal length into a surface."""
        first, around = len(self.vertices), len(rows[0])
        for i, row in enumerate(rows):
            for j, point in enumerate(row):
                self.vertices.append(np.asarray(point, float))
                self.uvs.append(uv(i, j) if uv else (j / around, i / max(len(rows) - 1, 1)))
        for i in range(len(rows) - 1):
            for j in range(around if closed else around - 1):
                a, b = first + i * around + j, first + i * around + (j + 1) % around
                self.faces.append([a, b, b + around, a + around])

    def tube(self, line, radius, around=8, closed=False, uv=None):
        line = [np.asarray(p, float) for p in line]
        if closed:
            line = line + line[:1]
        rows = []
        side = None
        for i, centre in enumerate(line):
            along = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
            if closed and i in (0, len(line) - 1):
                along = line[1] - line[-2]
            along /= np.linalg.norm(along) or 1
            if side is None:
                side = np.cross(along, (0.31, 0.45, 0.83))
            side = side - along * (side @ along)
            side /= np.linalg.norm(side) or 1
            other = np.cross(along, side)
            rows.append([
                centre + (side * math.cos(t) + other * math.sin(t)) * radius
                for t in np.arange(around) / around * 2 * math.pi
            ])
        self.grid(rows, uv=uv)


# ---------- the leopard crop


HEAD = weight_of("Head") > 0.6
TOP = float(points[HEAD, 2].max())
MIDDLE = np.array((0.0, float(points[HEAD & (points[:, 2] > TOP - 0.08), 1].mean()), TOP - 0.1))


def hairline(place):
    out = place - MIDDLE
    turn = abs(math.degrees(math.atan2(out[0], -out[1])))
    # forehead, temple, over the ear, behind the ear, nape
    return TOP - np.interp(turn, (0, 35, 55, 68, 82, 100, 125, 150, 180),
                           (0.040, 0.037, 0.055, 0.088, 0.070, 0.078, 0.130, 0.155, 0.158))


def head_uv(place):
    """A map of the head seen from above, that only closes under the chin."""
    out = place - MIDDLE
    out = out / np.linalg.norm(out)
    from_top = math.acos(np.clip(out[2], -1, 1)) / math.pi
    turn = math.atan2(out[1], out[0])
    return 0.5 + math.cos(turn) * from_top * 0.7, 0.5 + math.sin(turn) * from_top * 0.7


def leopard_picture(size=1024):
    v, u = (np.mgrid[0:size, 0:size] + 0.5) / size
    x, y = (u - 0.5) / 0.7, (v - 0.5) / 0.7
    from_top = np.minimum(np.hypot(x, y), 1) * math.pi
    turn = np.arctan2(y, x)
    way = np.stack((np.sin(from_top) * np.cos(turn), np.sin(from_top) * np.sin(turn), np.cos(from_top)), -1)
    warp = np.stack([grain(size, 110, 70 + i) - 0.5 for i in range(3)], -1) * 0.012
    way = way + warp
    way /= np.linalg.norm(way, axis=-1, keepdims=True)
    # rosettes spread evenly over the crown, sides and back
    count = 120
    height = 1 - (np.arange(count) + 0.5) / count * 2
    angle = np.arange(count) * 2.39996
    ring = np.sqrt(1 - height ** 2)
    centres = np.stack((ring * np.cos(angle), ring * np.sin(angle), height), 1)
    spots = np.zeros((size, size), bool)
    centres += random.normal(0, 0.035, centres.shape)
    centres /= np.linalg.norm(centres, axis=1, keepdims=True)
    for centre in centres[centres[:, 2] > -0.6]:
        near = way @ centre > math.cos(0.17)
        if not near.any():
            continue
        side = np.cross(centre, (0.2, 0.9, 0.4))
        side /= np.linalg.norm(side)
        other = np.cross(centre, side)
        start = random.random() * 6.3
        blobs = 5
        here = way[near]
        found = np.zeros(len(here), bool)
        for blob in range(blobs):
            turn_to = start + blob / blobs * 2 * math.pi + random.normal(0, 0.08)
            spot = centre + (side * math.cos(turn_to) + other * math.sin(turn_to)) * 0.087
            spot /= np.linalg.norm(spot)
            found |= here @ spot > math.cos(0.042 + random.random() * 0.006)
        spots[near] |= found
    strands = 0.62 + 0.62 * grain(size, 420, 81) + 0.2 * (grain(size, 150, 82) - 0.5)
    pixels = np.ones((size, size, 3)) * (0.86 * strands)[..., None]
    pixels[spots] = (np.array((0.035, 0.03, 0.028)) * strands[spots][:, None])
    return pixels


def leopard_crop():
    shape = Shape()
    bm = bmesh.new()
    made = {}
    for triangle in body.data.loop_triangles:
        corners = list(triangle.vertices)
        if all(HEAD[corners]) and any(points[i, 2] > hairline(points[i]) - 0.01 for i in corners):
            for i in corners:
                if i not in made:
                    made[i] = bm.verts.new(tuple(points[i]))
            bm.faces.new([made[i] for i in corners])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    # the widest the skull is above the ears, past which only an ear sticks out
    skull = np.abs(points[HEAD & (abs(points[:, 2] - TOP + 0.05) < 0.008), 0]).max()

    def is_bare(place):
        is_ear = place[2] < TOP - 0.07 and abs(place[0]) > skull + 0.002
        return is_ear or place[2] < hairline(np.array(place))

    bmesh.ops.delete(bm, geom=[v for v in bm.verts if is_bare(v.co)], context="VERTS")
    bm.normal_update()
    bm.verts.index_update()
    for vert in bm.verts:
        place = np.array(vert.co)
        fade = np.clip((place[2] - hairline(place)) / 0.012, 0, 1)
        shape.vertices.append(place + np.array(vert.normal) * (0.0006 + 0.003 * fade))
        shape.uvs.append(head_uv(place))
    shape.faces += [[v.index for v in face.verts] for face in bm.faces]
    bm.free()
    # short tufts that soften the outline
    corners = np.array([[shape.vertices[i] for i in face] for face in shape.faces])
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    for index in random.choice(len(corners), 5000, p=areas / areas.sum()):
        a, b = random.random(2)
        if a + b > 1:
            a, b = 1 - a, 1 - b
        root = corners[index, 0] + (corners[index, 1] - corners[index, 0]) * a + (corners[index, 2] - corners[index, 0]) * b
        _, normal, _, _ = surface.find_nearest(Vector(root))
        normal = np.array(normal)
        lean = np.array((0.0, -0.5, -0.5)) + random.normal(0, 0.35, 3)
        lean -= normal * (lean @ normal)
        lean /= np.linalg.norm(lean) or 1
        tip = root + normal * (0.0015 + random.random() * 0.002) + lean * 0.003
        side = np.cross(lean, normal) * 0.0009
        first = len(shape.vertices)
        shape.vertices += [root - side, root + side, tip]
        shape.uvs += [head_uv(root)] * 3
        shape.faces.append([first, first + 1, first + 2])
    material = material_from("Hair Leopard", leopard_picture(), 0.85, tint=True)
    shape_points = np.array(shape.vertices)
    follows = nearest_points(shape_points, np.flatnonzero(HEAD))
    make("Hair.Leopard crop", shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(shape.vertices),
         material, follows)


# ---------- baggy nylon cargos


WAIST, CROTCH, ANKLE = 1.045, 0.73, 0.125
# Read off the artwork's front and side views: height, half width and half depth of one leg.
LEG = (
    (0.125, 0.047, 0.050), (0.165, 0.050, 0.055), (0.19, 0.090, 0.098), (0.24, 0.108, 0.118), (0.32, 0.122, 0.135),
    (0.42, 0.108, 0.126), (0.50, 0.112, 0.128), (0.62, 0.108, 0.130), (0.72, 0.104, 0.128), (0.84, 0.096, 0.116),
    (0.92, 0.078, 0.100),
)
# The same for the seat, round the whole body: height, half width, half depth and where its middle is.
SEAT = (
    (0.72, 0.040, 0.050, 0.000), (0.77, 0.125, 0.082, -0.002), (0.83, 0.174, 0.104, -0.006),
    (0.88, 0.180, 0.114, -0.008), (0.95, 0.160, 0.112, -0.008), (1.01, 0.143, 0.098, -0.008),
    (1.06, 0.138, 0.094, -0.008),
)


def leg_middle(side, height):
    joints = [head_of(side + name) for name in ("Foot", "Leg", "UpLeg")]
    levels = [joint[2] for joint in joints]
    return np.array([np.interp(height, levels, [joint[axis] for joint in joints]) for axis in (0, 1)])


def waist_room(height):
    """How wide and deep the body is at this height, so that no cloth is ever inside it."""
    trunk = (weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg") > 0.7) & (abs(points[:, 2] - height) < 0.02)
    return np.abs(points[trunk, 0]).max(), points[trunk, 1].min(), points[trunk, 1].max()


def loft_of_pants():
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
        for z in np.arange(ANKLE - 0.01, 0.921, 0.012):
            wide = np.interp(z, heights, [w for _, w, _ in LEG])
            deep = np.interp(z, heights, [d for _, _, d in LEG])
            middle = leg_middle(side, z)
            # loose cloth hangs a little inside and behind the leg it covers
            x = middle[0] - sign * 0.012 * np.clip((0.7 - z) / 0.3, 0, 1)
            if z > 0.6:
                x = sign * max(abs(x), wide * 0.55)
            rows.append([(x + wide * math.sin(t), middle[1] + 0.008 - deep * math.cos(t), z) for t in turns])
        loft(rows)
    rows = []
    levels = [h for h, *_ in SEAT]
    for z in np.arange(0.73, WAIST + 0.03, 0.012):
        wide, deep, middle = (np.interp(z, levels, [row[i] for row in SEAT]) for i in (1, 2, 3))
        # eased in from well below the waist, so that no ledge shows where the body starts to count
        share = float(np.clip((z - 0.84) / 0.14, 0, 1))
        if share:
            room, front, back = waist_room(min(z, WAIST))
            wide += max(room + 0.012 - wide, 0) * share
            front = (middle - deep) + min(front - 0.012 - (middle - deep), 0) * share
            back = (middle + deep) + max(back + 0.012 - (middle + deep), 0) * share
            middle, deep = (front + back) / 2, (back - front) / 2
        rows.append([(wide * math.sin(t), middle - deep * math.cos(t), z) for t in turns])
    loft(rows)
    mesh = bpy.data.meshes.new("loft")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def remeshed(mesh, voxel, faces):
    """Fuses the lofts into one surface of about the number of faces asked for."""
    obj = bpy.data.objects.new("remesh", mesh)
    bpy.context.scene.collection.objects.link(obj)
    fuse = obj.modifiers.new("fuse", "REMESH")
    fuse.mode, fuse.voxel_size = "VOXEL", voxel
    even = obj.modifiers.new("even", "SMOOTH")
    even.iterations, even.factor = 14, 0.6
    graph = bpy.context.evaluated_depsgraph_get()
    fused = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    obj.modifiers.clear()
    obj.data = fused
    thin = obj.modifiers.new("thin", "DECIMATE")
    thin.ratio = min(1, faces / (len(fused.polygons) * 2))
    graph = bpy.context.evaluated_depsgraph_get()
    thinned = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    bpy.data.objects.remove(obj)
    for used in (mesh, fused):
        bpy.data.meshes.remove(used)
    return thinned


def folds(point):
    """How far the cloth creases in or out here, in metres."""
    x, y, z = point
    side = "Left" if x >= 0 else "Right"
    middle = leg_middle(side, z) if z < CROTCH else np.array((0.0, -0.01))
    turn = math.atan2(x - middle[0], -(y - middle[1]))
    wobble = noise.noise(Vector((x * 14, y * 14, z * 9)))

    def band(height, spread):
        return math.exp(-((z - height) / spread) ** 2)

    # gathered above the ankle: soft rolls lying on one another, tilting round the leg
    rolls = math.sin((z + 0.022 * math.sin(turn * 2 + x * 9) + wobble * 0.035) * 2 * math.pi / 0.085)
    deep = 0.016 * band(0.23, 0.09) + 0.011 * band(0.38, 0.08) + 0.007 * band(0.55, 0.1)
    shift = math.copysign(abs(rolls) ** 0.6, rolls) * deep
    # long slanting creases down the thighs and shins
    slant = noise.noise(Vector((turn * 2.3 + z * 5, z * 11 - turn * 1.4, x * 3)))
    shift += (1 - abs(slant) * 2.4) * 0.01 * (1 - band(1.03, 0.08))
    shift += noise.noise(Vector((x * 38, y * 38, z * 30))) * 0.0028
    # pleats drawn in under the waistband
    shift += math.sin(turn * 46 + wobble * 5) * 0.0042 * band(0.985, 0.04)
    if z < 0.17 or z > WAIST - 0.035:
        shift *= 0.15
    return shift


def nylon_picture(size=1024):
    """Black ripstop nylon: an uneven grid of paler threads."""
    v, u = np.mgrid[0:size, 0:size] / size
    pixels = plain((27, 25, 28), 0.35, 91, size)
    fine = grain(size, 200, 93)
    for along, seed in ((u, 94), (v, 95)):
        wander = (grain(size, 24, seed) - 0.5) * 0.012
        for count, strength in ((14, 0.13), (42, 0.045)):
            line = np.abs(((along + wander) * count) % 1 - 0.5) > 0.5 - 0.0035 * count
            pixels[line] += (strength * np.clip(fine[line] * 1.8 - 0.3, 0, 1))[:, None]
    return pixels


def cloth_weights(mesh, places):
    """Cloth moves as the leg or hips under it do, evened out so that the loose folds hold together."""
    allowed = ("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot")
    trunk = weight_of(*allowed) > 0.8
    chosen = {
        1: np.flatnonzero(trunk & (points[:, 0] >= 0)), -1: np.flatnonzero(trunk & (points[:, 0] < 0)),
    }
    follows = np.zeros(len(places), int)
    for sign, mine in ((1, places[:, 0] >= 0), (-1, places[:, 0] < 0)):
        follows[mine] = nearest_points(places[mine], chosen[sign])
    weights = np.array([[skin_weights[i].get(bone, 0) for bone in allowed] for i in follows])
    moved = np.array([[moved[i] for moved in physiques.values()] for i in follows])
    edges = np.array([edge.vertices for edge in mesh.edges])
    count = np.zeros(len(places))
    np.add.at(count, edges.ravel(), 1)
    for _ in range(12):
        for values in (weights, moved):
            total = np.zeros_like(values)
            np.add.at(total, edges[:, 0], values[edges[:, 1]])
            np.add.at(total, edges[:, 1], values[edges[:, 0]])
            values[:] = (values + total / np.maximum(count, 1).reshape((-1,) + (1,) * (values.ndim - 1))) / 2
    rows = [{bone: w for bone, w in zip(allowed, row) if w > 0.01} for row in weights]
    return rows, moved, follows


def nylon_cargos():
    mesh = remeshed(loft_of_pants(), 0.006, 16000)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for height, keeps_above in ((WAIST, False), (ANKLE, True)):
        bmesh.ops.bisect_plane(
            bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, height), plane_no=(0, 0, 1),
            clear_inner=keeps_above, clear_outer=not keeps_above,
        )
    bm.normal_update()
    for vert in bm.verts:
        vert.co += vert.normal * folds(vert.co)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    smooth = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [list(p.vertices) for p in mesh.polygons])

    shape = Shape()

    def cloth_uv(point):
        x, y, z = point
        middle = leg_middle("Left" if x >= 0 else "Right", z) if z < CROTCH else np.array((0.0, -0.01))
        turn = math.atan2(x - middle[0], -(y - middle[1])) / (2 * math.pi) + 0.5
        return turn * 3, z / 0.24

    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]

    def on_cloth(start, towards, lift):
        hit, normal, _, _ = smooth.ray_cast(Vector(start), Vector(towards).normalized())
        if hit is None:
            hit, normal, _, _ = smooth.find_nearest(Vector(start))
        return np.array(hit) + np.array(normal) * lift

    # cargo pockets on the outside of each thigh, each with its flap
    for sign in (1, -1):
        side = "Left" if sign > 0 else "Right"

        def panel(low, high, half_wide, lift, bulge, taper):
            rows = []
            for i in range(11):
                up = i / 10
                z = low + (high - low) * up
                row = []
                for j in range(13):
                    across = j / 12 * 2 - 1
                    narrow = half_wide * (1 - taper * (1 - up))
                    middle = leg_middle(side, z)
                    # a little towards the front of the leg's outer side
                    y = middle[1] - 0.004 + across * narrow
                    rim = max(abs(across), abs(up * 2 - 1))
                    out = lift + bulge * (1 - rim ** 6)
                    out += noise.noise(Vector((y * 30, z * 30, sign))) * 0.006 * (1 - rim ** 4)
                    if rim >= 0.99:
                        out = 0.001
                    row.append(on_cloth((sign * 0.6, y, z), (-sign, 0, 0), out))
                rows.append(row if sign > 0 else row[::-1])
            shape.grid(rows, closed=False, uv=lambda i, j: (j / 12 * 0.7, i / 10 * 0.8))

        panel(0.53, 0.735, 0.075, 0.009, 0.022, 0.06)
        panel(0.715, 0.775, 0.082, 0.02, 0.012, -0.04)

    # elastic bands, puckered, at the waist and ankles
    def band(low, high, hug, gathers, puckering, middle_at, start_far):
        rows = []
        for i in range(9):
            up = i / 8
            z = low + (high - low) * up
            row = []
            for j in range(120):
                turn = j / 120 * 2 * math.pi
                way = np.array((math.sin(turn), -math.cos(turn), 0.0))
                middle = np.array((*middle_at(z), z))
                pucker = math.sin(turn * gathers + noise.noise(Vector((turn * 5, z * 40, 0))) * 2.5) * puckering
                out = hug + pucker + math.sin(up * math.pi) * 0.004
                if i in (0, 8):
                    out -= 0.004
                hit, _, _, _ = smooth.ray_cast(Vector(middle + way * start_far), Vector(-way))
                if hit is None:
                    hit, _, _, _ = smooth.find_nearest(Vector(middle))
                row.append(np.array(hit) + way * out)
            rows.append(row)
        shape.grid(rows, uv=lambda i, j: (j / 120 * 2, i / 8 * 0.2))

    band(WAIST - 0.038, WAIST - 0.002, 0.004, 62, 0.0024, lambda z: (0.0, -0.008), 0.5)
    for side in ("Left", "Right"):
        sign = 1 if side == "Left" else -1
        band(ANKLE + 0.002, ANKLE + 0.04, 0.003, 26, 0.0025, lambda z: (leg_middle(side, z)[0] - sign * 0.012,
             leg_middle(side, z)[1] + 0.008), 0.09)

    places = np.array(shape.vertices)
    edges_of = bpy.data.meshes.new("edges")
    edges_of.from_pydata([tuple(v) for v in places], [], shape.faces)
    weights, moved, _ = cloth_weights(edges_of, places)
    bpy.data.meshes.remove(edges_of)
    material = material_from("Legs Nylon cargos", nylon_picture(), 0.56)
    obj = make("Legs.Nylon cargos", shape.vertices, shape.faces, shape.uvs, weights, material, growth=3)
    obj.shape_key_add(name="Basis")
    for number, key_name in enumerate(physiques):
        key = obj.shape_key_add(name=key_name)
        key.data.foreach_set("co", np.asarray(places + moved[:, number], np.float32).ravel())

    # the yellow drawstring: a knot and a hanging loop
    front = on_cloth((0.0, -0.6, WAIST - 0.022), (0, 1, 0), 0.006)
    cord = Shape()
    loop = []
    for step in range(33):
        t = step / 32 * 2 * math.pi
        down = (1 - math.cos(t)) / 2
        z = front[2] - 0.115 * down
        x = math.sin(t) * (0.006 + 0.014 * down)
        loop.append(on_cloth((x, -0.6, z), (0, 1, 0), 0.009 + 0.004 * down))
    cord.tube(loop, 0.0036)
    knot = [front + np.array((math.cos(t) * 0.008, -0.003, math.sin(t) * 0.005)) for t in np.arange(12) / 12 * 2 * math.pi]
    cord.tube(knot, 0.0042, closed=True)
    for x in (-0.017, 0.017):
        eyelet = [on_cloth((x + math.cos(t) * 0.006, -0.6, front[2] + 0.004 + math.sin(t) * 0.006), (0, 1, 0), 0.008)
                  for t in np.arange(12) / 12 * 2 * math.pi]
        cord.tube(eyelet, 0.0022, closed=True)
        cord.tube([eyelet[0], front], 0.0034)
    drawstring = material_from("Drawstring", plain((204, 214, 40), 0.2, 96), 0.6)
    joined_to(obj, cord, drawstring, {"Hips": 1.0})

    trunk = weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot",
                      "RightFoot") > 0.5
    hides(body, "Nylon cargos", trunk & (basis[:, 2] > 0.06) & (basis[:, 2] < WAIST - 0.06))


def joined_to(obj, extra, material, weights):
    """Adds a second material's points to a part that already stands, so that it is put on with it."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    keys = list(bm.verts.layers.shape.values())
    deform = bm.verts.layers.deform.verify()
    groups = {bone: (obj.vertex_groups.get(BONE + bone) or obj.vertex_groups.new(name=BONE + bone)).index
              for bone in weights}
    bm.verts.ensure_lookup_table()
    standing = KDTree(len(bm.verts))
    for index, vert in enumerate(bm.verts):
        standing.insert(vert.co, index)
    standing.balance()
    nearest = [bm.verts[standing.find(point)[1]] for point in extra.vertices]
    moves = [[near[key] - near.co for key in keys] for near in nearest]
    added = []
    for point, move in zip(extra.vertices, moves):
        vert = bm.verts.new(tuple(point))
        for key, offset in zip(keys, move):
            vert[key] = Vector(point) + offset
        for bone, weight in weights.items():
            vert[deform][groups[bone]] = weight
        added.append(vert)
    for face in extra.faces:
        made = bm.faces.new([added[i] for i in face])
        made.material_index = len(mesh.materials)
        made.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)


# ---------- chunky sneakers


def sneakers():
    upper, sole, laces = Shape(), Shape(), Shape()
    owners = []
    for side, sign in (("Left", 1), ("Right", -1)):
        ankle, toe = head_of(side + "Foot"), head_of(side + "ToeBase")
        foot = (weight_of(side + "Foot", side + "ToeBase", side + "Leg") > 0.6) & (points[:, 2] < 0.13)
        mine = points[foot]
        heel_y, toe_y = mine[:, 1].max() + 0.014, mine[:, 1].min() - 0.02
        # The foot points outwards a little; follow it.
        axis_x = lambda y: float(np.interp(y, (toe[1] - 0.07, toe[1], ankle[1]), (toe[0] + sign * 0.002, toe[0], ankle[0])))
        share = np.linspace(0, 1, 30)
        ys = heel_y + (toe_y - heel_y) * share
        round_ends = np.clip(np.minimum((share + 0.015) / 0.13, (1.015 - share) / 0.17), 0, 1) ** 0.45
        wide = np.interp(share, (0, 0.2, 0.45, 0.72, 1), (0.063, 0.068, 0.064, 0.078, 0.062)) * round_ends
        tall = np.interp(share, (0, 0.12, 0.34, 0.5, 0.68, 0.85, 1), (0.134, 0.146, 0.138, 0.122, 0.098, 0.088, 0.066))
        spring = np.interp(share, (0, 0.08, 0.7, 1), (0.006, 0, 0, 0.016))
        thick = np.interp(share, (0, 0.4, 0.6, 1), (0.062, 0.054, 0.044, 0.036))

        def ring(i, turns):
            y, floor = ys[i], spring[i] + thick[i]
            out = []
            for t in turns:
                c, s = math.cos(t), math.sin(t)
                x = axis_x(y) + wide[i] * 0.95 * math.copysign(abs(c) ** 0.75, c)
                height = max(tall[i] * (0.55 + 0.45 * round_ends[i]) - floor, 0.012)
                z = floor + height * abs(s) ** 0.8 if s >= 0 else floor - 0.008 * abs(s)
                # padded panels stitched over one another
                puff = 1 + 0.035 * math.sin(t * 7 + share[i] * 9) * (s > 0.1)
                out.append((axis_x(y) + (x - axis_x(y)) * puff, y, z))
            return out

        turns = np.arange(32) / 32 * 2 * math.pi
        rows = [ring(i, turns) for i in range(30)]
        first = len(upper.vertices)
        upper.grid(rows, uv=lambda i, j: (j / 32, i / 29))
        upper.faces.append([first + j for j in range(32)][::-1])
        upper.faces.append([first + 29 * 32 + j for j in range(32)])
        owners += [side] * (len(upper.vertices) - first)

        rows = []
        for level, grow in ((0.0, 0.9), (0.12, 1.04), (0.45, 1.13), (0.62, 1.03), (0.82, 1.12), (1.0, 1.02)):
            row = []
            for j in range(64):
                # down the outer side of the sole from heel to toe, and back up the inner side
                at = j / 64 * 2
                along, edge = (at, 1) if at < 1 else (2 - at, -1)
                i = along * 29
                low, rest = min(int(i), 28), i - min(int(i), 28)
                lerp = lambda values: values[low] * (1 - rest) + values[low + 1] * rest
                lug = 0.0045 * math.sin(along * 2 * math.pi * 9) if level < 0.2 else 0.0
                wave = 0.005 * math.sin(along * 2 * math.pi * 3.5 + 1) * math.sin(level * math.pi)
                half = max(lerp(wide), 0.006) * grow
                z = lerp(spring) + lerp(thick) * level * 1.05 + lug * (level < 0.01) + wave
                y = lerp(ys) + (0.006 if along < 0.02 else -0.006 if along > 0.98 else 0) * (grow - 0.9) * 4
                row.append((axis_x(y) + edge * half * sign, y, max(z, 0.0)))
            rows.append(row)
        first = len(sole.vertices)
        sole.grid(rows)
        sole.faces.append([first + j for j in range(64)][::-1])
        sole.faces.append([first + 5 * 64 + j for j in range(64)])

        # laces crossing over the top of the foot, and the collar round the ankle
        for n in range(5):
            a, b = 11 + n * 2, 13 + n * 2
            for start, end in ((math.radians(62), math.radians(118)), (math.radians(118), math.radians(62))):
                line = [np.array(ring(int(round(a + (b - a) * k / 6)), [start + (end - start) * k / 6])[0])
                        + (0, 0, 0.004) for k in range(7)]
                laces.tube(line, 0.0032, 6)
        for end in (-1, 1):
            knot = np.array(ring(11, [math.pi / 2])[0]) + (0, 0.004, 0.006)
            bow = [knot + np.array((end * 0.026 * math.sin(k), -0.012 * (1 - math.cos(k)), 0.008 * math.sin(k)))
                   for k in np.linspace(0, math.pi * 1.6, 14)]
            laces.tube(bow, 0.0028, 6)
        collar = [np.array((ankle[0] + math.cos(t) * 0.047, ankle[1] + 0.008 + math.sin(t) * 0.054,
                            0.122 + 0.012 * math.sin(t))) for t in np.arange(24) / 24 * 2 * math.pi]
        laces.tube(collar, 0.011, 8, closed=True)

    foot_points = np.flatnonzero((weight_of("LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase", "LeftLeg",
                                            "RightLeg") > 0.6) & (points[:, 2] < 0.16))

    def rigid_weights(vertices):
        """Behind the ball of the foot a shoe goes with the foot, and before it with the toes."""
        rows = []
        for x, y, z in vertices:
            side = "Left" if x > 0 else "Right"
            toes = float(np.clip((head_of(side + "ToeBase")[1] + 0.012 - y) / 0.03, 0, 1))
            rows.append({side + "Foot": 1 - toes, side + "ToeBase": toes})
        return rows

    leather = plain((196, 178, 148), 0.34, 101, 512)
    v = np.mgrid[0:512, 0:512][0] / 512
    u = np.mgrid[0:512, 0:512][1] / 512
    for line in (0.16, 0.34, 0.66, 0.84):
        leather[np.abs(u - line - 0.05 * np.sin(v * 9)) < 0.006] *= 0.5
    for line in (0.3, 0.62, 0.8):
        leather[np.abs(v - line - 0.04 * np.sin(u * 19)) < 0.005] *= 0.56
    leather *= np.clip(0.84 + grain(512, 7, 103)[..., None] * 0.3, 0, 1.05)
    obj = make("Feet.Sneakers", upper.vertices, upper.faces, upper.uvs, rigid_weights(upper.vertices),
               material_from("Sneaker upper", leather, 0.65))
    for part, material in (
        (sole, material_from("Sneaker sole", plain((132, 112, 84), 0.55, 105), 0.8)),
        (laces, material_from("Sneaker laces", plain((200, 188, 164), 0.3, 107), 0.8)),
    ):
        first = len(obj.data.vertices)
        joined_to(obj, part, material, {})
        for index, row in enumerate(rigid_weights(part.vertices)):
            for bone, weight in row.items():
                group = obj.vertex_groups.get(BONE + bone) or obj.vertex_groups.new(name=BONE + bone)
                group.add([first + index], weight, "REPLACE")
    hidden = np.zeros(len(points), bool)
    hidden[foot_points] = points[foot_points, 2] < 0.105
    hides(body, "Sneakers", hidden)


# ---------- the bandage on the left forearm, and rings


def bandage():
    elbow, wrist = head_of("LeftForeArm"), head_of("LeftHand")
    along = (wrist - elbow) / np.linalg.norm(wrist - elbow)
    length = np.linalg.norm(wrist - elbow)
    one = np.cross(along, (0.0, 0.0, 1.0))
    one /= np.linalg.norm(one)
    other = np.cross(along, one)
    shape = Shape()

    def strip(start, end, turns, phase, wide, lift):
        rows = []
        steps = int(max(abs(turns), 1) * 40)
        for step in range(steps + 1):
            share = step / steps
            angle = phase + turns * share * 2 * math.pi
            out = one * math.cos(angle) + other * math.sin(angle)
            row = []
            for edge in range(4):
                at = start + (end - start) * share + (edge / 3 - 0.5) * wide / length
                centre = elbow + along * length * at
                hit, _, _, _ = surface.ray_cast(Vector(centre), Vector(out))
                reach = np.linalg.norm(np.array(hit) - centre) if hit else 0.028
                row.append(centre + out * (min(reach, 0.055) + lift))
            rows.append(row)
        shape.grid(rows, closed=False, uv=lambda i, j: (i / 40, j / 3 * 0.25))

    strip(0.40, 0.40, 1.04, 0.0, 0.028, 0.0034)
    strip(0.94, 0.94, 1.04, 2.0, 0.026, 0.0034)
    strip(0.43, 0.92, 3.4, 0.5, 0.024, 0.0022)
    strip(0.92, 0.45, -3.1, 1.7, 0.022, 0.0028)
    cloth = plain((212, 196, 170), 0.26, 111, 512)
    v = np.mgrid[0:512, 0:512][0] / 512
    cloth[(np.sin(v * 2 * math.pi * 90) > 0.6)] *= 0.93
    cloth *= np.clip(0.75 + grain(512, 11, 112)[..., None] * 0.48, 0, 1.04)
    arm = np.flatnonzero(weight_of("LeftForeArm", "LeftHand", "LeftArm") > 0.6)
    follows = nearest_points(np.array(shape.vertices), arm)
    make("Hands.Bandage", shape.vertices, shape.faces, shape.uvs, [skin_weights[i] for i in follows],
         material_from("Bandage", cloth, 0.9), follows)


def silver():
    return material_from("Silver", plain((196, 196, 202), 0.18, 121, 64), 0.28, metallic=1.0)


def hoop(shape, centre, axis_one, axis_two, radius, thick):
    shape.tube([centre + (axis_one * math.cos(t) + axis_two * math.sin(t)) * radius
                for t in np.arange(24) / 24 * 2 * math.pi], thick, 8, closed=True)


def rings():
    shape, rows = Shape(), []
    for side, fingers in (("Left", (("Middle", 0.45), ("Ring", 0.5))), ("Right", (("Index", 0.45), ("Ring", 0.55)))):
        for finger, share in fingers:
            bone = rig.data.bones[f"{BONE}{side}Hand{finger}1"]
            start, end = np.array(bone.head_local), np.array(bone.tail_local)
            along = (end - start) / np.linalg.norm(end - start)
            centre = start + (end - start) * share
            one = np.cross(along, (0.0, 0.0, 1.0))
            one /= np.linalg.norm(one)
            two = np.cross(along, one)
            # measured round the finger, so that the band hugs it
            reaches = []
            for t in np.arange(8) / 8 * 2 * math.pi:
                out = one * math.cos(t) + two * math.sin(t)
                hit, _, _, _ = surface.ray_cast(Vector(centre), Vector(out))
                if hit:
                    reaches.append((np.array(hit) - centre, np.linalg.norm(np.array(hit) - centre)))
            if reaches:
                centre = centre + sum(r for r, _ in reaches) / len(reaches)
                radius = min(float(np.median([d for _, d in reaches])), 0.0115)
            else:
                radius = 0.009
            first = len(shape.vertices)
            for slide in (-0.0022, 0.0, 0.0022):
                hoop(shape, centre + along * slide, one, two, radius + 0.0006, 0.0014)
            rows += [{f"{side}Hand{finger}1": 1.0}] * (len(shape.vertices) - first)
    make("Hands.Rings", shape.vertices, shape.faces, shape.uvs, rows, silver())


def piercings():
    head = np.flatnonzero(HEAD)
    hoops = Shape()
    for sign in (1, -1):
        # the ear is what stands out furthest at the side; its lobe is the bottom of that
        ear = head[(points[head, 0] * sign > 0) & (points[head, 2] < MIDDLE[2] + 0.04)
                   & (points[head, 2] > MIDDLE[2] - 0.075)]
        widest = np.abs(points[ear, 0]).max()
        flap = ear[np.abs(points[ear, 0]) > widest - 0.014]
        lobe = points[flap][points[flap, 2] < points[flap, 2].min() + 0.008].mean(0)
        back = points[flap][points[flap, 1] > points[flap, 1].max() - 0.006].mean(0)
        down, forward = np.array((0.0, 0.0, -1.0)), np.array((sign * 0.35, -0.94, 0.0))
        hoop(hoops, lobe + (sign * 0.001, 0.0, -0.007), forward, down, 0.008, 0.0012)
        hoop(hoops, lobe + (lobe * 0 + (sign * 0.002, 0.009, 0.004)), forward, down, 0.0065, 0.0011)
        hoop(hoops, back + (0.0, -0.001, -0.012), forward, down, 0.005, 0.001)
    make("Piercings.Ear hoops", hoops.vertices, hoops.faces, hoops.uvs, [{"Head": 1.0}] * len(hoops.vertices),
         silver(), nearest_points(np.array(hoops.vertices), head))

    # The tip of the nose is the face's furthest point forward; the ring hangs from just under it.
    middle = head[(np.abs(points[head, 0]) < 0.006) & (points[head, 2] < MIDDLE[2] + 0.02)
                  & (points[head, 2] > MIDDLE[2] - 0.07)]
    tip = points[middle[np.argmin(points[middle, 1])]]
    hit, _, _, _ = surface.ray_cast(Vector((0.0, tip[1] + 0.011, tip[2] - 0.04)), Vector((0.0, 0.0, 1.0)))
    under = np.array(hit) if hit else tip + (0.0, 0.01, -0.012)
    ring = Shape()
    hoop(ring, under + (0.0, -0.0015, -0.004), np.array((1.0, 0.0, 0.0)), np.array((0.0, -0.25, 0.97)), 0.0064, 0.0011)
    make("Piercings.Septum ring", ring.vertices, ring.faces, ring.uvs, [{"Head": 1.0}] * len(ring.vertices),
         silver(), nearest_points(np.array(ring.vertices), head))


for build in (leopard_crop, nylon_cargos, sneakers, bandage, rings, piercings):
    build()
result = {obj.name: len(obj.data.polygons) for obj in looks.objects}

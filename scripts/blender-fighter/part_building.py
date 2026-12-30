# What the scripts that build a fighter's clothes and hair from artwork share: the body they are fitted to,
# and making the pieces. It reads the body as it is when imported, so a script drops it from sys.modules
# first, or Blender would hand back the body of an earlier run.
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

from fighter_parts import coordinates, hides, shaped_points, wear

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
# A gut hangs over the clothes, so what is worn does not swell with it (round_gut.py).
for name, moved in physiques.items():
    gut = body.data.attributes.get("gut_" + name)
    if gut:
        swollen = np.zeros(len(moved) * 3, np.float32)
        gut.data.foreach_get("vector", swollen)
        moved -= swollen.reshape(-1, 3)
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
    rgba[..., :pixels.shape[2]] = np.clip(pixels, 0, 1)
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
    if pixels.shape[2] == 4:
        # A fourth channel is cut out, not blended: that is what phones draw cheaply.
        cut = tree.nodes.new("ShaderNodeMath")
        cut.operation = "GREATER_THAN"
        cut.inputs[1].default_value = 0.5
        tree.links.new(texture.outputs["Alpha"], cut.inputs[0])
        tree.links.new(cut.outputs[0], shader.inputs["Alpha"])
        material.surface_render_method = "DITHERED"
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

def leg_middle(side, height):
    joints = [head_of(side + name) for name in ("Foot", "Leg", "UpLeg")]
    levels = [joint[2] for joint in joints]
    return np.array([np.interp(height, levels, [joint[axis] for joint in joints]) for axis in (0, 1)])


def waist_room(height):
    """How wide and deep the body is at this height, so that no cloth is ever inside it."""
    trunk = (weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg") > 0.7) & (abs(points[:, 2] - height) < 0.02)
    return np.abs(points[trunk, 0]).max(), points[trunk, 1].min(), points[trunk, 1].max()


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


def gathered_band(shape, cloth, low, high, hug, gathers, puckering, middle_at, start_far, tilt=None):
    """A puckered elastic band laid round a BVH tree of cloth, between two heights. tilt says how much higher
    or lower the band runs each way round."""
    rows = []
    for i in range(9):
        up = i / 8
        z = low + (high - low) * up
        row = []
        for j in range(120):
            turn = j / 120 * 2 * math.pi
            way = np.array((math.sin(turn), -math.cos(turn), 0.0))
            height = z + (tilt(way) if tilt else 0.0)
            middle = np.array((*middle_at(z), height))
            pucker = math.sin(turn * gathers + noise.noise(Vector((turn * 5, z * 40, 0))) * 2.5) * puckering
            out = hug + pucker + math.sin(up * math.pi) * 0.004
            if i in (0, 8):
                out -= 0.004
            hit, _, _, _ = cloth.ray_cast(Vector(middle + way * start_far), Vector(-way))
            if hit is None:
                hit, _, _, _ = cloth.find_nearest(Vector(middle))
            row.append(np.array(hit) + way * out)
        rows.append(row)
    shape.grid(rows, uv=lambda i, j: (j / 120 * 2, i / 8 * 0.2))


def loft(bm, rows):
    """Closes a stack of rings of equal length into a solid, adding it to a mesh being made."""
    made = [[bm.verts.new(tuple(p)) for p in row] for row in rows]
    around = len(made[0])
    for low, high in zip(made, made[1:]):
        for j in range(around):
            bm.faces.new((low[j], low[(j + 1) % around], high[(j + 1) % around], high[j]))
    bm.faces.new(list(reversed(made[0])))
    bm.faces.new(made[-1])


def threads(shape, cloth, edge_points, random):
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


def lock(shape, line, outward, width, dye_reach, random):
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


def joined_to(obj, extra, material, weights=None, is_mapped=False):
    """Adds a second material's points to a part that already stands, so that it is put on with it. They move
    with the bones given, or without any as the nearest point of the part does. is_mapped keeps the layout of the
    added points on their picture; without it a picture is one flat colour on them."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    keys = list(bm.verts.layers.shape.values())
    deform = bm.verts.layers.deform.verify()
    groups = {bone: (obj.vertex_groups.get(BONE + bone) or obj.vertex_groups.new(name=BONE + bone)).index
              for bone in weights or ()}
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
        if weights is None:
            for group, weight in nearest[len(added)][deform].items():
                vert[deform][group] = weight
        for bone, weight in (weights or {}).items():
            vert[deform][groups[bone]] = weight
        added.append(vert)
    layer = bm.loops.layers.uv.verify()
    for face in extra.faces:
        made = bm.faces.new([added[i] for i in face])
        if is_mapped:
            for loop, index in zip(made.loops, face):
                loop[layer].uv = extra.uvs[index]
        made.material_index = len(mesh.materials)
        made.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)


# ---------- trousers


def waist_height(y):
    """The waistband sits lower in front than at the back."""
    return 1.035 + 0.15 * np.clip(y, -0.16, 0.11)


def loft_of_trousers(leg, seat, hem):
    """A solid the shape of a pair of trousers, to be remeshed. leg holds height, half width and half depth of
    one leg; seat holds height, half width, half depth and middle of the part round the whole body."""
    bm = bmesh.new()
    turns = np.arange(48) / 48 * 2 * math.pi
    heights = [h for h, _, _ in leg]
    for side, sign in (("Left", 1), ("Right", -1)):
        rows = []
        for z in np.arange(hem - 0.035, 0.921, 0.012):
            wide = np.interp(z, heights, [w for _, w, _ in leg])
            deep = np.interp(z, heights, [d for _, _, d in leg])
            middle = leg_middle(side, z)
            x = sign * max(abs(middle[0]), wide * 0.6)
            rows.append([(x + wide * math.sin(t), middle[1] + 0.006 - deep * math.cos(t), z) for t in turns])
        loft(bm, rows)
    rows = []
    levels = [h for h, *_ in seat]
    for z in np.arange(max(0.74, levels[0]), 1.07, 0.012):
        wide, deep, middle = (np.interp(z, levels, [row[i] for row in seat]) for i in (1, 2, 3))
        share = float(np.clip((z - 0.84) / 0.12, 0, 1))
        if share:
            room, front, back = waist_room(min(z, 1.03))
            wide += max(room + 0.010 - wide, 0) * share
            front = (middle - deep) + min(front - 0.010 - (middle - deep), 0) * share
            back = (middle + deep) + max(back + 0.010 - (middle + deep), 0) * share
            middle, deep = (front + back) / 2, (back - front) / 2
        rows.append([(wide * math.sin(t), middle - deep * math.cos(t), z) for t in turns])
    loft(bm, rows)
    mesh = bpy.data.meshes.new("loft")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def round_leg(point):
    """The angle of a place round its leg, the front being 0 and the outer side a quarter turn."""
    x, y, z = point
    middle = leg_middle("Left" if x >= 0 else "Right", z) if z < 0.82 else np.array((0.0, -0.01))
    return math.atan2(abs(x) - abs(middle[0]), -(y - middle[1]))


# ---------- footwear


def laced_shoes(name, shaft_top, sole_height, bulk, lugs, upper_picture, sole_colour, lace_colour, roughness):
    """A pair of laced shoes over the fighter's feet. shaft_top is how high up the shin they reach, bulk widens
    the toe and lugs is how deeply the sole is notched."""
    upper, sole, laces = Shape(), Shape(), Shape()
    for side, sign in (("Left", 1), ("Right", -1)):
        ankle, toe = head_of(side + "Foot"), head_of(side + "ToeBase")
        foot = (weight_of(side + "Foot", side + "ToeBase", side + "Leg") > 0.6) & (points[:, 2] < 0.13)
        mine = points[foot]
        heel_y, toe_y = mine[:, 1].max() + 0.010, mine[:, 1].min() - 0.014
        axis_x = lambda y: float(np.interp(y, (toe[1] - 0.07, toe[1], ankle[1]), (toe[0] + sign * 0.002, toe[0], ankle[0])))
        share = np.linspace(0, 1, 30)
        ys = heel_y + (toe_y - heel_y) * share
        round_ends = np.clip(np.minimum((share + 0.015) / 0.13, (1.015 - share) / 0.17), 0, 1) ** 0.45
        wide = np.interp(share, (0, 0.2, 0.45, 0.72, 1), (0.052, 0.056, 0.052, 0.064, 0.050)) * round_ends * bulk
        tall = np.interp(share, (0, 0.12, 0.34, 0.5, 0.68, 0.85, 1), (0.115, 0.125, 0.122, 0.108, 0.078, 0.068, 0.052))
        floor = sole_height - 0.004

        def ring(i, turns):
            out = []
            for t in turns:
                c, s = math.cos(t), math.sin(t)
                x = axis_x(ys[i]) + wide[i] * math.copysign(abs(c) ** 0.75, c)
                height = max(tall[i] * (0.55 + 0.45 * round_ends[i]) - floor, 0.012)
                z = floor + height * abs(s) ** 0.8 if s >= 0 else floor - 0.006 * abs(s)
                out.append((x, ys[i], z))
            return out

        turns = np.arange(32) / 32 * 2 * math.pi
        first = len(upper.vertices)
        upper.grid([ring(i, turns) for i in range(30)], uv=lambda i, j: (j / 32, i / 29 * 0.5))
        upper.faces.append([first + j for j in range(32)][::-1])
        upper.faces.append([first + 29 * 32 + j for j in range(32)])
        # the shaft, snug round the ankle and lower shin
        rows = []
        for n, z in enumerate(np.linspace(0.075, shaft_top, 12)):
            middle = np.array((*leg_middle(side, z), z))
            row = []
            for t in turns:
                way = np.array((math.cos(t), math.sin(t), 0.0))
                hit, _, _, _ = surface.ray_cast(Vector(middle), Vector(way))
                reach = np.linalg.norm(np.array(hit) - middle) if hit else 0.045
                puff = 0.006 + (0.004 if n >= 10 else 0.0015 * math.sin(n * 2.1))
                row.append(middle + way * (min(reach, 0.07) + puff))
            rows.append(row)
        upper.grid(rows, uv=lambda i, j: (j / 32, 0.5 + i / 11 * 0.5))
        rows = []
        for level, grow in ((0.0, 0.94), (0.2, 1.07), (0.75, 1.09), (1.0, 1.0)):
            row = []
            for j in range(64):
                at = j / 64 * 2
                along, edge = (at, 1) if at < 1 else (2 - at, -1)
                i = along * 29
                low, rest = min(int(i), 28), i - min(int(i), 28)
                lerp = lambda values: values[low] * (1 - rest) + values[low + 1] * rest
                notch = lugs * (math.sin(along * 2 * math.pi * 11) > 0.2) * (level < 0.3)
                row.append((axis_x(lerp(ys)) + edge * max(lerp(wide), 0.006) * (grow - notch) * sign, lerp(ys),
                            level * sole_height))
            rows.append(row)
        first = len(sole.vertices)
        sole.grid(rows)
        sole.faces.append([first + j for j in range(64)][::-1])
        sole.faces.append([first + 3 * 64 + j for j in range(64)])
        # laces up the front of the foot and the shaft
        def front_of(height):
            middle = np.array((*leg_middle(side, height), height))
            hit, _, _, _ = surface.ray_cast(Vector(middle), Vector((0.0, -1.0, 0.0)))
            return np.array(hit) + (0.0, -0.009, 0.0)

        eyes = [np.array(ring(i, [math.pi / 2])[0]) + (0.0, 0.0, 0.003) for i in (19, 17, 15, 13)]
        eyes += [front_of(z) for z in (0.128, 0.150, 0.172) if z < shaft_top - 0.015]
        for low, high in zip(eyes, eyes[1:]):
            for cross in (-1, 1):
                laces.tube([low + (cross * 0.017, 0.002, 0.0), (low + high) / 2 + (0.0, -0.002, 0.002),
                            high + (-cross * 0.017, 0.002, 0.0)], 0.0024, 6)
        for end in (-1, 1):
            knot = eyes[-1] + (0.0, -0.003, 0.002)
            laces.tube([knot + np.array((end * 0.022 * math.sin(k), -0.004, -0.012 * (1 - math.cos(k))))
                        for k in np.linspace(0, math.pi * 1.5, 12)], 0.0022, 6)

    def boot_weights(vertices):
        """Behind the ball of the foot a boot goes with the foot, before it with the toes, and above with the shin."""
        rows = []
        for x, y, z in vertices:
            side = "Left" if x > 0 else "Right"
            toes = float(np.clip((head_of(side + "ToeBase")[1] + 0.012 - y) / 0.03, 0, 1))
            shin = float(np.clip((z - 0.09) / 0.07, 0, 1))
            rows.append({side + "Foot": (1 - toes) * (1 - shin), side + "ToeBase": toes * (1 - shin),
                         side + "Leg": shin})
        return rows

    obj = make("Feet." + name, upper.vertices, upper.faces, upper.uvs, boot_weights(upper.vertices),
               material_from(name + " upper", upper_picture, roughness))
    for part, material in (
        (sole, material_from(name + " sole", plain(sole_colour, 0.4, 143), 0.85)),
        (laces, material_from(name + " laces", plain(lace_colour, 0.3, 144, 64), 0.8)),
    ):
        first = len(obj.data.vertices)
        joined_to(obj, part, material, {})
        for index, row in enumerate(boot_weights(part.vertices)):
            for bone, weight in row.items():
                group = obj.vertex_groups.get("mixamorig:" + bone) or obj.vertex_groups.new(name="mixamorig:" + bone)
                group.add([first + index], weight, "REPLACE")
    feet = weight_of("LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase", "LeftLeg", "RightLeg") > 0.6
    hides(body, name, feet & (points[:, 2] < shaft_top - 0.03))


# ---------- the head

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


def stubble(hairline, cuts=1):
    """A see-through speckle over the scalp, so that the skin tone under it still shows."""
    def chosen(place):
        is_ear = place[2] < TOP - 0.07 and abs(place[0]) > 0.079
        return not is_ear and place[2] > hairline(place)

    def uv_at(place):
        out = (place - MIDDLE) / np.linalg.norm(place - MIDDLE)
        from_top = math.acos(np.clip(out[2], -1, 1)) / math.pi
        turn = math.atan2(out[1], out[0])
        return 0.5 + math.cos(turn) * from_top * 0.7, 0.5 + math.sin(turn) * from_top * 0.7

    shape = skin_shell(chosen, cuts, lambda place: 0.0007, uv_at)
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


def swept_line(root, way, length, lift, fall, random, stations=9):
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


def follow_face(obj, places, follows):
    """Gives something on the face the face's expressions, moving each place with the body point it follows."""
    for key in body.data.shape_keys.key_blocks:
        if key.name.startswith("face_"):
            made = obj.shape_key_add(name=key.name)
            made.value = 0
            moved = coordinates(key) - basis
            made.data.foreach_set("co", np.asarray(places + moved[follows], np.float32).ravel())


# ---------- what trousers share


def folds(point, gathers):
    """How far the cloth creases in or out here, in metres. gathers lists height, spread and depth of the
    places where it bunches."""
    x, y, z = point
    turn = round_leg(point) * (1 if x >= 0 else -1)
    wobble = noise.noise(Vector((x * 14, y * 14, z * 9)))
    rolls = math.sin((z + 0.02 * math.sin(turn * 2 + x * 9) + wobble * 0.03) * 2 * math.pi / 0.07)
    deep = sum(depth * math.exp(-((z - height) / spread) ** 2) for height, spread, depth in gathers)
    slant = noise.noise(Vector((turn * 2.1 + z * 5, z * 11 - turn * 1.3, x * 3)))
    shift = math.copysign(abs(rolls) ** 0.6, rolls) * deep + (1 - abs(slant) * 2.4) * 0.004
    return shift * (0.15 if z > 0.97 else 1)


def cloth_of(mesh):
    return BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [list(p.vertices) for p in mesh.polygons])


def trouser_surface(leg, seat, hem, gathers, faces):
    mesh = remeshed(loft_of_trousers(leg, seat, hem), 0.006, faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for vert in bm.verts:
        vert.co += vert.normal * folds(vert.co, gathers)
        spot, normal, _, _ = surface.find_nearest(vert.co)
        gap = (vert.co - spot).dot(normal)
        if gap < 0.008 and (vert.co - spot).length < 0.05:
            vert.co += normal * (0.008 - gap)
    bmesh.ops.bisect_plane(
        bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, waist_height(0)),
        plane_no=(0, -0.15, 1), clear_outer=True,
    )
    bmesh.ops.bisect_plane(
        bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=(0, 0, hem), plane_no=(0, 0, 1),
        clear_inner=True,
    )
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    return mesh


def cloth_uv(point):
    """Across the picture goes once round a leg with the front in the middle; up is the height, in the lower
    nine tenths. The top tenth is the pockets."""
    return round_leg(point) / (2 * math.pi) + 0.5, point[2] / 1.2 * 0.9


def trousers(name, shape, picture, roughness):
    places = np.array(shape.vertices)
    edges_of = bpy.data.meshes.new("edges")
    edges_of.from_pydata([tuple(v) for v in places], [], shape.faces)
    weights, moved, _ = cloth_weights(edges_of, places)
    bpy.data.meshes.remove(edges_of)
    obj = make("Legs." + name, shape.vertices, shape.faces, shape.uvs, weights,
               material_from("Legs " + name, picture, roughness), growth=1)
    obj.shape_key_add(name="Basis")
    for number, key_name in enumerate(physiques):
        key = obj.shape_key_add(name=key_name)
        key.data.foreach_set("co", np.asarray(places + moved[:, number], np.float32).ravel())
    return obj


def waistband(cloth, colour, name, puckering=0.0024):
    def edge(way):
        hit, _, _, _ = cloth.ray_cast(Vector((way[0] * 0.5, way[1] * 0.5 - 0.012, 0.98)), Vector(-way))
        return hit.y if hit else 0.0

    band = Shape()
    gathered_band(band, cloth, -0.042, 0.002, 0.0015, 40, puckering,
                  lambda z: (0.0, -0.012), 0.5, tilt=lambda way: waist_height(edge(way)))
    return band, material_from(name + " waistband", plain(colour, 0.35, 161), 0.85)


def on_cloth(cloth, start, towards, lift):
    hit, normal, _, _ = cloth.ray_cast(Vector(start), Vector(towards).normalized())
    if hit is None:
        hit, normal, _, _ = cloth.find_nearest(Vector(start))
    return np.array(hit) + np.array(normal) * lift


def hide_under(name, hem, torn=None):
    trunk = weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot",
                      "RightFoot") > 0.5
    unseen = trunk & (basis[:, 2] > hem + 0.04) & (basis[:, 2] < 0.97)
    if torn:
        # the skin stays wherever a tear can show it
        unseen &= np.array([not (unseen[i] and torn(points[i]) > -0.9) for i in range(len(points))])
    hides(body, name, unseen)

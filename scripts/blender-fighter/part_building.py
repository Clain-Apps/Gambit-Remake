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

from fighter_parts import coordinates, shaped_points, wear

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

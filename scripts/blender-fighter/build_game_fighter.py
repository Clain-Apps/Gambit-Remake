# Makes the game version of the fighter from the master in "Gambit fighters.blend", without changing the
# master. Run inside Blender with that file open:
#   exec(open(r"<repo>\scripts\blender-fighter\build_game_fighter.py").read())
# Then bake_textures.py, animate_fighter.py and export_fighter.py, in that order.
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

TargetService = sys.modules[
    "bl_ext.blender_org.mpfb.services.targetservice"
].TargetService
TARGETS = os.path.join(
    os.path.dirname(sys.modules["bl_ext.blender_org.mpfb"].__file__), "data", "targets"
)

COLLECTION = "Game fighter"
HEIGHT_STEPS = (1, 3, 5)  # low, middle and high of a stat; 2 and 4 are blends made in the game

# How far each step goes. Muscle and weight run from -1 (MPFB's least) to 1 (its most).
MUSCLE_BY_STRENGTH = {1: -1.0, 3: 0.05, 5: 1.0}
WEIGHT_BY_FITNESS = {1: 0.62, 3: 0.0, 5: -0.42}
# Share of the muscle sculpted onto the master that each strength keeps.
SCULPTED_MUSCLE_BY_STRENGTH = {1: 0.0, 3: 0.5, 5: 1.2}

FACES = {
    "focus": {"eyebrows-left-down": 0.7, "eyebrows-right-down": 0.7, "eye-left-slit": 0.45,
              "eye-right-slit": 0.45, "mouth-compression": 0.5},
    "exertion": {"eyebrows-left-down": 1.0, "eyebrows-right-down": 1.0, "eye-left-slit": 0.5,
                 "eye-right-slit": 0.5, "mouth-open": 0.45, "mouth-retraction": 0.8,
                 "nose-left-elevation": 0.7, "nose-right-elevation": 0.7},
    "pain": {"eye-left-closure": 0.85, "eye-right-closure": 0.65, "eyebrows-left-inner-up": 0.8,
             "eyebrows-right-inner-up": 0.8, "mouth-open": 0.35, "mouth-depression": 0.8,
             "mouth-retraction": 0.6},
    "exhausted": {"eye-left-closure": 0.4, "eye-right-closure": 0.4, "eyebrows-left-inner-up": 0.55,
                  "eyebrows-right-inner-up": 0.55, "mouth-open": 0.65, "mouth-depression": 0.4},
    "stunned": {"eye-left-opened-up": 1.0, "eye-right-opened-up": 0.5, "eyebrows-left-up": 0.8,
                "eyebrows-right-inner-up": 0.6, "mouth-open": 0.45},
    "victory": {"mouth-open": 0.7, "mouth-corner-puller": 1.0, "eyebrows-left-up": 0.4,
                "eyebrows-right-up": 0.4, "mouth-upward-retraction": 0.5},
}

master = bpy.data.objects["Human"]
master_rig = bpy.data.objects["Human.rig"]


def coordinates(key_block):
    values = np.empty(len(key_block.data) * 3, np.float32)
    key_block.data.foreach_get("co", values)
    return values.reshape(-1, 3).astype(np.float64)


def mixed_coordinates(obj):
    keys = obj.data.shape_keys.key_blocks
    result = coordinates(keys[0])
    for key in keys[1:]:
        if key.value and not key.mute:
            result += key.value * (coordinates(key) - coordinates(key.relative_key))
    return result


def read_target_deltas(names_to_paths):
    probe = master.copy()
    probe.data = master.data.copy()
    probe.shape_key_clear()
    probe.shape_key_add(name="Basis")
    bpy.context.scene.collection.objects.link(probe)
    deltas = {}
    for name, path in names_to_paths.items():
        TargetService.load_target(probe, path, weight=0.0, name=name)
        keys = probe.data.shape_keys.key_blocks
        deltas[name] = coordinates(keys[-1]) - coordinates(keys[0])
    bpy.data.objects.remove(probe, do_unlink=True)
    return deltas


def read_all_targets():
    paths = {}
    for muscle in ("min", "average", "max"):
        for weight in ("min", "average", "max"):
            name = f"universal-male-young-{muscle}muscle-{weight}weight"
            paths[f"{muscle}.{weight}"] = os.path.join(TARGETS, "macrodetails", name + ".target.gz")
    for name in ("stomach-tone-incr", "stomach-tone-decr", "stomach-pregnant-incr"):
        paths[name] = os.path.join(TARGETS, "stomach", name + ".target.gz")
    for name in ("torso-muscle-pectoral-incr", "torso-muscle-dorsi-incr", "measure-waist-circ-incr"):
        paths[name] = os.path.join(TARGETS, "torso", name + ".target.gz")
    paths["measure-neck-circ-incr"] = os.path.join(TARGETS, "neck", "measure-neck-circ-incr.target.gz")
    for face in FACES.values():
        for unit in face:
            paths[unit] = os.path.join(TARGETS, "expression", "units", "caucasian", unit + ".target.gz")
    return read_target_deltas(paths)


def blend_universal(targets, muscle, weight):
    def shares(level):
        return {"min": max(-level, 0), "average": 1 - abs(level), "max": max(level, 0)}

    return sum(
        muscle_share * weight_share * targets[f"{muscle_name}.{weight_name}"]
        for muscle_name, muscle_share in shares(muscle).items()
        for weight_name, weight_share in shares(weight).items()
    )


# The universal shapes already mixed into the master, so that a physique can replace them.
def master_universal(targets):
    result = 0
    for key in master.data.shape_keys.key_blocks:
        if not key.name.startswith("$md-universal") or not key.value:
            continue
        muscle = "max" if "max$mu" in key.name else "min" if "min$mu" in key.name else "average"
        weight = "max" if "max$wg" in key.name else "min" if "min$wg" in key.name else "average"
        result = result + key.value * targets[f"{muscle}.{weight}"]
    return result


def sculpted_muscle():
    keys = master.data.shape_keys.key_blocks
    return sum(
        key.value * (coordinates(key) - coordinates(keys[0]))
        for key in keys
        if key.value and (key.name == "Reference muscle" or ("muscle" in key.name and "$" not in key.name))
    )


def physique_delta(targets, strength, fitness):
    delta = blend_universal(targets, MUSCLE_BY_STRENGTH[strength], WEIGHT_BY_FITNESS[fitness])
    delta = delta - master_universal(targets)
    delta = delta + (SCULPTED_MUSCLE_BY_STRENGTH[strength] - 1) * sculpted_muscle()
    extra = {}
    if fitness == 5:
        extra = {"stomach-tone-incr": 1.0}
    if fitness == 1:
        extra = {"stomach-tone-decr": 0.8, "measure-waist-circ-incr": 0.55,
                 "stomach-pregnant-incr": {1: 0.07, 3: 0.14, 5: 0.12}[strength]}
    if strength == 5:
        extra.update({"torso-muscle-pectoral-incr": 0.35, "torso-muscle-dorsi-incr": 0.5,
                      "measure-neck-circ-incr": 0.6})
    for name, amount in extra.items():
        delta = delta + amount * targets[name]
    return delta


def group_weights(obj, prefix="mixamorig:"):
    names = {g.index: g.name for g in obj.vertex_groups}
    return [
        {names[e.group]: e.weight for e in v.groups
         if names[e.group].startswith(prefix) and not names[e.group].endswith(".001") and e.weight > 0}
        for v in obj.data.vertices
    ]


def new_collection():
    old = bpy.data.collections.get(COLLECTION)
    if old:
        for obj in list(old.objects):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if data.users == 0:
                (bpy.data.armatures if isinstance(data, bpy.types.Armature) else bpy.data.meshes).remove(data)
        bpy.data.collections.remove(old)
    collection = bpy.data.collections.new(COLLECTION)
    bpy.context.scene.collection.children.link(collection)
    return collection


def mesh_object(name, source_mesh, positions, collection):
    mesh = source_mesh.copy()
    mesh.name = name
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if mesh.shape_keys:
        obj.shape_key_clear()
    mesh.vertices.foreach_set("co", np.asarray(positions, np.float32).ravel())
    mesh.update()
    return obj


def delete_vertices(obj, doomed):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in doomed], context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()


def vertex_positions(obj):
    values = np.empty(len(obj.data.vertices) * 3, np.float32)
    obj.data.vertices.foreach_get("co", values)
    return values.reshape(-1, 3).astype(np.float64)


def select_only(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def decimate(obj, ratio, keep=None):
    select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bm = bmesh.from_edit_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    for vert in bm.verts:
        vert.select = not (keep is not None and keep[vert.index])
    bm.select_mode = {"VERT"}
    bm.select_flush_mode()
    bmesh.update_edit_mesh(obj.data)
    bpy.ops.mesh.decimate(ratio=ratio)
    bpy.ops.object.mode_set(mode="OBJECT")


def triangles(mesh):
    return sum(len(p.vertices) - 2 for p in mesh.polygons)


# Where each point of a lighter mesh sits on the full one, so that shapes and weights can be carried over.
def make_surface_map(points, surface_positions, surface_triangles, exact):
    tree = BVHTree.FromPolygons([Vector(p) for p in surface_positions], surface_triangles)
    kd = KDTree(len(exact))
    for order, (index, position) in enumerate(exact.items()):
        kd.insert(Vector(position), index)
    kd.balance()
    rows = []
    for point in points:
        _, index, distance = kd.find(Vector(point))
        if distance is not None and distance < 1e-5:
            rows.append(((index, index, index), (1.0, 0.0, 0.0)))
            continue
        hit, _, face, _ = tree.find_nearest(Vector(point))
        corners = surface_triangles[face]
        a, b, c = (Vector(surface_positions[i]) for i in corners)
        v0, v1, v2 = b - a, c - a, hit - a
        d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
        denominator = (d00 * d11 - d01 * d01) or 1e-12
        v = (d11 * d20 - d01 * d21) / denominator
        w = (d00 * d21 - d01 * d20) / denominator
        rows.append((tuple(corners), (1 - v - w, v, w)))
    return np.array([r[0] for r in rows]), np.array([r[1] for r in rows])


def carry(surface_map, values):
    indices, shares = surface_map
    return (values[indices] * shares[..., None]).sum(1)


def set_weights(obj, weights_per_vertex):
    obj.vertex_groups.clear()
    groups = {}
    for index, weights in enumerate(weights_per_vertex):
        top = sorted(weights.items(), key=lambda item: -item[1])[:4]
        total = sum(w for _, w in top) or 1
        for name, weight in top:
            if weight / total < 0.01:
                continue
            group = groups.get(name) or obj.vertex_groups.new(name=name)
            groups[name] = group
            group.add([index], weight / total, "REPLACE")


def carry_weights(surface_map, surface_weights):
    indices, shares = surface_map
    result = []
    for row, row_shares in zip(indices, shares):
        mixed = {}
        for index, share in zip(row, row_shares):
            for name, weight in surface_weights[index].items():
                mixed[name] = mixed.get(name, 0) + max(share, 0) * weight
        result.append(mixed)
    return result


# Spreads the weights between neighbours, so that joints bend in a curve rather than a crease. It stands in
# for the master's corrective smooth, which a game cannot run.
def smooth_weights(mesh, weights, rounds, fixed=()):
    names = sorted({name for row in weights for name in row})
    table = np.array([[row.get(name, 0.0) for name in names] for row in weights])
    original = table.copy()
    table = smooth_field(mesh, table, rounds)
    keep = np.array([any(part in names[i] for part in fixed) for i in range(len(names))], bool)
    if keep.any():
        held = original[:, keep].sum(1) > 0.5
        table[held] = original[held]
    return [{names[i]: row[i] for i in np.flatnonzero(row > 0.005)} for row in table]


def add_shapes(obj, basis, shapes):
    set_positions = np.asarray(basis, np.float32)
    obj.data.vertices.foreach_set("co", set_positions.ravel())
    obj.shape_key_add(name="Basis")
    for name, positions in shapes.items():
        key = obj.shape_key_add(name=name)
        key.data.foreach_set("co", np.asarray(positions, np.float32).ravel())
        key.value = 0


def attach_to_rig(obj, rig):
    obj.parent = rig
    obj.modifiers.clear()
    obj.modifiers.new("Armature", "ARMATURE").object = rig


def smooth_field(mesh, field, rounds):
    edges = np.array([e.vertices for e in mesh.edges])
    for _ in range(rounds):
        total = np.zeros_like(field)
        count = np.zeros((len(field), 1))
        for a, b in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, a], field[edges[:, b]])
            np.add.at(count, edges[:, a], 1)
        field = field * 0.5 + 0.5 * total / np.maximum(count, 1)
    return field


# Lifts anything that has ended up under the skin back out of it.
def keep_outside(points, surface_positions, surface_triangles, gap):
    tree = BVHTree.FromPolygons([Vector(p) for p in surface_positions], surface_triangles)
    result = points.copy()
    for i, point in enumerate(points):
        hit, normal, _, distance = tree.find_nearest(Vector(point), 0.08)
        if hit is None:
            continue
        height = (Vector(point) - hit).dot(normal)
        if height < gap:
            result[i] = np.array(hit + normal * gap)
    return result


def make_hair(collection, offset):
    source = bpy.data.objects["Fighter.mohawk"].data
    points = np.empty(len(source.vertices) * 3, np.float32)
    source.vertices.foreach_get("co", points)
    strands = points.reshape(-1, 12, 4, 3).mean(2).astype(np.float64)  # 2153 strands of 12 rings

    # The strands that are furthest from each other keep the shape of the whole mohawk.
    features = np.concatenate([strands[:, 0], strands[:, 6], strands[:, 11]], 1)
    chosen = [int(np.argmax(features[:, 2]))]
    distance = np.linalg.norm(features - features[chosen[0]], axis=1)
    while len(chosen) < 560:
        chosen.append(int(np.argmax(distance)))
        distance = np.minimum(distance, np.linalg.norm(features - features[chosen[-1]], axis=1))

    random = np.random.default_rng(7)
    vertices, faces, uvs = [], [], []
    stations = (0, 2, 4, 7, 9, 11)
    widths = (0.0085, 0.0105, 0.0100, 0.0075, 0.0045, 0.0006)
    for order, index in enumerate(chosen):
        line = strands[index][list(stations)]
        along = line[-1] - line[0]
        along /= np.linalg.norm(along) or 1
        side = np.cross(along, (1.0, 0.0, 0.0) if order % 4 else (0.0, -1.0, 0.0))
        side /= np.linalg.norm(side) or 1
        twist = random.uniform(-0.6, 0.6)
        side = side * math.cos(twist) + np.cross(along, side) * math.sin(twist)
        first = len(vertices)
        column = random.integers(0, 4) / 4
        for station, (centre, width) in enumerate(zip(line, widths)):
            for edge in (-1, 1):
                vertices.append(centre + side * width * 0.5 * edge - offset)
                uvs.append((column + (0.125 + edge * 0.115), station / 5))
        for station in range(5):
            a = first + station * 2
            faces.append((a, a + 1, a + 3, a + 2))

    mesh = bpy.data.meshes.new("Hair")
    mesh.from_pydata(vertices, [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    obj = bpy.data.objects.new("Hair", mesh)
    collection.objects.link(obj)
    set_weights(obj, [{"mixamorig:Head": 1.0}] * len(vertices))
    return obj


def make_rig(collection, offset):
    rig = master_rig.copy()
    rig.data = master_rig.data.copy()
    rig.name = "FighterRig"
    rig.data.name = "FighterRig"
    rig.animation_data_clear()
    collection.objects.link(rig)
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    select_only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    for bone in rig.data.edit_bones:
        bone.use_connect = False
    for bone in rig.data.edit_bones:
        bone.head = bone.head - Vector(offset)
        bone.tail = bone.tail - Vector(offset)
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def build():
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    collection = new_collection()
    targets = read_all_targets()

    full = mixed_coordinates(master)
    master.data.calc_loop_triangles()
    body_group = master.vertex_groups["body"].index
    in_body = np.array([any(g.group == body_group and g.weight > 0 for g in v.groups) for v in master.data.vertices])
    surface_triangles = [list(t.vertices) for t in master.data.loop_triangles if all(in_body[i] for i in t.vertices)]
    surface_weights = group_weights(master)

    physiques = {
        (s, f): full + physique_delta(targets, s, f) for s in HEIGHT_STEPS for f in HEIGHT_STEPS
    }
    ordinary = physiques[(3, 3)]
    offset = np.array((0.0, 0.0, ordinary[in_body][:, 2].min()))
    faces = {name: sum(amount * targets[unit] for unit, amount in units.items()) for name, units in FACES.items()}
    rig = make_rig(collection, offset)

    # ---------- garments, worked out first because the skin under them is thrown away
    garments = {}
    for name, sources, ratio, gap in (
        ("Shorts", ["Fighter.shorts"], 0.16, 0.007),
        ("Wraps", ["Fighter.wrap.black", "Fighter.wrap.cream"], 0.055, 0.003),
    ):
        parts = []
        for source_name in sources:
            source = bpy.data.objects[source_name]
            part = mesh_object(source_name + ".game", source.data, mixed_coordinates(source), collection)
            if source_name == "Fighter.shorts":
                bm = bmesh.new()
                bm.from_mesh(part.data)
                bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1], context="FACES")
                bm.to_mesh(part.data)
                bm.free()
            decimate(part, ratio)
            # Which wrap a face belongs to, for painting them later.
            colour = part.data.attributes.get("Colour")
            if colour:
                part.data.attributes.remove(colour)
            if len(sources) > 1:
                tag = part.data.attributes.new("side", "INT", "FACE")
                tag.data.foreach_set("value", [sources.index(source_name)] * len(part.data.polygons))
            parts.append(part)
        if len(parts) > 1:
            select_only(parts[0])
            for part in parts[1:]:
                part.select_set(True)
            bpy.ops.object.join()
        garment = parts[0]
        garment.name = garment.data.name = name
        points = vertex_positions(garment)
        surface_map = make_surface_map(points, full, surface_triangles, {})
        shapes = {}
        for key, positions in physiques.items():
            moved = points + smooth_field(garment.data, carry(surface_map, positions - full), 12)
            shapes[key] = keep_outside(moved, positions, surface_triangles, gap)
        set_weights(garment, smooth_weights(garment.data, carry_weights(surface_map, surface_weights), 10 if name == "Shorts" else 2))
        garments[name] = (garment, shapes)

    # ---------- body
    body = mesh_object("Body", master.data, full, collection)
    delete_vertices(body, np.flatnonzero(~in_body))
    head = [
        sum(w for name, w in weights.items() if name.endswith(("Head", "Neck"))) > 0.4
        for weights, inside in zip(surface_weights, in_body) if inside
    ]
    decimate(body, 0.5, keep=head)

    hidden = find_hidden_skin(body, garments["Shorts"][1][(3, 3)], garments["Shorts"][0], 0.03, hem_margin=0.11)
    hidden |= find_hidden_skin(body, garments["Wraps"][1][(3, 3)], garments["Wraps"][0], 0.014)
    delete_vertices_of_faces(body, hidden)

    points = vertex_positions(body)
    exact = {int(i): full[i] for i in np.flatnonzero(in_body)}
    surface_map = make_surface_map(points, full, surface_triangles, exact)
    set_weights(body, smooth_weights(body.data, carry_weights(surface_map, surface_weights), 5, fixed=("Hand", "Head", "Foot", "Toe")))
    basis = carry(surface_map, ordinary) - offset
    shapes = {
        f"physique_s{s}_f{f}": carry(surface_map, physiques[(s, f)]) - offset
        for s, f in physiques if (s, f) != (3, 3)
    }
    for name, delta in faces.items():
        shapes[f"face_{name}"] = basis + carry(surface_map, delta)
    for attribute in [a.name for a in body.data.attributes if a.name == "Shaved"]:
        body.data.attributes.remove(body.data.attributes[attribute])
    add_shapes(body, basis, shapes)
    attach_to_rig(body, rig)

    for name, (garment, garment_shapes) in garments.items():
        add_shapes(
            garment,
            garment_shapes[(3, 3)] - offset,
            {f"physique_s{s}_f{f}": garment_shapes[(s, f)] - offset for s, f in garment_shapes if (s, f) != (3, 3)},
        )
        attach_to_rig(garment, rig)

    # ---------- eyes and hair, the same for every physique
    source = bpy.data.objects["Human.low-poly"]
    eyes = mesh_object("Eyes", source.data, mixed_coordinates(source) - offset, collection)
    select_only(eyes)
    subdivision = eyes.modifiers.new("Smooth", "SUBSURF")
    subdivision.levels = 1
    bpy.ops.object.modifier_apply(modifier=subdivision.name)
    set_weights(eyes, [{"mixamorig:Head": 1.0}] * len(eyes.data.vertices))
    attach_to_rig(eyes, rig)
    attach_to_rig(make_hair(collection, offset), rig)

    bpy.context.scene["fighter_offset"] = float(offset[2])
    return {
        obj.name: (len(obj.data.vertices), triangles(obj.data))
        for obj in collection.objects if obj.type == "MESH"
    }


# Skin that a garment covers well away from its openings, and so can never be seen.
def find_hidden_skin(body, garment_points, garment, margin, hem_margin=None):
    bm = bmesh.new()
    bm.from_mesh(garment.data)
    border = [v.index for v in bm.verts if v.is_boundary]
    polygons = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    tree = BVHTree.FromPolygons([Vector(p) for p in garment_points], polygons)
    kd = KDTree(len(border))
    for order, index in enumerate(border):
        kd.insert(Vector(garment_points[index]), order)
    kd.balance()
    # The lower hem is cut ragged by the picture, further up than the mesh ends.
    middle = (garment_points[:, 2].min() + garment_points[:, 2].max()) / 2
    hem = [i for i in border if garment_points[i][2] < middle]
    hem_tree = KDTree(max(len(hem), 1))
    for order, index in enumerate(hem):
        hem_tree.insert(Vector(garment_points[index]), order)
    hem_tree.balance()
    body.data.update()
    normals = [v.normal.copy() for v in body.data.vertices]
    covered = []
    for vertex, normal in zip(body.data.vertices, normals):
        hit = tree.ray_cast(vertex.co - normal * 0.004, normal, 0.05)[0]
        clear_of_hem = hem_margin is None or kd_distance(hem_tree, vertex.co) > hem_margin
        covered.append(hit is not None and kd.find(vertex.co)[2] > margin and clear_of_hem)
    return {p.index for p in body.data.polygons if all(covered[i] for i in p.vertices)}


def kd_distance(tree, point):
    distance = tree.find(point)[2]
    return math.inf if distance is None else distance


def delete_vertices_of_faces(obj, face_indices):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in face_indices], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()


result = build()

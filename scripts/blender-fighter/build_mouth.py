# Gives the fighter the inside of a mouth: a deep, dark cavity in the body, and an object "Mouth" of teeth, gums
# and tongue. The lower set follows the jaw in every expression. Run inside Blender with the art file open;
# running it again rebuilds both.
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

body = bpy.data.objects["Body"]
keys = body.data.shape_keys.key_blocks

# Where the parts sit, in metres. The fighter faces -Y.
FRONT = -0.1525          # the front of the upper front teeth
ARCH = 48                # how sharply the rows of teeth curve back
BITE = 1.5772            # where the upper and lower teeth meet
CAVITY_DEPTH = 0.030
# width, thickness, height of each tooth, from the middle outwards
TEETH = [(0.0066, 0.0030, 0.0095), (0.0054, 0.0030, 0.0085), (0.0057, 0.0045, 0.0092), (0.0052, 0.0058, 0.0076),
         (0.0052, 0.0060, 0.0072), (0.0074, 0.0076, 0.0066)]
# the first tooth of each row, counted from the middle, that sits in the shadow of the cheek
SHADOWED_UPPER, SHADOWED_LOWER = 3, 2


def read(key):
    values = np.empty(len(body.data.vertices) * 3, np.float32)
    keys[key].data.foreach_get("co", values)
    return values.reshape(-1, 3).astype(float)


def worn_shape():
    """The head as the game gets it: the basis with the shaping done by hand, the cavity aside."""
    base = read("Basis")
    return base + sum(read(k.name) - base for k in keys[1:]
                      if not k.name.startswith(("physique_", "face_", "head_")) and k.name != "Mouth cavity")


def material(name, colour, roughness, gloss=0.5):
    made = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    made.use_nodes = True
    shader = made.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = gloss
    made.diffuse_color = (*colour, 1)
    return made


def open_cavity():
    """Pushes the hidden back wall of the mouth deep into the head and darkens it."""
    shape = worn_shape()
    polygons = [list(p.vertices) for p in body.data.polygons]
    tree = BVHTree.FromPolygons([tuple(v) for v in shape], polygons)
    directions = [Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
                  for e in map(math.radians, (-60, -35, -15, 0, 15, 35, 60))
                  for a in map(math.radians, (-70, -45, -20, 0, 20, 45, 70))]

    def is_hidden(points):
        centre = points.mean(0)
        if not (abs(centre[0]) < 0.04 and 1.55 < centre[2] < 1.61 and centre[1] < -0.10):
            return False
        normal = np.cross(points[1] - points[0], points[2] - points[0])
        origin = Vector(centre + normal / (np.linalg.norm(normal) + 1e-12) * 0.0003)
        return all(tree.ray_cast(origin, direction, 0.5)[0] is not None for direction in directions)

    hidden = {i for i, corners in enumerate(polygons) if is_hidden(shape[corners])}
    # how many edges each hidden vertex is from the skin that can be seen
    seen = {v for i, corners in enumerate(polygons) if i not in hidden for v in corners}
    inside = {v for i in hidden for v in polygons[i]} - seen
    neighbours = {}
    for edge in body.data.edges:
        a, b = edge.vertices
        neighbours.setdefault(a, []).append(b)
        neighbours.setdefault(b, []).append(a)
    rings, reached = {}, seen
    for ring in (1, 2, 3):
        found = {v for v in inside if v not in reached and any(n in reached for n in neighbours[v])}
        rings.update({v: ring for v in found})
        reached = reached | found
    push = np.zeros(len(shape))
    for v in inside:
        push[v] = {1: 0.35, 2: 0.75}.get(rings.get(v), 1.0)
    key = keys.get("Mouth cavity") or body.shape_key_add(name="Mouth cavity", from_mix=False)
    key.relative_key = keys["Basis"]
    moved = read("Basis")
    moved[:, 1] += push * CAVITY_DEPTH
    key.data.foreach_set("co", moved.astype(np.float32).ravel())
    key.value = 1
    lining = material("Mouth lining", (0.014, 0.002, 0.002), 1.0, gloss=0.0)
    if lining.name not in body.data.materials:
        body.data.materials.append(lining)
    slot = body.data.materials.find(lining.name)
    for i in hidden:
        body.data.polygons[i].material_index = slot
    body.data.update()


def jaw_drops():
    """How far the lower lip moves in each expression, which the lower teeth and tongue follow."""
    base, shape = read("Basis"), worn_shape()
    lip = np.where((np.abs(shape[:, 0]) < 0.006) & (shape[:, 2] > 1.566) & (shape[:, 2] < 1.576)
                   & (shape[:, 1] < -0.154))[0]
    return {k.name: (read(k.name) - base)[lip].mean(0) for k in keys if k.name.startswith("face_")}


def arch_point(distance):
    """The place and heading of the tooth row, that far along it from the middle."""
    x, travelled = 0.0, 0.0
    while travelled < abs(distance):
        travelled += math.hypot(0.0002, ARCH * ((x + 0.0002) ** 2 - x ** 2))
        x += 0.0002
    side = 1 if distance >= 0 else -1
    heading = math.atan(2 * ARCH * x) * side
    return Vector((x * side, FRONT + ARCH * x * x, 0)), heading


def add_blob(mesh, centre, size, heading, slot, squareness, shape=None, segments=(10, 6)):
    """A rounded block: a sphere squared off, sized, turned about the vertical and put in place."""
    made = bmesh.ops.create_uvsphere(mesh, u_segments=segments[0], v_segments=segments[1], radius=1)["verts"]
    turn = (math.cos(heading), math.sin(heading))
    for vertex in made:
        p = [math.copysign(abs(c) ** squareness, c) for c in vertex.co]
        if shape:
            p = shape(p)
        x, y, z = (p[i] * size[i] / 2 for i in range(3))
        vertex.co = centre + Vector((x * turn[0] - y * turn[1], x * turn[1] + y * turn[0], z))
    for face in {f for v in made for f in v.link_faces}:
        face.material_index, face.smooth = slot, True
    return made


def build_parts():
    """Teeth and gums of both jaws and the tongue. Returns the mesh and the vertices that belong to the lower jaw."""
    mesh = bmesh.new()
    lower, upper_jaw = [], []
    for upper in (True, False):
        along = 0.0
        set_back, narrowing = (0.0, 1.0) if upper else (0.0028, 0.9)
        for index, (width, thickness, height) in enumerate(TEETH):
            for side in (1, -1):
                place, heading = arch_point((along + width / 2) * narrowing * side)
                tall = height if upper else height * 0.9
                middle = BITE - 0.0012 + tall / 2 if upper else BITE + 0.0006 - tall / 2
                place += Vector((0, set_back + thickness / 2, middle))
                point = (lambda p: [p[0] * (1 - 0.35 * max(0, -p[2] if upper else p[2])), p[1], p[2]]) \
                    if index == 2 else None
                slot = 4 if index >= (SHADOWED_UPPER if upper else SHADOWED_LOWER) else 0
                made = add_blob(mesh, place, (width * narrowing, thickness, tall), heading, slot, 0.45, point)
                (upper_jaw if upper else lower).extend(made)
            along += width
        for i in range(-11, 12):
            place, heading = arch_point(i / 11 * along * narrowing)
            place += Vector((0, set_back + 0.0045, BITE + 0.0092 if upper else BITE - 0.0092))
            made = add_blob(mesh, place, (0.0095, 0.0085, 0.0062), heading, 1, 0.9, segments=(8, 5))
            (upper_jaw if upper else lower).extend(made)

    def grooved(p):
        return [p[0], p[1], p[2] - (0.35 * math.exp(-(p[0] / 0.18) ** 2) if p[2] > 0 else 0)]

    lower += add_blob(mesh, Vector((0, -0.1340, BITE - 0.0048)), (0.031, 0.030, 0.0095), 0, 2, 0.85, grooved, (16, 10))
    # a closed bag behind it all, so that nothing is ever seen through the head
    bag = add_blob(mesh, Vector((0, -0.1230, BITE - 0.006)), (0.052, 0.050, 0.044), 0, 3, 1.0, segments=(14, 10))
    bmesh.ops.delete(mesh, geom=[f for f in {f for v in bag for f in v.link_faces} if f.calc_center_median().y < -0.138],
                     context="FACES")
    bag = [v for v in bag if v.is_valid]
    bmesh.ops.reverse_faces(mesh, faces=list({f for v in bag for f in v.link_faces}))
    mesh.verts.index_update()
    return mesh, [v.index for v in lower], [v.index for v in upper_jaw]


def build_mouth():
    mesh, lower, upper = build_parts()
    old = bpy.data.objects.get("Mouth")
    if old:
        bpy.data.meshes.remove(old.data)
    data = bpy.data.meshes.new("Mouth")
    mesh.to_mesh(data)
    mesh.free()
    for made in (material("Teeth", (0.42, 0.36, 0.27), 0.35), material("Gums", (0.28, 0.055, 0.055), 0.4),
                 material("Tongue", (0.33, 0.075, 0.075), 0.5),
                 bpy.data.materials["Mouth lining"],
                 material("Teeth shadow", (0.13, 0.095, 0.07), 0.5, gloss=0.2)):
        data.materials.append(made)
    mouth = bpy.data.objects.new("Mouth", data)
    for collection in body.users_collection:
        collection.objects.link(mouth)
    mouth.parent, mouth.matrix_world = body.parent, body.matrix_world.copy()
    mouth.vertex_groups.new(name="mixamorig:Head").add(range(len(data.vertices)), 1.0, "REPLACE")
    armature = next(m for m in body.modifiers if m.type == "ARMATURE")
    mouth.modifiers.new("Armature", "ARMATURE").object = armature.object
    opened = np.array([v.co for v in data.vertices])
    # With the lips together the teeth and tongue wait further back, or they would show through the seam.
    teeth = upper + lower
    shut = opened.copy()
    shut[teeth] += (0, 0.008, 0)
    shut[upper] += (0, 0, 0.0045)
    shut[lower] += (0, 0, -0.0075)
    mouth.shape_key_add(name="Basis", from_mix=False).data.foreach_set("co", shut.astype(np.float32).ravel())
    data.vertices.foreach_set("co", shut.astype(np.float32).ravel())
    for name, drop in jaw_drops().items():
        moved = shut.copy()
        if drop[2] < -0.003:
            moved = opened.copy()
            moved[upper] += (0, 0.0015, -0.0035)
            moved[lower] += (0, max(drop[1], 0) * 0.5, drop[2] * 0.9)
        key = mouth.shape_key_add(name=name, from_mix=False)
        key.data.foreach_set("co", moved.astype(np.float32).ravel())
        key.value = 0

open_cavity()
build_mouth()

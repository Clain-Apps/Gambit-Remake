# Gives a finished model the nine bodies of the game fighter, taking the model as it came as the strength 1,
# fitness 3 one. At every height of the trunk and every place along a limb, each body is moved out or in by
# as far as the game fighter's skin moves between those two of its bodies. The fittest also get furrows
# between their muscles, and a picture shaded to match; the unfit get a picture with the detail smoothed
# away. build_finished_model.py runs it.
import bmesh
import bpy
import numpy as np
from mathutils.kdtree import KDTree

from muscle_shapes import muscle_heights

STRENGTHS = FITNESSES = (1, 3, 5)
BASE = (1, 3)
TRUNK = ("Hips", "Spine", "Spine1", "Spine2", "Neck", "LeftShoulder", "RightShoulder")
LIMBS = ("Arm", "ForeArm", "UpLeg", "Leg")
# Where the trousers start. Below it the legs take only part of the change, since the cloth hangs loose.
WAISTBAND, LOOSE_CLOTH = 1.04, 0.6
# How deeply the muscles of the fittest are parted, by strength, and how dark the furrows are painted.
PARTING = {1: 0.55, 3: 0.65, 5: 0.75}
FURROW_SHADE = 0.34
# How much further apart the strengths stand above the waist than the game fighter's do: on a frame this slim
# the same few millimetres hardly show.
STRENGTH_GAIN = {1: 1.0, 3: 1.25, 5: 1.5}


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def read_bones(rig):
    return {bone.name.split(":")[1]: (np.array(bone.head_local), np.array(bone.tail_local)) for bone in rig.data.bones}


def read_weights(body):
    names = [group.name.split(":")[-1] for group in body.vertex_groups]
    weights = {name: np.zeros(len(body.data.vertices), np.float32) for name in names}
    for vertex in body.data.vertices:
        for held in vertex.groups:
            weights[names[held.group]][vertex.index] = held.weight
    return weights


def read_points(holder, count):
    points = np.empty(count * 3, np.float32)
    holder.foreach_get("co", points)
    return points.reshape(-1, 3).astype(float)


def read_game_physiques(template):
    """The game fighter's nine bodies, with its skeleton and weights."""
    bpy.ops.wm.open_mainfile(filepath=template, load_ui=False)
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    keys = body.data.shape_keys.key_blocks
    count = len(body.data.vertices)
    middle = read_points(keys["Basis"].data, count)
    shapes = {(3, 3): middle}
    for strength in STRENGTHS:
        for fitness in FITNESSES:
            if (strength, fitness) != (3, 3):
                shapes[strength, fitness] = read_points(keys[f"physique_s{strength}_f{fitness}"].data, count)
    return {"bones": read_bones(rig), "weights": read_weights(body), "shapes": shapes}


def limb_places(points, bone):
    """Where points lie round a bone: how far along it, which way round, and the way and distance out."""
    head, tail = bone
    length = np.linalg.norm(tail - head)
    axis = (tail - head) / length
    along = (points - head) @ axis / length
    out = points - head - np.outer(along * length, axis)
    distance = np.linalg.norm(out, axis=1)
    front = np.array((0.0, -1.0, 0.0)) + axis * axis[1]
    front /= np.linalg.norm(front)
    outer = np.cross(axis, front) * np.sign(head[0])
    round_it = np.arctan2(out @ outer, out @ front)
    return along, round_it, out / np.maximum(distance, 1e-9)[:, None], distance


def trunk_places(points, bones, game_bones):
    """The same for the trunk, whose middle is a line up through the spine. Heights are given as the game
    fighter's, joint for joint."""
    joints = ("Hips", "Spine", "Spine1", "Spine2", "Neck", "Head")
    heights = [bones[joint][0][2] for joint in joints]
    forward = np.interp(points[:, 2], heights, [bones[joint][0][1] for joint in joints])
    height = points[:, 2] + np.interp(points[:, 2], heights,
                                      [game_bones[joint][0][2] - bones[joint][0][2] for joint in joints])
    out = np.stack((points[:, 0], points[:, 1] - forward, 0 * forward), axis=1)
    distance = np.linalg.norm(out, axis=1)
    round_it = np.arctan2(np.abs(out[:, 0]), -out[:, 1])
    return height, round_it, out / np.maximum(distance, 1e-9)[:, None], distance


def evened(wanted, known, values, spread_along, spread_round=np.radians(22)):
    """The values known at places on the game fighter, read off at the places wanted."""
    found = np.zeros(len(wanted[0]))
    for first in range(0, len(found), 1000):
        along = (wanted[0][first:first + 1000, None] - known[0][None]) / spread_along
        turn = np.angle(np.exp(1j * (wanted[1][first:first + 1000, None] - known[1][None]))) / spread_round
        nearness = -(along ** 2 + turn ** 2)
        nearness = np.exp(nearness - nearness.max(axis=1, keepdims=True))
        found[first:first + 1000] = nearness @ values / nearness.sum(axis=1)
    return found


def physique_moves(points, weights, bones, game):
    """How far each point of the model moves for each of the nine bodies."""
    nothing = np.zeros(len(points))
    total = {build: np.zeros_like(points) for build in game["shapes"]}
    base = game["shapes"][BASE]

    def share_of(table, names, count):
        return sum((table.get(name, np.zeros(count)) for name in names), np.zeros(count))

    parts = [("trunk", TRUNK)] + [(side + limb, (side + limb,)) for side in ("Left", "Right") for limb in LIMBS]
    for part, names in parts:
        mine = share_of(weights, names, len(points))
        theirs = share_of(game["weights"], names, len(base)) > 0.5
        moved = np.flatnonzero(mine > 0.001)
        if part == "trunk":
            wanted = trunk_places(points[moved], bones, game["bones"])
            known = trunk_places(base[theirs], game["bones"], game["bones"])
            spread = 0.045
        else:
            wanted = limb_places(points[moved], bones[part])
            known = limb_places(base[theirs], game["bones"][part])
            spread = 0.09
        looseness = nothing + 1
        if part.endswith("Leg"):
            looseness = np.where(points[:, 2] < WAISTBAND, LOOSE_CLOTH, 1.0)
        for build, shape in game["shapes"].items():
            if build == BASE:
                continue
            there = trunk_places(shape[theirs], game["bones"], game["bones"]) if part == "trunk" else \
                limb_places(shape[theirs], game["bones"][part])
            further = evened(wanted, known, there[3] - known[3], spread)
            total[build][moved] += wanted[2] * (further * mine[moved] * looseness[moved])[:, None]
    return total


def subdivide_upper_body(body):
    """Splits the triangles above the waist without moving anything, so that muscles have points to shape."""
    mesh = bmesh.new()
    mesh.from_mesh(body.data)
    edges = [edge for edge in mesh.edges
             if all(WAISTBAND - 0.02 < vertex.co.z < 1.54 and abs(vertex.co.x) < 0.68 for vertex in edge.verts)]
    bmesh.ops.subdivide_edges(mesh, edges=edges, cuts=1, use_grid_fill=True)
    mesh.to_mesh(body.data)
    mesh.free()
    body.data.shade_smooth()


def skin_only(points):
    """How much each place may be shaped as bare skin: not the trousers, the head or the hands."""
    return ramp(points[:, 2], WAISTBAND + 0.01, WAISTBAND + 0.06) * ramp(points[:, 2], 1.53, 1.47) * \
        ramp(np.abs(points[:, 0]), 0.67, 0.6)


def furrow_depths(rig, points, weights, strength):
    shares = {name: value.astype(float) for name, value in weights.items()}
    furrow = muscle_heights(rig, points, shares, 0.4, 0.5, PARTING[strength])[1]
    return furrow * PARTING[strength] * skin_only(points)


def add_physiques(body, rig, game):
    subdivide_upper_body(body)
    count = len(body.data.vertices)
    points = read_points(body.data.vertices, count)
    weights = read_weights(body)
    moves = physique_moves(points, weights, read_bones(rig), game)
    edges = np.array([edge.vertices for edge in body.data.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=count), 1)[:, None]

    def smoothed(values, rounds):
        for _ in range(rounds):
            total = np.zeros_like(values)
            np.add.at(total, both_ways[:, 0], values[both_ways[:, 1]])
            values = (values + total / neighbours) / 2
        return values

    normals = np.array([vertex.normal for vertex in body.data.vertices])
    # the chest, back, shoulders and arms, and not the belly or the head and hands
    upper = (ramp(points[:, 2], 1.14, 1.26) * ramp(points[:, 2], 1.56, 1.5) * ramp(np.abs(points[:, 0]), 0.69, 0.62))[:, None]
    across, height = np.abs(points[:, 0]), points[:, 2]
    shoulders = (ramp(across, 0.09, 0.15) * ramp(across, 0.34, 0.26) * ramp(height, 1.38, 1.43))[:, None]
    flanks = ramp(across, 0.07, 0.13) * ramp(across, 0.24, 0.19) * ramp(height, 1.16, 1.23) * ramp(height, 1.44, 1.38)
    body.shape_key_add(name="Basis", from_mix=False)
    for (strength, fitness), move in moves.items():
        if (strength, fitness) == BASE:
            continue
        lightest = moves.get((1, fitness), 0)
        move = move + (move - lightest) * (STRENGTH_GAIN[strength] - 1) * upper
        move = smoothed(move, 3)
        # Left as measured, the big shoulders rise into humps and the back flares out under the arms.
        move = move + (smoothed(move, 14) - move) * shoulders
        move[:, 2] *= 1 - 0.55 * shoulders[:, 0]
        move[:, 0] *= 1 - 0.45 * flanks
        if fitness == 5:
            furrows = smoothed(furrow_depths(rig, points, weights, strength)[:, None], 1)
            move = move - normals * furrows * 0.9
        key = body.shape_key_add(name=f"physique_s{strength}_f{fitness}", from_mix=False)
        key.data.foreach_set("co", (points + move).astype(np.float32).ravel())


def paint_physiques(body, rig, spots):
    """A picture for each fitness, on nodes named for it. "spots" is the point of the body each pixel of the
    picture is drawn on."""
    material = body.data.materials[0]
    tree = material.node_tree
    surface = tree.nodes["Principled BSDF"]
    node = surface.inputs["Base Color"].links[0].from_node
    node.name = "Picture f3"
    size = node.image.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    node.image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    colour = pixels[..., :3]

    # the marks and furrows are worked out at half the size, and drawn up to the picture's own
    step = size // spots.shape[0]
    places = np.nan_to_num(spots, nan=99.0).reshape(-1, 3).astype(float)
    weights = read_weights(body)
    nearest = nearest_points(body, places)
    shares = {name: value[nearest].astype(float) for name, value in weights.items()}
    drawn = ~np.isnan(spots[..., 0])

    def full_size(values):
        return np.repeat(np.repeat(values.reshape(spots.shape[:2]), step, axis=0), step, axis=1)

    # skin, and not the tattoo or the trousers: warm, and not dark
    is_skin = ramp(colour[..., 0] - colour[..., 2], 0.08, 0.16) * ramp(colour.mean(axis=2), 0.22, 0.34)
    bare = full_size(np.where(drawn.ravel(), skin_only(places), 0.0))

    def blurred(values, radius):
        for axis in (0, 1):
            for _ in range(2):
                summed = np.cumsum(np.concatenate((values.take(range(-radius - 1, 0), axis), values,
                                                   values.take(range(radius), axis)), axis=axis), axis=axis, dtype=float)
                length = values.shape[axis]
                values = (summed.take(range(2 * radius + 1, 2 * radius + 1 + length), axis)
                          - summed.take(range(length), axis)) / (2 * radius + 1)
        return values

    weight = blurred(is_skin, 14)
    even = np.stack([blurred(colour[..., c] * is_skin, 14) for c in range(3)], axis=2)
    even /= np.maximum(weight, 1e-4)[..., None]
    smoothing = (bare * is_skin * 0.85)[..., None]
    soft = colour * (1 - smoothing) + even * smoothing

    furrows = muscle_heights(rig, places, shares, 0.4, 0.5, 0.7)[1]
    shade = np.clip(furrows / 0.009, 0, 1) * skin_only(places) * drawn.ravel()
    # lightly on the back, where dark lines read as stripes
    shade *= 1 - 0.65 * ramp(places[:, 1], -0.01, 0.04)
    shade = blurred(full_size(shade), 5) * FURROW_SHADE * (0.4 + 0.6 * is_skin)
    defined = colour * (1 - shade[..., None])

    for name, painted in (("Picture f1", soft), ("Picture f5", defined)):
        image = bpy.data.images.new(f"{node.image.name}_{name[-2:]}", size, size, alpha=True)
        full = pixels.copy()
        full[..., :3] = painted
        image.pixels.foreach_set(np.ascontiguousarray(full, np.float32).ravel())
        image.pack()
        copy = tree.nodes.new("ShaderNodeTexImage")
        copy.name, copy.image = name, image


def nearest_points(body, places):
    tree = KDTree(len(body.data.vertices))
    for vertex in body.data.vertices:
        tree.insert(vertex.co, vertex.index)
    tree.balance()
    return np.array([tree.find(place)[1] for place in places])

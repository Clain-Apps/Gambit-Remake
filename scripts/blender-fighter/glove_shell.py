# A fingerless glove is the hand's own surface, cut off cleanly short of the finger tips and up the wrist and
# lifted a little off the skin, so that it moves and grows exactly as the hand under it does. Every cut edge is
# turned down onto the skin, which gives the glove its thickness and leaves no gap. build_looks.py and
# build_fighting_gloves.py share this.
import types

import bmesh
import bpy
import numpy as np

from part_building import BONE, body, head_of

FINGERS = ("Thumb", "Index", "Middle", "Ring", "Pinky")
# How far under the skin the turned edge ends, and how far inside a cut the skin must be to be left out, in metres.
TUCK = 0.0006
UNSEEN_BY = 0.004


def hand_layout(side, finger_cuts, cuff):
    """One hand's wrist, which way its palm faces, and where each finger of the glove is cut. finger_cuts says
    on which bone of each finger and how far along it; cuff is how far up the arm the glove reaches, in metres."""
    wrist = head_of(side + "Hand")
    elbow = head_of(side + "ForeArm")
    up_arm = (elbow - wrist) / np.linalg.norm(elbow - wrist)
    cuts = {}
    for finger, (bone, share) in finger_cuts.items():
        joints = [head_of(f"{side}Hand{finger}{n}") for n in (1, 2, 3)]
        start, end = joints[bone - 1], joints[bone]
        cuts[finger] = (start + (end - start) * share, (end - start) / np.linalg.norm(end - start))
    index, pinky = head_of(side + "HandIndex1"), head_of(side + "HandPinky1")
    palm = np.cross(index - pinky, head_of(side + "HandMiddle1") - wrist)
    palm /= np.linalg.norm(palm)
    if (head_of(side + "HandThumb2") - wrist) @ palm < 0:
        palm = -palm
    return types.SimpleNamespace(side=side, wrist=wrist, up_arm=up_arm, palm=palm, cuts=cuts, cuff=cuff)


def inside_by(hands, points, weights):
    """How far inside the glove each point is, in metres: below nothing is cut away. weights holds how much each
    bone moves each point. Points that are not of a hand or forearm are far outside."""
    depths = np.full(len(points), -1.0)
    for index, (point, row) in enumerate(zip(points, weights)):
        hand = hands[0] if point[0] > 0 else hands[1]
        arm = sum(w for bone, w in row.items() if bone.startswith(hand.side + "Hand")
                  or bone == hand.side + "ForeArm")
        if arm <= 0.3:
            continue
        depth = hand.cuff - (point - hand.wrist) @ hand.up_arm
        shares = {finger: sum(w for bone, w in row.items() if bone.startswith(f"{hand.side}Hand{finger}"))
                  for finger in FINGERS}
        finger = max(shares, key=shares.get)
        if shares[finger] > 0.35:
            spot, direction = hand.cuts[finger]
            depth = min(depth, -(point - spot) @ direction)
        depths[index] = depth
    return depths


def weights_of(obj, mesh):
    names = [group.name.removeprefix(BONE) for group in obj.vertex_groups]
    return [{names[g.group]: g.weight for g in vertex.groups if g.group < len(names)} for vertex in mesh.vertices]


def cut_to_shape(mesh, obj, hands):
    """Keeps the hands and wrists, split exactly along the line where each finger and wrist of the glove ends."""
    points = np.array([vertex.co for vertex in mesh.vertices])
    depths = inside_by(hands, points, weights_of(obj, mesh))
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    depth_of = {vertex: depth for vertex, depth in zip(bm.verts, depths)}
    added = []
    for edge in list(bm.edges):
        one, other = edge.verts
        first, second = depth_of[one], depth_of[other]
        if first * second < 0 and min(first, second) > -1.0:
            _, vertex = bmesh.utils.edge_split(edge, one, first / (first - second))
            depth_of[vertex] = 0.0
            added.append(vertex)
        elif first * second < 0:
            depth_of[one], depth_of[other] = max(first, 0.0) or first, max(second, 0.0) or second
    bmesh.ops.connect_verts(bm, verts=added)
    bmesh.ops.delete(bm, geom=[v for v, depth in depth_of.items() if depth < 0], context="VERTS")
    # A cut can leave the far end of a finger behind, joined to nothing.
    loose = set(bm.verts)
    islands = []
    while loose:
        island, edges = [], [loose.pop()]
        while edges:
            vert = edges.pop()
            island.append(vert)
            for other in (e.other_vert(vert) for e in vert.link_edges):
                if other in loose:
                    loose.remove(other)
                    edges.append(other)
        islands.append(island)
    islands.sort(key=len, reverse=True)
    bmesh.ops.delete(bm, geom=[v for island in islands[2:] for v in island], context="VERTS")
    # the cuts leave slivers, whose normals would throw points out as spikes
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0012)
    # finer than the skin, so that straps and plates have edges of their own
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def glove_shell(name, collection, finger_cuts, cuff):
    """Both hands' glove, still lying on the skin, with the body's shapes for each physique."""
    hands = tuple(hand_layout(side, finger_cuts, cuff) for side in ("Left", "Right"))
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    mesh = body.data.copy()
    mesh.name = name
    obj = body.copy()
    obj.data = mesh
    obj.name = name
    obj.modifiers.clear()
    obj.animation_data_clear()
    collection.objects.link(obj)
    for key in list(mesh.shape_keys.key_blocks)[::-1]:
        if key.name != "Basis" and not key.name.startswith("physique_"):
            obj.shape_key_remove(key)
    for key in mesh.shape_keys.key_blocks:
        key.value = 0
    cut_to_shape(mesh, obj, hands)
    return hands, obj, mesh


def normals_of(mesh, points):
    """The way each point faces in one shape, evened out so that lifting the surface raises no spikes."""
    copy = mesh.copy()
    holder = bpy.data.objects.new("normals", copy)
    holder.shape_key_clear()
    bpy.data.objects.remove(holder)
    copy.vertices.foreach_set("co", np.asarray(points, np.float32).ravel())
    copy.update()
    normals = np.array([vertex.normal for vertex in copy.vertices])
    bpy.data.meshes.remove(copy)
    edges = np.array([edge.vertices for edge in mesh.edges])
    for _ in range(3):
        total = normals.copy()
        np.add.at(total, edges[:, 0], normals[edges[:, 1]])
        np.add.at(total, edges[:, 1], normals[edges[:, 0]])
        normals = total / np.linalg.norm(total, axis=1)[:, None]
    return normals


def lift_off_skin(mesh, stands_off):
    """Lifts the shell off the skin by stands_off metres at each point, in every shape, and says where the skin
    was, for the hem."""
    skin = {}
    for key in mesh.shape_keys.key_blocks:
        points = np.empty(len(mesh.vertices) * 3, np.float32)
        key.data.foreach_get("co", points)
        points = points.reshape(-1, 3).astype(float)
        normals = normals_of(mesh, points)
        skin[key.name] = points - normals * TUCK
        shaped = points + normals * np.asarray(stands_off)[:, None]
        key.data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
        if key.name == "Basis":
            mesh.vertices.foreach_set("co", np.asarray(shaped, np.float32).ravel())
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        polygon.material_index = 0
    mesh.update()
    return skin


def turn_edges_down(mesh, skin):
    """Runs a narrow wall from every cut edge down to the skin. skin is what lift_off_skin gave."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    rim = [edge for edge in bm.edges if edge.is_boundary]
    for edge in rim:
        # a sharp turn, not a rounded one
        edge.smooth = False
    sources = [vertex.index for vertex in {v for edge in rim for v in edge.verts}]
    index_of = {bm.verts[i]: i for i in sources}
    made = bmesh.ops.extrude_edge_only(bm, edges=rim)["geom"]
    below = {}
    for face in (item for item in made if isinstance(item, bmesh.types.BMFace)):
        face.smooth = True
        for edge in face.edges:
            top, bottom = edge.verts
            if (top in index_of) != (bottom in index_of):
                if bottom in index_of:
                    top, bottom = bottom, top
                below[bottom] = index_of[top]
    bm.verts.index_update()
    pairs = [(vertex.index, source) for vertex, source in below.items()]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    for key in mesh.shape_keys.key_blocks:
        points = np.empty(len(mesh.vertices) * 3, np.float32)
        key.data.foreach_get("co", points)
        points = points.reshape(-1, 3)
        for vertex, source in pairs:
            points[vertex] = skin[key.name][source]
        key.data.foreach_set("co", points.ravel())
        if key.name == "Basis":
            mesh.vertices.foreach_set("co", points.ravel())
    mesh.update()


def places_on_hand(mesh, hands):
    """For each point: how much it faces the palm's way, how far it is below the glove's top edge, how far short
    of the end of its finger, and how far across the hand."""
    points = np.array([vertex.co for vertex in mesh.vertices])
    normals = normals_of(mesh, points)
    names = [group.name.removeprefix(BONE) for group in body.vertex_groups]
    places = np.ones((len(points), 4))
    for index, vertex in enumerate(mesh.vertices):
        hand = hands[0] if points[index, 0] > 0 else hands[1]
        side = np.cross(hand.up_arm, hand.palm)
        offset = points[index] - hand.wrist
        places[index, :2] = normals[index] @ hand.palm, hand.cuff - offset @ hand.up_arm
        places[index, 3] = offset @ side / np.linalg.norm(side)
        for finger, (spot, direction) in hand.cuts.items():
            share = sum(g.weight for g in vertex.groups
                        if g.group < len(names) and names[g.group].startswith(f"{hand.side}Hand{finger}"))
            if share > 0.5:
                places[index, 2] = -(points[index] - spot) @ direction
    return places


def painted(mesh, places, colour_at, is_open=False, size=1024):
    """Paints a design straight onto the body's own picture places, so that its edges are smooth lines.
    colour_at gives the colour and solidity of places as places_on_hand gives them, at the pixels named."""
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = np.array((30, 22, 22)) / 255
    uv = np.array([corner.uv[:] for corner in mesh.uv_layers[0].data]) * size
    mesh.calc_loop_triangles()
    for triangle in mesh.loop_triangles:
        corners = uv[list(triangle.loops)]
        # A little wider than the face, so that no seam shows where two pieces of the picture meet.
        low = np.clip(np.floor(corners.min(0)).astype(int) - 2, 0, size - 1)
        high = np.clip(np.ceil(corners.max(0)).astype(int) + 2, 0, size - 1)
        columns, rows = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
        edges = np.array((corners[1] - corners[0], corners[2] - corners[0])).T
        if abs(np.linalg.det(edges)) < 1e-9:
            continue
        offset = np.stack((columns + 0.5 - corners[0, 0], rows + 0.5 - corners[0, 1]), -1)
        shares = offset @ np.linalg.inv(edges).T
        shares = np.dstack((1 - shares.sum(-1), shares[..., 0], shares[..., 1]))
        lengths = np.linalg.norm(corners - np.roll(corners, 1, 0), axis=1).max()
        inside = shares.min(-1) > -2.0 / max(lengths, 1)
        here = (rows[inside], columns[inside])
        colour, solid = colour_at(shares[inside] @ places[list(triangle.vertices)], here)
        pixels[here[0], here[1], :3] = colour
        pixels[here[0], here[1], 3] = solid
    return pixels if is_open else pixels[..., :3]


def skin_inside(hands, bare=None):
    """The skin that cannot be seen under a glove. A face of skin goes with any one of its points, so a point is
    left out only when every face round it lies well inside. bare marks skin an opening shows."""
    points = np.array([point.co for point in body.data.shape_keys.key_blocks["Basis"].data])
    covered = inside_by(hands, points, weights_of(body, body.data)) > UNSEEN_BY
    if bare is not None:
        covered &= ~bare
    unseen = covered.copy()
    for polygon in body.data.polygons:
        corners = list(polygon.vertices)
        if not covered[corners].all():
            unseen[corners] = False
    return unseen

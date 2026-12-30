# Builds two pairs of fighting gloves after the pictures in reference/gear: black ones with a brass plate on the
# wrist strap, and maroon leather ones open over the back of the hand. Run in "Gambit fighters.blend".
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
for module in ("part_building", "glove_shell"):
    sys.modules.pop(module, None)
from fighter_parts import coordinates  # noqa: E402
from glove_shell import cut_to_shape, hand_layout, skin_inside  # noqa: E402
from part_building import basis, body, grain, hides, looks, material_from, plain, rig, wear  # noqa: E402

FINGERS = {"Thumb": (2, 0.5), "Index": (1, 0.72), "Middle": (1, 0.72), "Ring": (1, 0.72), "Pinky": (1, 0.72)}
# How far up the arm from the wrist these reach, and how wide the strap round the top is, in metres.
CUFF = 0.062
STRAP = 0.042
SIZE = 1024
PHYSIQUES = [key.name for key in body.data.shape_keys.key_blocks
             if key.name == "Basis" or key.name.startswith("physique_")]


def normals_of(mesh, points):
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


def places_on_hand(mesh, points, hands):
    """For each point: how much it faces the palm's way, how far it is below the glove's top edge, how far short
    of the end of its finger, and how far across the hand."""
    normals = normals_of(mesh, points)
    names = [name.removeprefix("mixamorig:") for name in (group.name for group in body.vertex_groups)]
    places = np.ones((len(points), 4))
    for index, vertex in enumerate(mesh.vertices):
        hand = hands[0] if points[index, 0] > 0 else hands[1]
        side = np.cross(hand.up_arm, hand.palm)
        offset = points[index] - hand.wrist
        places[index, :2] = normals[index] @ hand.palm, CUFF - offset @ hand.up_arm
        places[index, 3] = offset @ side / np.linalg.norm(side)
        for finger, (spot, direction) in hand.cuts.items():
            share = sum(g.weight for g in vertex.groups
                        if g.group < len(names) and names[g.group].startswith(f"{hand.side}Hand{finger}"))
            if share > 0.5:
                places[index, 2] = -(points[index] - spot) @ direction
    return places


def parts_of(places):
    """Where each part of a glove is, for places given as places_on_hand gives them."""
    palm, down, short, across = places.T
    back = palm < -0.3
    strap = down < STRAP
    return {
        "palm": palm > 0.3, "back": back, "strap": strap, "across": across, "down": down, "short": short,
        # the padded ridge over the knuckles and the first bones of the fingers
        "pad": back & (down > 0.108) & (short > 0.008),
        # the brass plate on the back of the strap
        "plate": back & (down > 0.006) & (down < STRAP - 0.006) & (np.abs(across) < 0.026),
        "opening": back & (((down - 0.085) / 0.022) ** 2 + (across / 0.021) ** 2 < 1),
    }


def black_picture(part, leather, wear_marks):
    colour = np.array((27, 26, 28)) / 255 * leather[..., None]
    colour = colour * (1 - wear_marks[..., None] * 0.5) + np.array((78, 68, 58)) / 255 * wear_marks[..., None] * 0.5
    palm, down, short, across = part["palm"], part["down"], part["short"], part["across"]
    colour[palm] *= 0.8
    # seams between the knuckle pads and across them, stitched pale
    pad = part["pad"]
    colour[pad & (np.abs(np.abs(across) - 0.019) < 0.0016)] *= 0.35
    colour[pad & (np.abs(across) < 0.0016)] *= 0.35
    colour[pad & (np.abs(down - 0.128) < 0.0014)] *= 0.4
    colour[part["back"] & (np.abs(down - 0.108) < 0.0012)] = np.array((74, 68, 62)) / 255
    strap = part["strap"]
    colour[strap] *= 0.82
    colour[strap & ((np.abs(down - 0.005) < 0.0012) | (np.abs(down - STRAP + 0.005) < 0.0012))] = np.array((82, 74, 66)) / 255
    colour[np.abs(down - STRAP) < 0.0018] *= 0.35
    plate = part["plate"]
    colour[plate] = (np.array((176, 132, 44)) / 255 * (0.55 + 0.55 * leather[plate])[..., None]
                     * (1 - wear_marks[plate][..., None] * 0.45))
    edge = plate & ((np.abs(across) > 0.0225) | (down < 0.0095) | (down > STRAP - 0.0095))
    colour[edge] *= 0.5
    colour[short < 0.007] *= 0.55
    return colour


def maroon_picture(part, leather, wear_marks):
    colour = np.array((84, 24, 28)) / 255 * leather[..., None]
    colour = colour * (1 - wear_marks[..., None] * 0.55) + np.array((138, 82, 68)) / 255 * wear_marks[..., None] * 0.55
    palm, down, short, across = part["palm"], part["down"], part["short"], part["across"]
    colour[palm] *= 0.75
    stitch = np.array((150, 98, 82)) / 255
    pad = part["pad"]
    for seam in (-0.02, 0.0, 0.02):
        colour[pad & (np.abs(across - seam) < 0.0014)] *= 0.4
    colour[pad & (np.abs(down - 0.112) < 0.001)] = stitch
    rim = ((down - 0.085) / 0.027) ** 2 + (across / 0.026) ** 2
    colour[part["back"] & (rim < 1)] *= 0.62
    colour[part["back"] & (np.abs(rim - 1) < 0.07)] = stitch
    strap = part["strap"]
    colour[strap] *= 0.85
    colour[strap & ((np.abs(down - 0.006) < 0.0011) | (np.abs(down - STRAP + 0.006) < 0.0011))] = stitch
    # the closing tab of the strap
    colour[strap & (np.abs(across - 0.012) < 0.0016) & ~part["palm"]] *= 0.35
    colour[np.abs(down - STRAP) < 0.0018] *= 0.35
    colour[short < 0.007] *= 0.55
    return colour


def painted(mesh, places, picture, is_open):
    """Paints the design straight onto the body's own picture places, so that its edges are smooth lines."""
    leather_grain = (1 + (grain(SIZE, 220, 301) - 0.5) * 0.45 + (grain(SIZE, 30, 302) - 0.5) * 0.35)
    wear_marks = np.clip((grain(SIZE, 24, 303) * 0.6 + grain(SIZE, 110, 304) * 0.4 - 0.56) * 3, 0, 1)
    pixels = np.ones((SIZE, SIZE, 4), np.float32)
    pixels[..., :3] = np.array((30, 22, 22)) / 255
    uv = np.array([corner.uv[:] for corner in mesh.uv_layers[0].data]) * SIZE
    mesh.calc_loop_triangles()
    for triangle in mesh.loop_triangles:
        corners = uv[list(triangle.loops)]
        # A little wider than the face, so that no seam shows where two pieces of the picture meet.
        low = np.clip(np.floor(corners.min(0)).astype(int) - 2, 0, SIZE - 1)
        high = np.clip(np.ceil(corners.max(0)).astype(int) + 2, 0, SIZE - 1)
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
        part = parts_of(shares[inside] @ places[list(triangle.vertices)])
        pixels[here[0], here[1], :3] = picture(part, leather_grain[here], wear_marks[here])
        if is_open:
            pixels[here[0], here[1], 3] = np.where(part["opening"], 0.0, 1.0)
    return pixels if is_open else pixels[..., :3]


def gloves(name, picture, roughness, is_open):
    hands = tuple(hand_layout(side, FINGERS, CUFF) for side in ("Left", "Right"))
    old = looks.objects.get("Hands." + name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    mesh = body.data.copy()
    mesh.name = "Hands." + name
    obj = body.copy()
    obj.data = mesh
    obj.name = "Hands." + name
    obj.modifiers.clear()
    obj.animation_data_clear()
    looks.objects.link(obj)
    for key in list(mesh.shape_keys.key_blocks)[::-1]:
        if key.name not in PHYSIQUES:
            obj.shape_key_remove(key)
    for key in mesh.shape_keys.key_blocks:
        key.value = 0
    cut_to_shape(mesh, obj, hands, basis)
    # finer than the skin, so that the strap and the plate have edges of their own
    bm = bmesh.new()
    bm.from_mesh(mesh)
    # the cuts leave slivers, whose normals would throw points out as spikes
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0015)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    bm.to_mesh(mesh)
    bm.free()

    for key in mesh.shape_keys.key_blocks:
        points = coordinates(key)
        normals = normals_of(mesh, points)
        if key.name == "Basis":
            places = places_on_hand(mesh, points, hands)
            part = parts_of(places)
            stands_off = 0.0024 + 0.0012 * part["palm"]
            stands_off = stands_off + 0.0058 * part["pad"] + 0.0038 * part["strap"] + 0.0022 * part["plate"]
        shaped = points + normals * stands_off[:, None]
        key.data.foreach_set("co", np.asarray(shaped, np.float32).ravel())
        if key.name == "Basis":
            mesh.vertices.foreach_set("co", np.asarray(shaped, np.float32).ravel())
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        polygon.material_index = 0
    mesh.materials.clear()
    mesh.materials.append(material_from(name, painted(mesh, places, picture, is_open), roughness))
    wear(obj, rig)

    hidden = skin_inside(hands, basis, margin=0.045)
    if is_open:
        # the skin stays wherever it can be seen through the opening
        for index in np.flatnonzero(hidden):
            hand = hands[0] if basis[index, 0] > 0 else hands[1]
            offset = basis[index] - hand.wrist
            side = np.cross(hand.up_arm, hand.palm)
            across = offset @ side / np.linalg.norm(side)
            if (offset @ hand.palm < 0.012 and ((CUFF - offset @ hand.up_arm - 0.085) / 0.058) ** 2
                    + (across / 0.052) ** 2 < 1):
                hidden[index] = False
    hides(body, name, hidden)
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


result = {
    "Gold strap gloves": gloves("Gold strap gloves", black_picture, 0.55, False),
    "Maroon gloves": gloves("Maroon gloves", maroon_picture, 0.42, True),
}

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

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import hides  # noqa: E402

sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    BONE, Shape, basis, body, cloth_weights, gathered_band, grain, head_of, joined_to, leg_middle, loft,
    looks, make, material_from, nearest_points,
    physiques, plain, points, random, remeshed, rig, skin_weights, surface, waist_room, weight_of,
)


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
for build in (leopard_crop, bandage, rings, piercings):
    build()
result = {obj.name: len(obj.data.polygons) for obj in looks.objects}

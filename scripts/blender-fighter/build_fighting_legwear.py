# Builds the legwear after the pictures in reference/legwear: pleated shorts, patched cutoffs,
# striped joggers, jeans with a chain and biker jeans with a jacket tied round them. Run in
# "Gambit fighters.blend".
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("part_building", None)
sys.modules.pop("jeans_rips", None)
from jeans_rips import torn_open  # noqa: E402
from part_building import (  # noqa: E402
    Shape, body, cloth_of, cloth_uv, gathered_band, grain, hide_under, joined_to, leg_middle, material_from,
    nearest_points, on_cloth, physiques, plain, points, round_leg, skin_weights, surface, threads, trouser_surface,
    trousers, waist_height, weight_of,
)

random = np.random.default_rng(83)
SIZE = 1024
V, U = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE
# Heights in metres and degrees round a leg: 0 in front, 90 the outer side.
HEIGHT = V / 0.9 * 1.2
DEGREES = (U - 0.5) * 360
# The bottom of the picture is above no hem of any shorts, so their waistbands are painted there.
BAND = V < 0.2

SEAT = (
    (0.73, 0.050, 0.060, 0.000), (0.79, 0.138, 0.088, -0.002), (0.85, 0.174, 0.106, -0.006),
    (0.91, 0.179, 0.116, -0.008), (0.98, 0.164, 0.114, -0.010), (1.07, 0.150, 0.101, -0.012),
)
SHORTS_LEG = ((0.40, 0.078, 0.086), (0.55, 0.092, 0.102), (0.68, 0.096, 0.112), (0.78, 0.100, 0.116),
              (0.86, 0.096, 0.114), (0.92, 0.082, 0.102))
JOGGER_LEG = ((0.11, 0.046, 0.052), (0.16, 0.054, 0.061), (0.21, 0.075, 0.086), (0.32, 0.080, 0.092),
              (0.50, 0.080, 0.094), (0.66, 0.092, 0.108), (0.78, 0.102, 0.118), (0.86, 0.098, 0.116),
              (0.92, 0.082, 0.102))
SLIM_LEG = ((0.10, 0.052, 0.058), (0.16, 0.058, 0.065), (0.24, 0.056, 0.066), (0.40, 0.059, 0.070),
            (0.52, 0.062, 0.074), (0.66, 0.076, 0.090), (0.78, 0.090, 0.106), (0.86, 0.093, 0.110),
            (0.92, 0.080, 0.100))


def rgb(*colour):
    return np.array(colour) / 255


def washed(colour, fade, faded_colour, seed):
    """Cloth of one colour with its weave, worn pale in patches."""
    pixels = plain(colour, 0.32, seed, SIZE)
    worn = np.clip((grain(SIZE, 11, seed + 2) * 0.55 + grain(SIZE, 55, seed + 3) * 0.45 - 0.52) * 3, 0, 1)
    worn = worn[..., None] * fade
    return pixels * (1 - worn) + rgb(*faded_colour) * worn


def stitched(pixels, distance, thread, where=True):
    """A seam along where distance is nothing, with a row of stitches beside it."""
    pixels[where & (np.abs(distance) < 0.002)] *= 0.5
    pixels[where & (np.abs(np.abs(distance) - 0.0046) < 0.0011) & ((HEIGHT / 0.011) % 1 < 0.7)] = rgb(*thread)


def round_metres(degrees):
    return (DEGREES - degrees) / 360 * 0.52


def paint_waistband(pixels, colour, ridges):
    shade = 0.75 + 0.45 * np.abs(np.sin((U if ridges == "up" else V * 4) * math.pi * 70))
    pixels[BAND] = (rgb(*colour) * shade[..., None])[BAND]


# ---------- the pictures


def pleated_picture():
    pixels = washed((88, 36, 44), 0.5, (128, 78, 74), 501)
    above_hem = np.clip((0.76 - HEIGHT) / 0.28, 0, 1)
    panel = (np.abs(DEGREES - 78) < 42 * above_hem) & (V >= 0.2)
    pleat = np.abs(np.sin((DEGREES - 78) / (0.3 + above_hem) * 0.2))
    pixels[panel] = (rgb(34, 31, 33) * (0.55 + pleat * 0.9)[..., None])[panel]
    edge = (np.abs(np.abs(DEGREES - 78) - 42 * above_hem) < 2.2) & (above_hem > 0) & (V >= 0.2)
    pixels[edge] = rgb(150, 104, 92)
    for seam in (18, -90):
        stitched(pixels, round_metres(seam), (150, 104, 92), V >= 0.2)
    paint_waistband(pixels, (58, 28, 36), "up")
    return pixels


def cutoff_picture():
    pixels = washed((32, 31, 34), 0.75, (96, 88, 82), 511)
    pixels *= (1 + 0.1 * np.sign(np.sin((U * 2 + V) * 2 * math.pi * 130)))[..., None]
    for seam in (90, -90):
        stitched(pixels, round_metres(seam), (108, 88, 62))
    mouth = HEIGHT - (0.985 - 0.085 * np.clip((np.abs(DEGREES) - 22) / 48, 0, 1) ** 1.6)
    stitched(pixels, mouth, (108, 88, 62), (np.abs(DEGREES) > 22) & (np.abs(DEGREES) < 75))
    pixels[(np.abs(DEGREES - 4) < 1.4) & (HEIGHT > 0.84) & (HEIGHT < 1.0)] = rgb(108, 88, 62)
    loops = (HEIGHT > 0.985) & (np.abs((DEGREES % 72) - 36) < 4)
    pixels[loops] *= 0.55
    return pixels


def jogger_picture():
    pixels = washed((38, 37, 40), 0.55, (74, 70, 68), 531)
    for stripe in (80, 101):
        band = np.abs(round_metres(stripe)) < 0.009
        pixels[band] = (rgb(168, 152, 130) * (0.75 + grain(SIZE, 70, 533) * 0.4)[..., None])[band]
    for seam in (-90, 0):
        stitched(pixels, round_metres(seam), (84, 78, 72))
    for height, degrees, size in ((0.62, 30, 0.014), (0.55, 26, 0.011)):
        hole = np.hypot(round_metres(degrees), HEIGHT - height) + (grain(SIZE, 90, 534) - 0.5) * 0.008
        pixels[hole < size * 1.6] = rgb(104, 72, 58)
        pixels[hole < size] = rgb(20, 14, 12)
    return pixels


# ---------- making them


def on_body(obj, part, material):
    """Joins pieces that move with the skin next to them rather than with the cloth."""
    first = len(obj.data.vertices)
    joined_to(obj, part, material, is_mapped=True)
    trunk = np.flatnonzero(weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg",
                                     "RightLeg") > 0.6)
    nearest = nearest_points(np.array(part.vertices), trunk)
    keys = obj.data.shape_keys.key_blocks
    for index, (point, near) in enumerate(zip(part.vertices, nearest)):
        for group in obj.vertex_groups:
            group.remove([first + index])
        for bone, weight in skin_weights[near].items():
            group = obj.vertex_groups.get("mixamorig:" + bone) or obj.vertex_groups.new(name="mixamorig:" + bone)
            group.add([first + index], weight, "REPLACE")
        for name, moved in physiques.items():
            keys[name].data[first + index].co = Vector(point + moved[near])


def legwear(name, leg, hem, picture, roughness, faces=12000, gathers=((0.55, 0.08, 0.004),), torn=None, seat=SEAT):
    """One pair, cut away wherever torn says so. Returns it with the cloth's shape and its cut edges."""
    mesh = trouser_surface(leg, seat, hem, gathers, faces)
    whole = cloth_of(mesh)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    if torn:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if torn(v.co) > 0], context="VERTS")
    edges = np.array([v.co for v in bm.verts if v.is_boundary and v.co.z < 0.9])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    shape = Shape()
    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]
    old = bpy.data.objects.get("Legs." + name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    return trousers(name, shape, picture, roughness), whole, edges


def band_round_waist(cloth, low, high, hug, puckering):
    def edge(way):
        hit, _, _, _ = cloth.ray_cast(Vector((way[0] * 0.5, way[1] * 0.5 - 0.012, 0.98)), Vector(-way))
        return hit.y if hit else 0.0

    band = Shape()
    gathered_band(band, cloth, low, high, hug, 40, puckering, lambda z: (0.0, -0.012), 0.5,
                  tilt=lambda way: waist_height(edge(way)))
    return band


def own_waistband(obj, cloth, high=0.004, puckering=0.0022):
    """A waistband of the same cloth, so that it takes the same colour."""
    joined_to(obj, band_round_waist(cloth, -0.045, high, 0.003, puckering), obj.data.materials[0],
              is_mapped=True)


def patch(cloth, side, degrees, height, half_wide, half_tall, lift):
    """A square of cloth laid on the front of one leg."""
    shape = Shape()
    sign = 1 if side == "Left" else -1
    middle = leg_middle(side, height)
    towards = math.radians(degrees)
    way = np.array((sign * math.sin(towards), -math.cos(towards), 0.0))
    across = np.array((way[1], -way[0], 0.0))
    rows = []
    for i in range(12):
        z = height - half_tall + half_tall * 2 * i / 11
        rows.append([on_cloth(cloth, np.array((middle[0], middle[1], z)) + way * 0.5 + across * half_wide * j / 4,
                              -way, lift) for j in range(-4, 5)])
    shape.grid(rows, closed=False, uv=lambda i, j: (j / 8, i / 11))
    return shape


def frayed(obj, cloth, edges, colour, name):
    loose = Shape()
    threads(loose, cloth, edges, random)
    joined_to(obj, loose, material_from(name + " thread", plain(colour, 0.4, 176, 64), 0.95))


def ragged(hem):
    def torn(point):
        x, y, z = point
        jag = noise.noise(Vector((x * 70, y * 70, 3.0))) * 0.022 + noise.noise(Vector((x * 22, y * 22, 9.0))) * 0.014
        return hem + jag - z

    return torn


def pleated_shorts():
    torn = ragged(0.485)
    obj, cloth, edges = legwear("Pleated shorts", SHORTS_LEG, 0.45, pleated_picture(), 0.85, torn=torn)
    own_waistband(obj, cloth, 0.012, 0.003)
    frayed(obj, cloth, edges, (150, 104, 92), "Pleated shorts")
    hide_under("Pleated shorts", 0.485)


def patched_cutoffs():
    torn = ragged(0.53)
    obj, cloth, edges = legwear("Patched cutoffs", SHORTS_LEG, 0.495, cutoff_picture(), 0.92, torn=torn)
    frayed(obj, cloth, edges, (84, 76, 72), "Patched cutoffs")
    red = washed((112, 34, 34), 0.5, (140, 92, 78), 512)
    v, u = V, U
    stitches = (np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) < 0.06) & (((u + v) * 26) % 1 < 0.4)
    red[stitches] = rgb(168, 140, 112)
    joined_to(obj, patch(cloth, "Right", 18, 0.63, 0.046, 0.072, 0.0035),
              material_from("Cutoff patch", red, 0.9), is_mapped=True)
    # the sleeve over the right knee, with its hole
    sleeve = Shape()
    rows = []
    for z in np.linspace(0.40, 0.535, 14):
        middle = np.array((*leg_middle("Right", z), z))
        row = []
        for turn in np.arange(32) / 32 * 2 * math.pi:
            way = np.array((math.sin(turn), -math.cos(turn), 0.0))
            hit, _, _, _ = surface.ray_cast(Vector(middle), Vector(way))
            reach = np.linalg.norm(np.array(hit) - middle) if hit else 0.05
            row.append(middle + way * (min(reach, 0.08) + 0.0075))
        rows.append(row)
    sleeve.grid(rows, uv=lambda i, j: (j / 32, i / 13))
    sleeve.faces = [face for face in sleeve.faces
                    if not (6 <= (face[0] // 32) <= 8 and (face[0] % 32 <= 1 or face[0] % 32 >= 30))]
    ribbed = plain((24, 23, 25), 0.4, 513, 256) * (0.8 + 0.35 * np.abs(np.sin(U[::4, ::4] * math.pi * 60)))[..., None]
    ribbed[(V[::4, ::4] < 0.09) | (V[::4, ::4] > 0.91)] *= 0.6
    on_body(obj, sleeve, material_from("Knee sleeve", ribbed, 0.85))
    hide_under("Patched cutoffs", 0.53)


def striped_joggers():
    cuff = 0.11
    obj, cloth, _ = legwear("Striped joggers", JOGGER_LEG, cuff, jogger_picture(), 0.92, 15000,
                            ((0.20, 0.06, 0.010), (0.34, 0.08, 0.005), (0.55, 0.08, 0.004)))
    cuffs = Shape()
    for side in ("Left", "Right"):
        gathered_band(cuffs, cloth, cuff - 0.004, cuff + 0.048, 0.001, 30, 0.0016,
                      lambda z: tuple(leg_middle(side, z)), 0.09)
    ribbed = plain((32, 31, 34), 0.35, 535, 128)
    joined_to(obj, cuffs, material_from("Jogger rib", ribbed, 0.9))
    joined_to(obj, band_round_waist(cloth, -0.045, 0.006, 0.002, 0.0026), material_from("Jogger band", ribbed, 0.9))
    cord = Shape()
    front = on_cloth(cloth, (0.0, -0.6, waist_height(-0.12) - 0.02), (0, 1, 0), 0.009)
    for sign, length in ((-1, 0.14), (1, 0.12)):
        hang = [on_cloth(cloth, (sign * (0.008 + 0.012 * s), -0.6, front[2] - length * s), (0, 1, 0), 0.009)
                for s in np.linspace(0, 1, 10)]
        cord.tube(hang, 0.0033)
        cord.tube([hang[-1], hang[-1] + (0, 0, -0.022)], 0.0048)
    joined_to(obj, cord, material_from("Jogger lace", plain((160, 146, 126), 0.3, 536, 64), 0.85), {"Hips": 1.0})
    hide_under("Striped joggers", cuff)


def metal(name):
    return material_from(name, plain((142, 136, 128), 0.45, 545, 64), 0.35, metallic=0.9)


# The black jeans are cut close to the body between the legs, so that no slack bridge hangs there when the
# legs spread. dress_black_jeans.py gives them their cloth and rips.
JEANS_SEAT = (
    (0.765, 0.016, 0.046, 0.000), (0.80, 0.082, 0.082, -0.002), (0.85, 0.166, 0.104, -0.006),
    (0.91, 0.179, 0.116, -0.008), (0.98, 0.164, 0.114, -0.010), (1.07, 0.150, 0.101, -0.012),
)
JEANS_LEG = ((0.10, 0.057, 0.064), (0.16, 0.063, 0.070), (0.24, 0.061, 0.071), (0.40, 0.064, 0.075),
             (0.52, 0.067, 0.080), (0.66, 0.079, 0.093), (0.78, 0.090, 0.106), (0.86, 0.093, 0.110),
             (0.92, 0.080, 0.100))
JEANS_GATHERS = ((0.15, 0.05, 0.013), (0.23, 0.05, 0.008), (0.50, 0.08, 0.008), (0.64, 0.05, 0.004),
                 (0.82, 0.04, 0.004))


def jeans_cloth():
    """Plain dark cloth, until the jeans are dressed."""
    return plain((34, 31, 30), 0.3, 541, 256)



def chain_jeans():
    hem = 0.10
    obj, cloth, _ = legwear("Chain jeans", JEANS_LEG, hem, jeans_cloth(), 0.92, 24000, JEANS_GATHERS, seat=JEANS_SEAT)
    joined_to(obj, band_round_waist(cloth, -0.048, -0.008, 0.006, 0.0002),
              material_from("Jeans belt", plain((24, 20, 19), 0.5, 543, 128), 0.5))
    hardware = Shape()
    buckle = on_cloth(cloth, (0.0, -0.6, waist_height(-0.12) - 0.028), (0, 1, 0), 0.014)
    hardware.tube([buckle + np.array((a * 0.026, 0.0, b * 0.02)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
                  0.0042, 6, closed=True)
    # a chain of links swinging from the front of the belt to the left hip
    path = []
    for share in np.linspace(0, 1, 46):
        x = 0.028 + 0.125 * share
        z = waist_height(-0.1) - 0.05 - 0.02 * share - 0.13 * math.sin(math.pi * share)
        path.append(on_cloth(cloth, (x, -0.6, z), (0, 1, 0), 0.009))
    for number, (low, high) in enumerate(zip(path, path[1:])):
        along = high - low
        along /= np.linalg.norm(along)
        side = np.cross(along, (0.0, 1.0, 0.0) if number % 2 else (1.0, 0.0, 0.0))
        side /= np.linalg.norm(side)
        centre = (low + high) / 2
        hardware.tube([centre + along * math.cos(t) * 0.0065 + side * math.sin(t) * 0.0045
                       for t in np.arange(8) / 8 * 2 * math.pi], 0.0014, 5, closed=True)
    on_body(obj, hardware, metal("Chain metal"))
    hide_under("Chain jeans", hem, torn_open)


def biker_jeans():
    hem = 0.10
    obj, cloth, _ = legwear("Biker jeans", JEANS_LEG, hem, jeans_cloth(), 0.92, 24000, JEANS_GATHERS, seat=JEANS_SEAT)
    leather = washed((86, 28, 30), 0.55, (130, 74, 62), 552)
    striped = leather.copy()
    for start in (0.14, 0.24):
        striped[(V > start) & (V < start + 0.055)] = rgb(176, 170, 156)
    jacket = material_from("Tied jacket", leather, 0.55)
    sleeves = material_from("Tied jacket sleeves", striped, 0.55)

    def at_waist(turn, drop, lift):
        way = np.array((math.sin(turn), -math.cos(turn), 0.0))
        start = np.array((0.0, -0.012, waist_height(-0.012 + way[1] * 0.11) - drop))
        return on_cloth(cloth, start + way * 0.5, -way, lift)

    # the jacket hanging behind from hip to hip, flaring out from the seat
    back = Shape()
    rows = []
    for i in range(12):
        share = i / 11
        row = []
        for j in range(33):
            turn = math.radians(62 + 236 * j / 32)
            way = np.array((math.sin(turn), -math.cos(turn), 0.0))
            top = at_waist(turn, 0.035, 0.012)
            hang = top + way * (0.038 * share + 0.008 * math.sin(j * 1.3) * share)
            hang[2] = top[2] - share * (0.20 + 0.07 * math.sin(math.pi * j / 32))
            row.append(hang)
        rows.append(row)
    back.grid(rows, closed=False, uv=lambda i, j: (j / 32, i / 11))
    on_body(obj, back, jacket)
    # rolled round the waist, knotted in front, both sleeves hanging from the knot
    roll = Shape()
    ring = [at_waist(turn, 0.035 + 0.02 * max(math.cos(turn), 0), 0.017) for turn in np.arange(48) / 48 * 2 * math.pi]
    roll.tube(ring, 0.019, 10, closed=True, uv=lambda i, j: (i / 24, j / 10))
    knot = at_waist(0.0, 0.065, 0.034)
    for tilt in (-1, 1):
        roll.tube([knot + np.array((math.cos(t) * 0.028, math.sin(t * 2) * 0.008, math.sin(t) * 0.019 * tilt))
                   for t in np.arange(14) / 14 * 2 * math.pi], 0.014, 8, closed=True,
                  uv=lambda i, j: (i / 14, j / 8))
    on_body(obj, roll, jacket)
    ends = Shape()
    for sign, length in ((-1, 0.20), (1, 0.27)):
        rows = []
        for i in range(10):
            share = i / 9
            centre = on_cloth(cloth, (sign * (0.012 + 0.075 * share), -0.6, knot[2] - length * share), (0, 1, 0),
                              0.022 + 0.008 * math.sin(math.pi * share))
            half = 0.022 + 0.018 * share
            rows.append([centre + np.array((a * half, -0.006 * (1 - a * a), 0.0)) for a in (-1, -0.5, 0, 0.5, 1)])
        ends.grid(rows, closed=False, uv=lambda i, j: (j / 4, 1 - i / 9))
    on_body(obj, ends, sleeves)
    hide_under("Biker jeans", hem, torn_open)


# ---------- jeans, gi, fight shorts and the two baggy pairs

GI_LEG = ((0.11, 0.074, 0.082), (0.24, 0.080, 0.090), (0.40, 0.085, 0.095), (0.52, 0.090, 0.100),
          (0.66, 0.100, 0.114), (0.78, 0.106, 0.122), (0.86, 0.100, 0.118), (0.92, 0.084, 0.104))
BAGGY_LEG = ((0.11, 0.050, 0.056), (0.16, 0.072, 0.082), (0.24, 0.092, 0.104), (0.36, 0.096, 0.108),
             (0.52, 0.090, 0.104), (0.66, 0.100, 0.116), (0.78, 0.108, 0.124), (0.86, 0.100, 0.118),
             (0.92, 0.084, 0.104))


def jeans_picture():
    pixels = washed((44, 66, 102), 0.45, (112, 138, 170), 561)
    pixels *= (1 + 0.11 * np.sign(np.sin((U * 2 + V) * 2 * math.pi * 130)))[..., None]
    faded = np.exp(-((HEIGHT - 0.68) / 0.16) ** 2 - (DEGREES / 45) ** 2)
    pixels += faded[..., None] * 0.09
    thread = (178, 128, 62)
    for seam in (90, -90):
        stitched(pixels, round_metres(seam), thread)
    mouth = HEIGHT - (0.985 - 0.085 * np.clip((np.abs(DEGREES) - 22) / 48, 0, 1) ** 1.6)
    stitched(pixels, mouth, thread, (np.abs(DEGREES) > 22) & (np.abs(DEGREES) < 75))
    stitched(pixels, round_metres(6), thread, (HEIGHT > 0.84) & (HEIGHT < 1.0))
    stitched(pixels, HEIGHT - 0.155, thread, V >= 0.1)
    stitched(pixels, HEIGHT - 0.90, thread, np.abs(np.abs(DEGREES) - 148) < 30)
    pixels[(HEIGHT < 0.15) & (V >= 0.1)] *= 1.25
    return pixels


def gi_picture():
    pixels = washed((206, 200, 186), 0.5, (168, 156, 136), 571)
    pixels *= (1 + 0.07 * np.sign(np.sin(U * 2 * math.pi * 150) * np.sin(V * 2 * math.pi * 150)))[..., None]
    thread = (138, 128, 110)
    for seam in (90, -90):
        stitched(pixels, round_metres(seam), thread)
    # the doubled cloth over each knee, quilted
    knee = (np.abs(DEGREES) < 62) & (HEIGHT > 0.40) & (HEIGHT < 0.62)
    pixels[knee] *= 0.93
    for level in np.arange(0.40, 0.63, 0.037):
        stitched(pixels, HEIGHT - level, thread, np.abs(DEGREES) < 62)
    for level in (0.135, 0.152, 0.169):
        stitched(pixels, HEIGHT - level, thread)
    return pixels


def fight_picture():
    pixels = plain((30, 30, 34), 0.18, 581, SIZE) * (0.85 + grain(SIZE, 18, 582) * 0.3)[..., None]
    side = np.abs(round_metres(90))
    # a wedge up each side from the hem; higher up, the hips bend any line
    wide = 0.05 * np.clip((0.73 - HEIGHT) / 0.15, 0, 1)
    pixels[(side < wide) & (V >= 0.2)] = rgb(116, 26, 32)
    pixels[(np.abs(side - wide) < 0.004) & (HEIGHT < 0.73) & (V >= 0.2)] = rgb(196, 190, 178)
    pixels[(np.abs(HEIGHT - 0.585) < 0.009) & (V >= 0.2)] = rgb(196, 190, 178)
    for seam in (0, -90):
        stitched(pixels, round_metres(seam), (90, 88, 92), V >= 0.2)
    paint_waistband(pixels, (116, 26, 32), "along")
    return pixels


def stitches_across(pixels, distance, colour, where):
    """Big crossed stitches along a line."""
    cross = ((HEIGHT / 0.024) % 1 < 0.3) & (np.abs(distance) < 0.010)
    pixels[where & (cross | (np.abs(distance) < 0.0016))] = rgb(*colour)


def stitched_picture():
    pixels = washed((28, 27, 30), 0.55, (66, 62, 62), 591)
    acid = (168, 172, 52)
    for degrees, low, high in ((34, 0.30, 0.80), (-64, 0.16, 0.50), (90, 0.55, 0.98)):
        stitches_across(pixels, round_metres(degrees), acid, (HEIGHT > low) & (HEIGHT < high))
    patch = (np.abs(DEGREES - 34) < 30) & (np.abs(HEIGHT - 0.38) < 0.055)
    pixels[patch] = (rgb(72, 66, 50) * (0.8 + grain(SIZE, 80, 592) * 0.4)[..., None])[patch]
    edge = patch & ~((np.abs(DEGREES - 34) < 27) & (np.abs(HEIGHT - 0.38) < 0.047))
    pixels[edge & (((U * 90 + HEIGHT * 90) % 1) < 0.45)] = rgb(*acid)
    return pixels


def ripstop_picture():
    pixels = washed((30, 31, 34), 0.35, (62, 64, 68), 595)
    # the sheen of nylon along its creases, and the stronger threads woven in as a grid
    pixels *= (0.8 + grain(SIZE, 22, 596) * 0.45)[..., None]
    grid = ((U * 110) % 1 < 0.09) | ((V * 130) % 1 < 0.09)
    pixels[grid] *= 1.45
    for seam in (90, -90, 0):
        stitched(pixels, round_metres(seam), (78, 80, 86))
    return pixels


def ankle_cuffs(obj, cloth, hem, colour, name):
    cuffs = Shape()
    for side in ("Left", "Right"):
        gathered_band(cuffs, cloth, hem - 0.004, hem + 0.05, 0.001, 30, 0.0018,
                      lambda z: tuple(leg_middle(side, z)), 0.11)
    joined_to(obj, cuffs, material_from(name + " cuff", plain(colour, 0.35, 597, 128), 0.9))


def drawstring(obj, cloth, colour, name):
    cord = Shape()
    front = on_cloth(cloth, (0.0, -0.6, waist_height(-0.12) - 0.02), (0, 1, 0), 0.009)
    for sign, length in ((-1, 0.12), (1, 0.10)):
        hang = [on_cloth(cloth, (sign * (0.007 + 0.014 * s), -0.6, front[2] - length * s), (0, 1, 0), 0.009)
                for s in np.linspace(0, 1, 10)]
        cord.tube(hang, 0.0036)
    joined_to(obj, cord, material_from(name + " cord", plain(colour, 0.25, 598, 64), 0.8), {"Hips": 1.0})


def cargo_pockets(obj, cloth, height):
    """A bellows pocket and its flap on the outer side of each thigh."""
    pockets = Shape()
    for side, sign in (("Left", 1), ("Right", -1)):
        for low, high, half_wide, lift, bulge in ((height - 0.075, height + 0.06, 0.056, 0.005, 0.013),
                                                  (height + 0.048, height + 0.092, 0.062, 0.017, 0.004)):
            rows = []
            for i in range(9):
                z = low + (high - low) * i / 8
                row = []
                for j in range(11):
                    across = j / 5 - 1
                    rim = max(abs(across), abs(i / 4 - 1))
                    out = 0.001 if rim >= 0.99 else lift + bulge * (1 - rim ** 6)
                    y = leg_middle(side, z)[1] + 0.006 + across * half_wide
                    row.append(on_cloth(cloth, (sign * 0.6, y, z), (-sign, 0, 0), out))
                rows.append(row if sign > 0 else row[::-1])
            pockets.grid(rows, closed=False, uv=lambda i, j: (0.62 + j / 10 * 0.1, 0.35 + i / 8 * 0.08))
    joined_to(obj, pockets, obj.data.materials[0], is_mapped=True)


def blue_jeans():
    hem = 0.10
    obj, cloth, _ = legwear("Jeans", SLIM_LEG, hem, jeans_picture(), 0.88, 18000,
                            ((0.16, 0.06, 0.009), (0.52, 0.06, 0.005), (0.84, 0.04, 0.003)))
    joined_to(obj, band_round_waist(cloth, -0.046, -0.004, 0.005, 0.0003),
              material_from("Blue jeans belt", plain((76, 48, 28), 0.45, 563, 128), 0.55))
    buckle = Shape()
    middle = on_cloth(cloth, (0.0, -0.6, waist_height(-0.12) - 0.025), (0, 1, 0), 0.013)
    buckle.tube([middle + np.array((a * 0.028, 0.0, b * 0.021)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
                0.0045, 6, closed=True)
    on_body(obj, buckle, metal("Blue jeans buckle"))
    hide_under("Jeans", hem)


def gi_trousers():
    hem = 0.12
    obj, cloth, _ = legwear("Gi trousers", GI_LEG, hem, gi_picture(), 0.95, 15000,
                            ((0.17, 0.07, 0.008), (0.52, 0.09, 0.007), (0.80, 0.07, 0.005)))
    cotton = material_from("Gi belt", washed((28, 27, 30), 0.5, (70, 66, 64), 572), 0.9)
    belt = Shape()
    joined_to(obj, band_round_waist(cloth, -0.05, -0.004, 0.009, 0.0004), cotton)
    front = on_cloth(cloth, (0.0, -0.6, waist_height(-0.12) - 0.028), (0, 1, 0), 0.022)
    belt.tube([front + np.array((math.cos(t) * 0.022, 0.0, math.sin(t) * 0.015))
               for t in np.arange(12) / 12 * 2 * math.pi], 0.012, 8, closed=True)
    for sign, length in ((-1, 0.16), (1, 0.13)):
        belt.tube([on_cloth(cloth, (sign * (0.01 + 0.05 * s), -0.6, front[2] - length * s), (0, 1, 0), 0.016)
                   for s in np.linspace(0, 1, 9)], 0.011, 6)
    joined_to(obj, belt, cotton, {"Hips": 1.0})
    hide_under("Gi trousers", hem)


def fight_shorts():
    obj, cloth, _ = legwear("Fight shorts", SHORTS_LEG, 0.575, fight_picture(), 0.62,
                            gathers=((0.70, 0.05, 0.004), (0.9, 0.04, 0.003)))
    own_waistband(obj, cloth, 0.018, 0.0008)
    drawstring(obj, cloth, (196, 190, 178), "Fight shorts")
    hide_under("Fight shorts", 0.575)


def stitched_joggers():
    hem = 0.11
    obj, cloth, _ = legwear("Stitched joggers", BAGGY_LEG, hem, stitched_picture(), 0.9, 18000,
                            ((0.19, 0.06, 0.012), (0.32, 0.07, 0.007), (0.55, 0.08, 0.005)))
    ankle_cuffs(obj, cloth, hem, (24, 23, 26), "Stitched joggers")
    joined_to(obj, band_round_waist(cloth, -0.045, 0.006, 0.002, 0.0026),
              material_from("Stitched joggers band", plain((24, 23, 26), 0.35, 593, 128), 0.9))
    drawstring(obj, cloth, (168, 172, 52), "Stitched joggers")
    hide_under("Stitched joggers", hem)


def nylon_cargos():
    hem = 0.11
    obj, cloth, _ = legwear("Nylon cargos", BAGGY_LEG, hem, ripstop_picture(), 0.5, 20000,
                            ((0.18, 0.05, 0.016), (0.27, 0.05, 0.010), (0.55, 0.08, 0.005)))
    cargo_pockets(obj, cloth, 0.63)
    ankle_cuffs(obj, cloth, hem, (22, 23, 26), "Nylon cargos")
    joined_to(obj, band_round_waist(cloth, -0.045, 0.006, 0.002, 0.0026),
              material_from("Nylon cargos band", plain((22, 23, 26), 0.35, 599, 128), 0.8))
    drawstring(obj, cloth, (196, 190, 40), "Nylon cargos")
    hide_under("Nylon cargos", hem)


# ---------- the cropped nylon trousers with zipped vents

PUFF_LEG = ((0.37, 0.058, 0.064), (0.42, 0.082, 0.092), (0.50, 0.090, 0.103), (0.60, 0.088, 0.102),
            (0.68, 0.102, 0.118), (0.78, 0.108, 0.124), (0.86, 0.102, 0.118), (0.92, 0.086, 0.104))
# Each vent: which leg, then its corners as degrees round that leg (0 in front, 90 outside) and height.
VENTS = (
    ("Left", ((36, 0.865), (12, 0.695), (72, 0.675))),
    ("Right", ((84, 0.645), (8, 0.545), (86, 0.440))),
)


def creases(across, up):
    """A height field of flat facets meeting in sharp creases, as crumpled nylon does: triangles of every
    shape, each corner standing in or out by its own amount. across and up count the facets in the picture."""
    scatter = np.random.default_rng(611 + across)
    heights, shifts = scatter.random((up, across)), (scatter.random((up, across, 2)) - 0.5) * 0.85
    flips = scatter.random((up, across)) < 0.5
    out = np.zeros_like(U)

    def corner(column, row):
        jog = shifts[row % up, column % across]
        place = np.array(((column + jog[0]) * SIZE / across, (row + jog[1]) * SIZE / up))
        return place, heights[row % up, column % across]

    for row in range(-1, up + 1):
        for column in range(-1, across + 1):
            a, b, c, d = (corner(column + i, row + j) for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)))
            halves = ((a, b, d), (b, c, d)) if flips[row % up, column % across] else ((a, b, c), (a, c, d))
            for (one, h1), (two, h2), (three, h3) in halves:
                low = np.floor(np.min((one, two, three), axis=0)).astype(int)
                high = np.ceil(np.max((one, two, three), axis=0)).astype(int) + 1
                x, y = np.meshgrid(np.arange(low[0], high[0]), np.arange(low[1], high[1]))
                sides = np.array((two - one, three - one)).T
                if abs(np.linalg.det(sides)) < 1e-6:
                    continue
                shares = np.stack((x - one[0], y - one[1]), -1) @ np.linalg.inv(sides).T
                inside = (shares[..., 0] >= -0.01) & (shares[..., 1] >= -0.01) & (shares.sum(-1) <= 1.01)
                value = h1 + shares[..., 0] * (h2 - h1) + shares[..., 1] * (h3 - h1)
                out[y[inside] % SIZE, x[inside] % SIZE] = value[inside]
    return out


def nylon_pictures():
    height = creases(6, 22) * 0.72 + creases(17, 55) * 0.28
    up, across = np.gradient(height)
    # each facet catches the light its own way, painted in so that black cloth still shows its creases
    # slopes measured against their own spread, which keeps them as strong whatever the size of the facets
    spread = max(float(np.std(np.clip(up, -0.05, 0.05))), 1e-6)
    up, across = np.clip(up / spread, -2.5, 2.5), np.clip(across / spread, -2.5, 2.5)
    lit = np.clip((up - across * 0.6) * 0.09, -0.15, 0.3)
    # and a thin shine along the sharp edge of each crease
    edges = np.abs(np.gradient(up, axis=0)) + np.abs(np.gradient(across, axis=1))
    lit += np.clip(edges / max(np.percentile(edges, 96), 1e-6), 0, 1) * 0.25
    colour = plain((45, 39, 40), 0.3, 614, SIZE) * (1 + lit)[..., None]
    dust = np.clip((grain(SIZE, 13, 615) - 0.62) * 3, 0, 1) * np.clip(grain(SIZE, 160, 616) * 1.6 - 0.5, 0, 1)
    colour = colour + dust[..., None] * (rgb(96, 80, 66) - colour) * 0.55
    for seam in (90, -90, 0):
        stitched(colour, round_metres(seam), (58, 54, 56))
    normal = np.dstack((-across * 0.2, -up * 0.2, np.ones_like(height)))
    normal /= np.linalg.norm(normal, axis=2)[..., None]
    return colour, normal * 0.5 + 0.5


def honeycomb(size=256):
    """Teal mesh pierced with rows of small holes."""
    y, x = np.mgrid[0:size, 0:size] / size * 14
    rows = np.floor(y / 0.866)
    hole = np.hypot((x + rows % 2 * 0.5) % 1 - 0.5, y % 0.866 - 0.433) < 0.31
    colour = rgb(56, 128, 122) * (0.8 + grain(size, 40, 617) * 0.4)[..., None]
    colour[hole] *= 0.28
    return colour


def vents(obj, cloth):
    mesh_fill, tape, teeth = Shape(), Shape(), Shape()
    for side, corners in VENTS:
        sign = 1 if side == "Left" else -1

        def on_leg(degrees, height, lift):
            way = np.array((sign * math.sin(math.radians(degrees)), -math.cos(math.radians(degrees)), 0.0))
            middle = np.array((*leg_middle(side, height), height))
            return on_cloth(cloth, middle + way * 0.3, -way, lift)

        a, b, c = (np.array(corner, float) for corner in corners)
        steps = 14
        rows = []
        for i in range(steps + 1):
            start, end = a + (b - a) * i / steps, a + (c - a) * i / steps
            rows.append([on_leg(*(start + (end - start) * j / steps), 0.016) for j in range(steps + 1)])
        mesh_fill.grid(rows, closed=False, uv=lambda i, j: (j / steps * i / steps * 0.9, i / steps * 1.3))
        for one, other in ((a, b), (b, c), (c, a)):
            line = [on_leg(*(one + (other - one) * share), 0.019) for share in np.linspace(-0.03, 1.03, 14)]
            tape.tube(line, 0.0075, 6)
            for number in range(1, len(line) - 1):
                teeth.tube([line[number] + (0, -0.003, 0), (line[number] + line[number + 1]) / 2 + (0, -0.003, 0)],
                           0.0038, 4)
        # the sliders: at the top, and at the far end of the lower teeth
        for corner, drop in ((a, 0.042), (c, 0.032)):
            top = on_leg(*corner, 0.022)
            hang = [on_leg(corner[0], corner[1] - drop * share, 0.024) for share in (0.0, 0.45, 1.0)]
            teeth.tube([top, hang[1]], 0.006, 6)
            teeth.tube([hang[1], hang[2]], 0.0045, 6)
    joined_to(obj, mesh_fill, material_from("Vent mesh", honeycomb(), 0.7), is_mapped=True)
    joined_to(obj, tape, material_from("Vent tape", plain((34, 31, 32), 0.3, 618, 64), 0.6))
    joined_to(obj, teeth, metal("Vent zip"))


def eased_uv(point):
    """As cloth_uv, but easing from going round each leg to going round the body, so that no crease jumps."""
    x, y, z = point
    share = min(1.0, max(0.0, (z - 0.76) / 0.14))
    leg = leg_middle("Left" if x >= 0 else "Right", z)
    middle_x, middle_y = abs(leg[0]) * (1 - share), leg[1] * (1 - share) - 0.01 * share
    return math.atan2(abs(x) - middle_x, -(y - middle_y)) / (2 * math.pi) + 0.5, z / 1.2 * 0.9


def zip_trousers():
    hem = 0.37
    colour, normal = nylon_pictures()
    obj, cloth, _ = legwear("Zip trousers", PUFF_LEG, hem, colour, 0.68, 26000,
                            ((0.43, 0.04, 0.008), (0.52, 0.05, 0.004)), seat=JEANS_SEAT)
    # crumples in the cloth itself, big enough to break its outline
    mesh = obj.data
    normals = np.array([vertex.normal for vertex in mesh.vertices])
    places = np.array([vertex.co for vertex in mesh.vertices])
    broad = creases(6, 22)

    def crumple_at(point):
        u, v = eased_uv(point)
        x, y, z = point
        # the cloth is left smooth where a vent is let into it
        near_vent = min(
            math.hypot((math.degrees(round_leg(point)) - degrees) * 0.0016, z - height)
            for side, corners in VENTS if (side == "Left") == (x >= 0)
            for degrees, height in (np.mean(corners, axis=0),)
        )
        quiet = min(1.0, max(0.25, (near_vent - 0.04) / 0.05))
        crotch = min(1.0, max(0.1, (abs(x) - 0.04) / 0.05)) if z > 0.68 else 1.0
        return (broad[int(v * SIZE) % SIZE, int(u * SIZE) % SIZE] - 0.5) * 0.024 * min(1.0, max(0.0, (0.95 - z) / 0.08)) * quiet * crotch

    layer = mesh.uv_layers[0].data
    for face in mesh.polygons:
        at = [eased_uv(places[index]) for index in face.vertices]
        is_split = max(u for u, _ in at) - min(u for u, _ in at) > 0.5
        for loop, (u, v) in zip(face.loop_indices, at):
            layer[loop].uv = (u + 1 if is_split and u < 0.5 else u, v)
    crumple = np.array([crumple_at(place) for place in places])
    for key in mesh.shape_keys.key_blocks:
        shaped = np.empty(len(places) * 3, np.float32)
        key.data.foreach_get("co", shaped)
        key.data.foreach_set("co", (shaped + (normals * crumple[:, None]).ravel()).astype(np.float32))
    mesh.vertices.foreach_set("co", (places + normals * crumple[:, None]).astype(np.float32).ravel())
    cloth = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [list(p.vertices) for p in mesh.polygons])

    tree = mesh.materials[0].node_tree
    image = bpy.data.images.get("Zip trousers creases")
    if image:
        bpy.data.images.remove(image)
    image = bpy.data.images.new("Zip trousers creases", SIZE, SIZE, alpha=True)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(np.dstack((normal, np.ones((SIZE, SIZE)))).astype(np.float32).ravel())
    image.pack()
    shader_of = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader_of.inputs["Specular IOR Level"].default_value = 0.22
    relief, bent = tree.nodes.new("ShaderNodeTexImage"), tree.nodes.new("ShaderNodeNormalMap")
    relief.image = image
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    tree.links.new(relief.outputs["Color"], bent.inputs["Color"])
    tree.links.new(bent.outputs["Normal"], shader.inputs["Normal"])

    elastic = plain((27, 25, 28), 0.3, 619, 256) * (0.55 + 0.75 * np.abs(np.sin(U[::4, ::4] * math.pi * 44)))[..., None]
    ribbed = material_from("Zip trousers elastic", elastic, 0.55)
    joined_to(obj, band_round_waist(cloth, -0.046, 0.008, 0.005, 0.0045), ribbed)
    cuffs = Shape()
    for side in ("Left", "Right"):
        gathered_band(cuffs, cloth, hem - 0.004, hem + 0.040, 0.002, 26, 0.0035,
                      lambda z: tuple(leg_middle(side, z)), 0.12)
    joined_to(obj, cuffs, ribbed)
    drawstring(obj, cloth, (156, 138, 116), "Zip trousers")
    vents(obj, cloth)
    hide_under("Zip trousers", hem)


BUILDS = (pleated_shorts, patched_cutoffs, striped_joggers, chain_jeans, biker_jeans,
          blue_jeans, gi_trousers, fight_shorts, stitched_joggers, nylon_cargos, zip_trousers)
for build in BUILDS:
    build()
result = {}
for name in ("Pleated shorts", "Patched cutoffs", "Striped joggers", "Chain jeans",
             "Biker jeans", "Jeans", "Gi trousers", "Fight shorts", "Stitched joggers", "Nylon cargos",
             "Zip trousers"):
    mesh = bpy.data.objects["Legs." + name].data
    mesh.calc_loop_triangles()
    result[name] = len(mesh.loop_triangles)

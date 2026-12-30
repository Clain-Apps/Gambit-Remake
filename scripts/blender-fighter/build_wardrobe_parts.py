# Builds clothes any fighter can wear, after the pictures in reference/wardrobe: filthy ripped jeans with
# lug-soled work boots, and dark cargo joggers with low sneakers. All go into the "Fighter looks"
# collection for the Gambit panel. Run in "Gambit fighters.blend".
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
    Shape, basis, body, cloth_weights, gathered_band, grain, joined_to, laced_shoes, leg_middle, loft_of_trousers,
    make, material_from, plain, points, remeshed, round_leg, surface, threads, waist_height, weight_of,
    physiques,
)

random = np.random.default_rng(67)

# Height, half width and half depth of one leg, then of the seat round the whole body with where its middle is.
JEANS_LEG = (
    (0.10, 0.064, 0.074), (0.16, 0.067, 0.076), (0.24, 0.064, 0.074), (0.40, 0.068, 0.080), (0.52, 0.072, 0.084),
    (0.66, 0.082, 0.098), (0.78, 0.094, 0.110), (0.86, 0.095, 0.112), (0.92, 0.080, 0.100),
)
JOGGER_LEG = (
    (0.13, 0.049, 0.056), (0.17, 0.054, 0.061), (0.21, 0.072, 0.082), (0.32, 0.078, 0.090), (0.50, 0.080, 0.094),
    (0.66, 0.092, 0.108), (0.78, 0.102, 0.118), (0.86, 0.098, 0.116), (0.92, 0.082, 0.102),
)
SEAT = (
    (0.73, 0.050, 0.060, 0.000), (0.79, 0.138, 0.088, -0.002), (0.85, 0.174, 0.106, -0.006),
    (0.91, 0.179, 0.116, -0.008), (0.98, 0.164, 0.114, -0.010), (1.07, 0.150, 0.101, -0.012),
)
# Where the jeans are torn: side (1 is the fighter's left), height, degrees round the leg from the front, and
# half width and half height of the hole in metres.
HOLES = ((1, 0.515, 0, 0.040, 0.030), (1, 0.720, 28, 0.016, 0.026), (-1, 0.660, -5, 0.022, 0.042))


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


def hole_at(point):
    """How far inside a tear this point is: above nothing is torn away."""
    x, y, z = point
    degrees = math.degrees(round_leg(point))
    deepest = -1.0
    for side, height, towards, wide, tall in HOLES:
        if (x >= 0) != (side > 0):
            continue
        across = math.radians(degrees - towards) * 0.075 * side
        ragged = noise.noise(Vector((x * 90, z * 90, y * 90))) * 0.45
        deepest = max(deepest, 1 + ragged - math.hypot(across / wide, (z - height) / tall))
    return deepest


def cloth_of(mesh):
    return BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [list(p.vertices) for p in mesh.polygons])


def trouser_surface(leg, hem, gathers, faces):
    mesh = remeshed(loft_of_trousers(leg, SEAT, hem), 0.006, faces)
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


def waistband(cloth, colour, name):
    def edge(way):
        hit, _, _, _ = cloth.ray_cast(Vector((way[0] * 0.5, way[1] * 0.5 - 0.012, 0.98)), Vector(-way))
        return hit.y if hit else 0.0

    band = Shape()
    gathered_band(band, cloth, -0.042, 0.002, 0.0015, 40, 0.0006 if name == "Ripped jeans" else 0.0024,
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


# ---------- ripped jeans


def denim_picture(size=1024):
    v, u = (np.mgrid[0:size, 0:size] + 0.5) / size
    pixels = plain((25, 27, 34), 0.4, 171, size)
    pixels *= (1 + 0.09 * np.sign(np.sin((u * 2 + v) * 2 * math.pi * 130)))[..., None]
    height = v / 0.9 * 1.2
    degrees = (u - 0.5) * 360
    faded = np.exp(-((height - 0.62) / 0.2) ** 2 - (degrees / 60) ** 2)
    pixels += faded[..., None] * 0.045
    mud = np.clip((grain(size, 13, 172) * 0.5 + grain(size, 60, 173) * 0.5 - 0.48) * 3.2, 0, 1)[..., None]
    pixels = pixels * (1 - mud * 0.65) + np.array((72, 56, 40)) / 255 * mud * 0.65
    splash = (grain(size, 190, 174) > 0.72) & (grain(size, 17, 175) > 0.5)
    pixels[splash] *= 0.45
    stitch = np.array((88, 70, 46)) / 255
    for seam in (90, -90):
        off = np.abs(degrees - seam) / 360 * 0.5
        pixels[off < 0.0012] *= 0.5
        pixels[(np.abs(off - 0.004) < 0.001) & ((height / 0.012) % 1 < 0.7)] = stitch
    # the pocket mouths, the fly and the hem
    front = np.abs(degrees) < 75
    mouth = np.abs(height - (0.985 - 0.085 * np.clip((np.abs(degrees) - 22) / 48, 0, 1) ** 1.6))
    pixels[front & (np.abs(degrees) > 22) & (mouth < 0.0025) & (v < 0.9)] = stitch
    pixels[(np.abs(degrees - 4) < 1.2) & (height > 0.84) & (height < 1.0)] = stitch
    pixels[(np.abs(height - 0.125) < 0.0022) & (v < 0.9)] = stitch
    # pale frayed cloth round each tear
    return pixels


def ripped_jeans():
    hem = 0.095
    mesh = trouser_surface(JEANS_LEG, hem, ((0.17, 0.06, 0.008), (0.52, 0.06, 0.005)), 22000)
    whole = cloth_of(mesh)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if hole_at(v.co) > 0], context="VERTS")
    torn_edge = np.array([v.co for v in bm.verts if v.is_boundary and hole_at(v.co) > -0.6])
    hem_edge = np.array([v.co for v in bm.verts if v.is_boundary and v.co.z < hem + 0.01])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    shape = Shape()
    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]

    # loose threads all round each tear, some stretched across it
    frayed = Shape()
    for side, height, towards, wide, tall in HOLES:
        near = torn_edge[((torn_edge[:, 0] >= 0) == (side > 0)) & (np.abs(torn_edge[:, 2] - height) < tall * 1.6)]
        middle = near.mean(0)
        for _ in range(130):
            start = near[random.integers(len(near))]
            _, normal, _, _ = whole.find_nearest(Vector(start))
            inward = (middle - start) / np.linalg.norm(middle - start)
            across = np.cross(inward, np.array(normal))
            tip = start + inward * (0.004 + random.random() ** 3 * 0.02) + np.array(normal) * random.random() * 0.006
            tip[2] -= random.random() * 0.008
            frayed.grid([[start - across * 0.0011, start + across * 0.0011], [tip - across * 0.0002,
                                                                                tip + across * 0.0002]], closed=False)
        for _ in range(7 if wide > 0.03 else 3):
            level = height + (random.random() - 0.5) * tall
            ends = [near[near[:, 0].argmin()].copy(), near[near[:, 0].argmax()].copy()]
            for end in ends:
                end[2] = level + (random.random() - 0.5) * 0.008
            sag = (ends[0] + ends[1]) / 2 + (0.0, -0.006, -0.004)
            frayed.tube([ends[0], sag, ends[1]], 0.0007, 4)
    threads(frayed, whole, hem_edge, random)

    obj = trousers("Ripped jeans", shape, denim_picture(), 0.9)
    joined_to(obj, *waistband(whole, (22, 22, 28), "Ripped jeans"))
    joined_to(obj, frayed, material_from("Jeans thread", plain((96, 82, 66), 0.45, 176, 64), 0.95))
    hide_under("Ripped jeans", hem, hole_at)


# ---------- cargo joggers


def jogger_picture(size=1024):
    v, u = (np.mgrid[0:size, 0:size] + 0.5) / size
    pixels = plain((46, 39, 33), 0.3, 181, size)
    mottle = np.clip((grain(size, 9, 182) * 0.6 + grain(size, 31, 183) * 0.4 - 0.5) * 3, 0, 1)[..., None]
    pixels = pixels * (1 - mottle * 0.4) + np.array((24, 22, 21)) / 255 * mottle * 0.4
    height = v / 0.9 * 1.2
    degrees = (u - 0.5) * 360
    stitch = np.array((88, 78, 66)) / 255

    def seam(distance, where):
        pixels[where & (distance < 0.0018)] *= 0.55
        pixels[where & (np.abs(distance - 0.0045) < 0.0009) & ((height / 0.01) % 1 < 0.7)] = stitch

    legs = v < 0.9
    for side in (90, -90):
        seam(np.abs(degrees - side) / 360 * 0.52, legs)
    front = np.abs(degrees) < 70
    # the panel stitched over each knee, and the slanted pockets at the hips
    for level in (0.585, 0.455):
        seam(np.abs(height - level - 0.02 * (degrees / 70) ** 2), legs & front)
    slant = np.abs(height - (0.975 - 0.12 * np.clip((np.abs(degrees) - 30) / 45, 0, 1)))
    seam(slant, legs & (np.abs(degrees) > 30) & (np.abs(degrees) < 75))
    pocket = v >= 0.9
    across, up = u * 2 % 1, (v - 0.9) / 0.1
    rim = np.minimum(np.minimum(across, 1 - across) * 0.14, np.minimum(up, 1 - up) * 0.19)
    pixels[pocket & (np.abs(rim - 0.01) < 0.0015)] = stitch
    pixels[pocket & (rim < 0.004)] *= 0.6
    return pixels


def cargo_joggers():
    cuff = 0.13
    mesh = trouser_surface(JOGGER_LEG, cuff, ((0.22, 0.06, 0.009), (0.34, 0.08, 0.005), (0.55, 0.08, 0.004)), 15000)
    cloth = cloth_of(mesh)
    shape = Shape()
    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]
    for sign in (1, -1):
        side = "Left" if sign > 0 else "Right"

        def panel(low, high, half_wide, lift, bulge, column):
            rows = []
            for i in range(11):
                up = i / 10
                z = low + (high - low) * up
                row = []
                for j in range(13):
                    across = j / 12 * 2 - 1
                    y = leg_middle(side, z)[1] + 0.008 + across * half_wide
                    rim = max(abs(across), abs(up * 2 - 1))
                    out = 0.001 if rim >= 0.99 else lift + bulge * (1 - rim ** 6)
                    row.append(on_cloth(cloth, (sign * 0.6, y, z), (-sign, 0, 0), out))
                rows.append(row if sign > 0 else row[::-1])
            shape.grid(rows, closed=False, uv=lambda i, j: (column + j / 12 * 0.49, 0.901 + i / 10 * 0.098))

        panel(0.575, 0.735, 0.060, 0.006, 0.012, 0.0)
        panel(0.722, 0.770, 0.065, 0.015, 0.006, 0.5)
    # ribbed cuffs gripping the ankles
    for side in ("Left", "Right"):
        gathered_band(shape, cloth, cuff - 0.004, cuff + 0.045, 0.001, 30, 0.0016,
                      lambda z: tuple(leg_middle(side, z)), 0.09)
    cord = Shape()
    front = on_cloth(cloth, (0.0, -0.6, waist_height(-0.12) - 0.02), (0, 1, 0), 0.007)
    for sign, length in ((-1, 0.105), (1, 0.09)):
        hang = [on_cloth(cloth, (sign * (0.006 + 0.014 * s), -0.6, front[2] - length * s), (0, 1, 0), 0.007)
                for s in np.linspace(0, 1, 10)]
        cord.tube(hang, 0.0036)

    obj = trousers("Cargo joggers", shape, jogger_picture(), 0.8)
    joined_to(obj, *waistband(cloth, (30, 27, 25), "Cargo joggers"))
    joined_to(obj, cord, material_from("Jogger cord", plain((26, 24, 23), 0.3, 184, 64), 0.85), {"Hips": 1.0})
    hide_under("Cargo joggers", cuff)


# ---------- shoes


def work_boots():
    leather = plain((34, 27, 21), 0.55, 191, 512)
    v, u = np.mgrid[0:512, 0:512] / 512
    scuff = np.clip((grain(512, 11, 192) * 0.5 + grain(512, 47, 193) * 0.5 - 0.55) * 3, 0, 1)[..., None]
    leather = leather * (1 - scuff * 0.6) + np.array((84, 68, 50)) / 255 * scuff * 0.6
    # the toe cap and the padded collar
    leather[np.abs(v - 0.36) < 0.006] *= 0.45
    leather[v > 0.95] *= 0.6
    laced_shoes("Work boots", 0.20, 0.036, 1.12, 0.09, leather, (24, 20, 17), (30, 25, 21), 0.65)


def low_sneakers():
    canvas = plain((42, 40, 39), 0.35, 195, 512)
    v, u = np.mgrid[0:512, 0:512] / 512
    for line in (0.14, 0.36, 0.64, 0.86):
        canvas[(np.abs(u - line) < 0.004) & (v < 0.5)] = np.array((86, 82, 78)) / 255
    canvas[(np.abs(v - 0.2) < 0.004)] *= 0.6
    laced_shoes("Low sneakers", 0.11, 0.027, 1.06, 0.0, canvas, (96, 92, 86), (128, 122, 114), 0.8)


for build in (ripped_jeans, cargo_joggers, work_boots, low_sneakers):
    build()
result = {
    name: len(bpy.data.objects[name].data.polygons)
    for name in ("Legs.Ripped jeans", "Legs.Cargo joggers", "Feet.Work boots", "Feet.Low sneakers")
}

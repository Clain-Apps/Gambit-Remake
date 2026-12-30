# Builds the legwear of the fighter "Feral", after the artwork in reference/feral: baggy joggers patched and
# sewn up with yellow thread, in the "Fighter looks" collection for the Gambit panel. Run in "Gambit
# fighters.blend". build_hair.py makes their mullet and goatee.
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    Shape, body, cloth_of, cloth_uv, gathered_band, grain, hide_under, joined_to, leg_middle, on_cloth, plain,
    surface, trouser_surface, trousers, waistband,
)

# ---------- the stitched joggers

# Height, half width and half depth of one leg, then of the seat round the whole body with where its middle is.
LEG = (
    (0.15, 0.056, 0.062), (0.19, 0.064, 0.072), (0.24, 0.104, 0.112), (0.34, 0.112, 0.124), (0.48, 0.108, 0.124),
    (0.62, 0.106, 0.124), (0.76, 0.112, 0.128), (0.86, 0.106, 0.122), (0.92, 0.084, 0.104),
)
SEAT = (
    (0.73, 0.052, 0.062, 0.000), (0.79, 0.146, 0.092, -0.002), (0.85, 0.182, 0.110, -0.006),
    (0.91, 0.186, 0.120, -0.008), (0.98, 0.170, 0.118, -0.010), (1.07, 0.154, 0.104, -0.012),
)
CUFF = 0.15
# Seams sewn up with thread, as degrees round a leg from the front (90 is its outer side) and height.
SEWN = (
    ((-42, 0.85), (-10, 0.82), (22, 0.79), (28, 0.68), (22, 0.56), (32, 0.44), (30, 0.40)),
    ((158, 0.76), (168, 0.62), (156, 0.48), (166, 0.34), (158, 0.22), (162, CUFF)),
)
# Strips of yellow tape sewn flat.
TAPE = (
    ((78, 1.02), (66, 0.95), (68, 0.87)),
    ((62, 0.33), (50, 0.26), (58, 0.19), (70, CUFF)),
)


def jogger_picture(size=1024):
    """Crumpled black nylon with yellow stitching. Across goes once round a leg with the front in the middle;
    up is the height, in the lower nine tenths. The top tenth is the knee patch."""
    v, u = (np.mgrid[0:size, 0:size] + 0.5) / size
    pixels = plain((34, 31, 33), 0.35, 191, size)
    dust = np.clip((grain(size, 21, 192) * 0.6 + grain(size, 80, 193) * 0.4 - 0.55) * 3, 0, 1)[..., None]
    pixels = pixels * (1 - dust * 0.4) + np.array((84, 68, 56)) / 255 * dust * 0.4
    height = v / 0.9 * 1.2
    degrees = (u - 0.5) * 360
    thread = np.array((134, 132, 46)) / 255
    legs = v < 0.9

    def off(path):
        turns, heights = [t for t, _ in path], [h for _, h in path]
        order = np.argsort(heights)
        line = np.interp(height, np.array(heights)[order], np.array(turns)[order])
        within = (height >= min(heights)) & (height <= max(heights)) & legs
        return np.where(within, (degrees - line) / 360 * 0.62, 1)

    for path in SEWN:
        distance = off(path)
        pixels[np.abs(distance) < 0.0016] = thread * 0.75
        pixels[(np.abs(distance) < 0.009) & ((height / 0.022) % 1 < 0.16)] = thread
    for path in TAPE:
        pixels[np.abs(off(path)) < 0.0045] = thread * 0.85
    # the patch over the left knee: faded brown cloth, sewn round
    patch = v >= 0.9
    across, up = u, (v - 0.9) / 0.1
    pixels[patch] = pixels[patch] * 0.3 + np.array((74, 58, 44)) / 255 * 0.7
    edge_u = np.minimum(across, 1 - across) * 0.13
    edge_v = np.minimum(up, 1 - up) * 0.12
    rim = np.minimum(edge_u, edge_v)
    pixels[patch & (np.abs(rim - 0.009) < 0.0011)] = thread * 0.8
    crossing = ((across * 0.13 + up * 0.12) / 0.018) % 1 < 0.16
    pixels[patch & (rim < 0.017) & crossing] = thread
    return pixels


def stitched_joggers():
    mesh = trouser_surface(LEG, SEAT, CUFF, ((0.24, 0.07, 0.012), (0.40, 0.10, 0.006), (0.56, 0.09, 0.006)), 2400)
    # big sharp creases, as stiff nylon folds
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for vert in bm.verts:
        x, y, z = vert.co
        crease = noise.noise(Vector((x * 6, y * 6, z * 12 + math.atan2(y, x - math.copysign(0.1, x)) * 1.6)))
        fade = np.clip((0.95 - z) / 0.15, 0, 1) * np.clip((z - CUFF - 0.03) / 0.06, 0, 1)
        vert.co += vert.normal * max((abs(crease) * 2 - 0.45) * 0.022, -0.006) * fade
        spot, normal, _, _ = surface.find_nearest(vert.co)
        gap = (vert.co - spot).dot(normal)
        if gap < 0.008 and (vert.co - spot).length < 0.05:
            vert.co += normal * (0.008 - gap)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    cloth = cloth_of(mesh)
    shape = Shape()
    for vert in mesh.vertices:
        shape.vertices.append(np.array(vert.co))
        shape.uvs.append(cloth_uv(vert.co))
    shape.faces += [list(p.vertices) for p in mesh.polygons]
    creased = len(shape.faces)

    rows = []
    for i in range(9):
        z = 0.375 + 0.135 * i / 8
        rows.append([on_cloth(cloth, (leg_middle("Left", z)[0] + (j / 8 - 0.5) * 0.12, -0.6, z), (0, 1, 0), 0.0035)
                     for j in range(9)])
    shape.grid(rows, closed=False, uv=lambda i, j: (0.02 + j / 8 * 0.96, 0.902 + i / 8 * 0.096))
    for side in ("Left", "Right"):
        gathered_band(shape, cloth, CUFF - 0.006, CUFF + 0.048, 0.0015, 24, 0.0026,
                      lambda z: tuple(leg_middle(side, z)), 0.09)

    obj = trousers("Stitched joggers", shape, jogger_picture(), 0.72)
    # the creases show as flat facets
    for polygon in obj.data.polygons[:creased]:
        polygon.use_smooth = False
    joined_to(obj, *waistband(cloth, (30, 27, 29), "Stitched joggers", 0.0034))
    hide_under("Stitched joggers", CUFF)


stitched_joggers()
result = {"Legs.Stitched joggers": len(bpy.data.objects["Legs.Stitched joggers"].data.polygons)}

# What the scripts that paint on a fighter's skin share: the body, painting a see-through layer laid out
# like the skin picture, and saving it where the Gambit panel finds it.
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from fighter_parts import shaped_points

SIZE = 2048
body = bpy.data.collections["Game fighter"].objects["Body"]
rig = bpy.data.collections["Game fighter"].objects["FighterRig"]
points = shaped_points(body)
body.data.calc_loop_triangles()
surface = BVHTree.FromPolygons(
    [Vector(p) for p in points], [list(t.vertices) for t in body.data.loop_triangles]
)


def weight_of(*bones):
    wanted = {group.index for group in body.vertex_groups if group.name.removeprefix("mixamorig:") in bones}
    return np.array([sum(g.weight for g in v.groups if g.group in wanted) for v in body.data.vertices])


def paint_layer(colour_at, values):
    """Runs colour_at over every place of the skin picture that the body uses. values are per body point."""
    pixels = np.zeros((SIZE, SIZE, 4), np.float32)
    mesh = body.data
    uv = np.array([corner.uv[:] for corner in mesh.uv_layers["UVMap"].data]) * SIZE
    mesh.calc_loop_triangles()
    for triangle in mesh.loop_triangles:
        corners = uv[list(triangle.loops)]
        edges = np.array((corners[1] - corners[0], corners[2] - corners[0])).T
        if abs(np.linalg.det(edges)) < 1e-9:
            continue
        low = np.clip(np.floor(corners.min(0)).astype(int) - 2, 0, SIZE - 1)
        high = np.clip(np.ceil(corners.max(0)).astype(int) + 2, 0, SIZE - 1)
        columns, rows = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
        offset = np.stack((columns + 0.5 - corners[0, 0], rows + 0.5 - corners[0, 1]), -1)
        shares = offset @ np.linalg.inv(edges).T
        shares = np.dstack((1 - shares.sum(-1), shares[..., 0], shares[..., 1]))
        longest = np.linalg.norm(corners - np.roll(corners, 1, 0), axis=1).max()
        inside = shares.min(-1) > -1.5 / max(longest, 1)
        if not inside.any():
            continue
        colour = colour_at(shares[inside] @ values[list(triangle.vertices)])
        here = (rows[inside], columns[inside])
        is_more = colour[:, 3] >= pixels[here][:, 3]
        pixels[here[0][is_more], here[1][is_more]] = colour[is_more]
    return pixels


def save(pixels, folder, name):
    image = bpy.data.images.new("painting", SIZE, SIZE, alpha=True)
    image.pixels.foreach_set(pixels.ravel())
    os.makedirs(bpy.path.abspath("//" + folder), exist_ok=True)
    image_path = bpy.path.abspath(f"//{folder}/{name}.png")
    image.filepath_raw = image_path
    image.file_format = "PNG"
    image.save()
    bpy.data.images.remove(image)
    # A copy already open in Blender would otherwise keep showing the old picture.
    for loaded in bpy.data.images:
        if os.path.normpath(bpy.path.abspath(loaded.filepath)) == os.path.normpath(image_path):
            loaded.reload()


def blurred(values, radius):
    """A box blur, run twice."""
    for _ in range(2):
        for axis in (0, 1):
            padded = np.concatenate((
                np.repeat(values.take([0], axis), radius + 1, axis), values,
                np.repeat(values.take([-1], axis), radius, axis),
            ), axis)
            total = padded.cumsum(axis)
            values = (total.take(range(2 * radius + 1, total.shape[axis]), axis)
                      - total.take(range(0, total.shape[axis] - 2 * radius - 1), axis)) / (2 * radius + 1)
    return values


def on_skin(place):
    """The skin under a place just off it. Well in front or behind, that is straight through from there."""
    if abs(place[1]) >= 0.15:
        hit = surface.ray_cast(Vector(place), Vector((0.0, -np.sign(place[1]), 0.0)))[0]
        if hit:
            return np.array(hit)
    return np.array(surface.find_nearest(Vector(place))[0])


def along_stroke(where, start, end):
    """How far along the stroke each place is, from 0 to 1, and how far off it."""
    way = end - start
    share = np.clip((where - start) @ way / (way @ way), 0, 1)
    return share, np.linalg.norm(where - start - share[:, None] * way, axis=1)


def lay_scar(colour, ragged, start, end, width, core, halo, strength):
    """Lays one scar into colour, running over the skin between two places just off it. ragged is where the
    picture's places are, roughened so that no edge is ruled."""
    share, off = along_stroke(ragged, on_skin(start), on_skin(end))
    taper = np.clip(np.sin(share * np.pi), 0, 1) ** 0.5
    half = width / 2 * (0.25 + taper)
    around = np.clip(1 - off / (half * 3.2), 0, 1) * 0.5 * strength
    middle = np.clip((half - off) / 0.0012 + 0.5, 0, 1) * strength
    for amount, tint in ((around, halo), (middle, core)):
        is_more = amount > colour[:, 3]
        colour[is_more, :3] = tint
        colour[is_more, 3] = amount[is_more]

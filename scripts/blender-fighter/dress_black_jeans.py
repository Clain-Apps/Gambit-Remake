# Makes the two pairs of black jeans read as denim: a twill weave, soft fading, back pockets and seams, and
# cloth that hangs smoothly and bends evenly at the knee. The tears, belt and chain stay as they are. Run in
# "Gambit fighters.blend" after build_fighting_legwear.py and fit_seat.py.
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates  # noqa: E402
from shape_hips_and_thighs import ramp  # noqa: E402

JEANS = ("Chain jeans", "Biker jeans")
DONE = "dressed_as_denim"
CLEARANCE = 0.006
SIZE = 2048
V, U = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE
# Heights in metres and degrees round a leg: 0 in front, 180 behind. Over the seat, 180 is the middle.
HEIGHT = V / 0.9 * 1.2
DEGREES = (U - 0.5) * 360
TURN = np.abs(DEGREES)
# Metres round the leg for one degree.
ARC = 0.52 / 360


def smooth_noise(cells_across, cells_up, seed):
    """Smooth random values from 0 to 1, tiling across the picture."""
    values = np.random.default_rng(seed).random((cells_up, cells_across))
    out = values
    for axis, cells in ((0, cells_up), (1, cells_across)):
        at = np.arange(SIZE) / SIZE * cells
        low, share = at.astype(int), at % 1
        share = share * share * (3 - 2 * share)
        shape = [1, 1]
        shape[axis] = SIZE
        share = share.reshape(shape)
        out = np.take(out, low, axis) * (1 - share) + np.take(out, (low + 1) % cells, axis) * share
    return out


def patch(degrees, height, wide, tall):
    """A soft oval, strongest in its middle, the same on both sides of the body."""
    return np.exp(-((TURN - degrees) / wide) ** 2 - ((HEIGHT - height) / tall) ** 2)


def denim():
    """The colour of the cloth and how high its surface stands, for the light to catch."""
    round_metres = DEGREES * ARC
    slant = (round_metres + HEIGHT) / 0.0052
    twill = np.sin(slant * 2 * math.pi + (smooth_noise(260, 260, 1) - 0.5) * 2.2)
    # pale weft flecks, and the uneven yarn that runs down the leg
    flecks = smooth_noise(700, 1000, 2) - 0.5
    yarn = smooth_noise(520, 24, 3) - 0.5

    faded = (patch(0, 0.70, 46, 0.13) + patch(180, 0.89, 24, 0.055) * 0.9 + patch(0, 0.50, 34, 0.055) * 0.8
             + patch(0, 0.22, 50, 0.07) * 0.4)
    # creases: whiskers from the crotch, folds behind the knee and above the ankle
    crease = np.zeros_like(U)
    for degrees, height, slope, long in ((16, 0.865, -0.0011, 24), (20, 0.835, -0.0006, 26), (18, 0.805, 0.0002, 20),
                                         (180, 0.555, 0.0005, 40), (172, 0.515, -0.0006, 36),
                                         (184, 0.475, 0.0004, 30), (150, 0.20, 0.0007, 40), (20, 0.165, -0.0008, 46)):
        off = HEIGHT - height - (TURN - degrees) * slope
        crease += np.exp(-(off / 0.0045) ** 2 - ((TURN - degrees) / long) ** 2)
    faded = faded * (0.75 + smooth_noise(40, 60, 4) * 0.5) + crease * np.where(TURN > 100, 0.14, 0.45)

    colour = np.array((31, 33, 39)) / 255 + np.clip(faded, 0, 1)[..., None] * np.array((34, 36, 42)) / 255
    colour = colour * (1 + twill * 0.10 + flecks * 0.34 + yarn * 0.20)[..., None]
    raised = twill * 0.35 + flecks * 0.5 + yarn * 0.3 - crease * np.where(TURN > 100, 0.35, 0.9)

    def seam(distance, where, thread=True, wide=0.0042):
        """A felled seam: a ridge, a shadowed groove and one or two rows of stitches."""
        nonlocal raised
        near = where & (np.abs(distance) < 0.011)
        colour[near & (np.abs(distance) < 0.0013)] *= 0.45
        # the cloth wears pale on top of a seam
        colour[near & (np.abs(np.abs(distance) - 0.0028) < 0.0014)] *= 1.3
        raised = raised + np.where(near, np.exp(-((np.abs(distance) - 0.0035) / 0.002) ** 2) * 2.2, 0)
        if thread:
            stitch = near & (np.abs(np.abs(distance) - wide - 0.0022) < 0.0009) & (((HEIGHT + round_metres) / 0.008) % 1 < 0.68)
            colour[stitch] = np.array((84, 80, 74)) / 255

    everywhere = np.ones_like(U, bool)
    seam((TURN - 90) * ARC, HEIGHT < 0.965)
    # the inside seam, and the seam down the middle of the seat
    seam((DEGREES + 90) * ARC, HEIGHT < 0.80, False)
    seam((TURN - 180) * ARC, (HEIGHT > 0.80) & (HEIGHT < 0.955))
    # the yoke, dipping to a point in the middle of the back
    yoke = 0.962 - 0.030 * np.clip((TURN - 100) / 80, 0, 1)
    seam(HEIGHT - yoke, TURN > 92)

    # back pockets, pointed at the bottom
    across = (TURN - 141) * ARC
    bottom = 0.826 + np.abs(across) * 0.42
    top = 0.918 - (TURN - 141) * 0.0002
    inside = (np.abs(across) < 0.030) & (HEIGHT > bottom) & (HEIGHT < top)
    colour[inside] *= 1.07
    for edge, where in (((np.abs(across) - 0.030), (HEIGHT > bottom - 0.002) & (HEIGHT < top)),
                        (HEIGHT - bottom, np.abs(across) < 0.031), (HEIGHT - top, np.abs(across) < 0.031)):
        seam(edge, where, True, 0.0026)

    # front pockets, the fly and the hem
    mouth = HEIGHT - (0.975 - 0.085 * np.clip((TURN - 20) / 50, 0, 1) ** 1.6)
    seam(mouth, (TURN > 20) & (TURN < 74))
    seam(round_metres - 6 * ARC, (HEIGHT > 0.835) & (HEIGHT < 0.97))
    seam(HEIGHT - 0.140, everywhere, True, 0.001)
    return np.clip(colour, 0, 1), raised


def pictured(name, pixels, is_colour):
    old = bpy.data.images.get(name)
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new(name, SIZE, SIZE, alpha=True)
    if not is_colour:
        image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((SIZE, SIZE, 4), np.float32)
    rgba[..., :3] = pixels
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image


def weave_on(material, colour, normal):
    tree = material.node_tree
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    texture = next(node for node in tree.nodes if node.type == "TEX_IMAGE")
    texture.image = colour
    shader.inputs["Roughness"].default_value = 0.82
    shader.inputs["Specular IOR Level"].default_value = 0.25
    relief = tree.nodes.new("ShaderNodeTexImage")
    relief.image = normal
    bent = tree.nodes.new("ShaderNodeNormalMap")
    bent.inputs["Strength"].default_value = 0.8
    tree.links.new(relief.outputs["Color"], bent.inputs["Color"])
    tree.links.new(bent.outputs["Normal"], shader.inputs["Normal"])


def dress_black_jeans():
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    looks = bpy.data.collections["Fighter looks"].objects
    skins = {
        key.name: BVHTree.FromPolygons([Vector(p) for p in coordinates(key)],
                                       [list(p.vertices) for p in body.data.polygons])
        for key in body.data.shape_keys.key_blocks if key.name == "Basis" or key.name.startswith("physique_")
    }
    joints = [rig.data.bones["mixamorig:Left" + name].head_local for name in ("Foot", "Leg", "UpLeg")]
    knee = joints[1].z

    colour, raised = denim()
    slope_up, slope_across = np.gradient(raised)
    normal = np.dstack((-slope_across * 0.9, -slope_up * 0.9, np.ones_like(raised)))
    normal /= np.linalg.norm(normal, axis=2)[..., None]
    colour_image = pictured("Black denim", colour, True)
    normal_image = pictured("Black denim relief", normal * 0.5 + 0.5, False)

    dressed = []
    for name in JEANS:
        obj = looks.get("Legs." + name)
        if obj is None or obj.data.get(DONE):
            continue
        mesh = obj.data
        cloth_faces = [face for face in mesh.polygons if face.material_index == 0]
        cloth = np.zeros(len(mesh.vertices), bool)
        uses = {}
        for face in cloth_faces:
            cloth[list(face.vertices)] = True
            for edge in face.edge_keys:
                uses[edge] = uses.get(edge, 0) + 1
        edges = np.array(list(uses))
        torn_or_hemmed = np.zeros(len(mesh.vertices), bool)
        torn_or_hemmed[[i for edge, count in uses.items() if count == 1 for i in edge]] = True
        both_ways = np.concatenate((edges, edges[:, ::-1]))
        count = np.maximum(np.bincount(both_ways[:, 0], minlength=len(mesh.vertices)), 1)[:, None]

        def averaged(values):
            total = np.zeros_like(values)
            np.add.at(total, both_ways[:, 0], values[both_ways[:, 1]])
            return total / count

        keys = mesh.shape_keys.key_blocks
        basis = coordinates(keys["Basis"])
        height = basis[:, 2]
        free = (cloth & ~torn_or_hemmed) * ramp(height, 0.17, 0.23) * ramp(height, 0.95, 0.90)
        for key in keys:
            if key.name not in skins:
                continue
            points = coordinates(key)
            # smoothed and let out again by turns, so that the legs do not shrink
            for _ in range(70):
                for step in (0.55, -0.57):
                    points += (free * step)[:, None] * (averaged(points) - points)
            for index in np.flatnonzero(free > 0):
                near, out, _, _ = skins[key.name].find_nearest(Vector(points[index]))
                gap = (Vector(points[index]) - near).dot(out)
                if gap < CLEARANCE and (Vector(points[index]) - near).length < 0.05:
                    points[index] += np.array(out) * (CLEARANCE - gap)
            key.data.foreach_set("co", np.asarray(points, np.float32).ravel())
        moved = coordinates(keys["Basis"]) - basis
        for key in keys:
            if key.name != "Basis" and key.name not in skins:
                key.data.foreach_set("co", np.asarray(coordinates(key) + moved, np.float32).ravel())
        mesh.vertices.foreach_set("co", np.asarray(basis + moved, np.float32).ravel())

        # the knee bends over a longer stretch, so that no ledge stands out behind it
        groups = [group.name for group in obj.vertex_groups]
        weights = np.zeros((len(mesh.vertices), len(groups)))
        for vertex in mesh.vertices:
            for member in vertex.groups:
                weights[vertex.index, member.group] = member.weight
        bending = cloth * ramp(height, knee - 0.22, knee - 0.12) * ramp(height, knee + 0.22, knee + 0.12)
        for _ in range(160):
            weights += (bending * 0.6)[:, None] * (averaged(weights) - weights)
        for index in np.flatnonzero(bending > 0):
            for number, group_name in enumerate(groups):
                if weights[index, number] > 0.005:
                    obj.vertex_groups[group_name].add([int(index)], float(weights[index, number]), "REPLACE")

        # the picture goes round each leg, easing to going round the whole body over the seat
        basis = basis + moved
        layer = mesh.uv_layers[0].data
        levels = [joint.z for joint in joints]

        def around(point):
            x, y, z = point
            share = float(ramp(np.array(z), 0.76, 0.90))
            middle_x = np.interp(z, levels, [joint.x for joint in joints]) * (1 - share)
            middle_y = np.interp(z, levels, [joint.y for joint in joints]) * (1 - share) - 0.01 * share
            return math.atan2(abs(x) - abs(middle_x), -(y - middle_y)) / (2 * math.pi) + 0.5

        across = {index: around(basis[index]) for index in np.flatnonzero(cloth)}
        for face in cloth_faces:
            at = [across[index] for index in face.vertices]
            is_split = max(at) - min(at) > 0.5
            for loop, index, u in zip(face.loop_indices, face.vertices, at):
                layer[loop].uv = (u + 1 if is_split and u < 0.5 else u, basis[index][2] / 1.2 * 0.9)

        material = mesh.materials[0].copy()
        material.name = f"Legs {name} denim"
        weave_on(material, colour_image, normal_image)
        mesh.materials[0] = material
        mesh.update()
        mesh[DONE] = True
        dressed.append(name)
    return dressed


result = {"dressed": dress_black_jeans()}

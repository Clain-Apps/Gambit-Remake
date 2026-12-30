# Gives the two pairs of black jeans the look of old punk denim: a twill weave, a patchy acid fade, worn
# seams, creases and frayed rips with threads across them. Run in "Gambit fighters.blend" after
# build_fighting_legwear.py and fit_seat.py.
import math
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fighter_parts import coordinates  # noqa: E402
from shape_hips_and_thighs import ramp  # noqa: E402

for module in ("part_building", "jeans_rips"):
    sys.modules.pop(module, None)
from jeans_rips import ARC, RIPS  # noqa: E402

JEANS = ("Chain jeans", "Biker jeans")
DONE = "dressed_as_denim"
SIZE = 2048
V, U = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE
# The left half of the picture goes once round the left leg and the right half round the right one, so that
# each leg has rips of its own. Heights are in metres, degrees are 0 in front and 180 behind.
HEIGHT = V / 0.9 * 1.2
DEGREES = ((U * 2) % 1 - 0.5) * 360
TURN = np.abs(DEGREES)
IS_LEFT = U < 0.5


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
    """The colour of the cloth, how high its surface stands and where it is torn away."""
    round_metres = DEGREES * ARC
    slant = (round_metres + HEIGHT) / 0.0050
    twill = np.sin(slant * 2 * math.pi + (smooth_noise(520, 260, 1) - 0.5) * 2.2)
    # pale weft flecks, the uneven yarn that runs down the leg, and the blotches and specks of an acid wash
    flecks = smooth_noise(1400, 1000, 2) - 0.5
    yarn = smooth_noise(900, 24, 3) - 0.5
    blotches = smooth_noise(22, 14, 4) * 0.55 + smooth_noise(70, 50, 5) * 0.3 + smooth_noise(240, 180, 6) * 0.15
    specks = np.clip((smooth_noise(520, 380, 7) - 0.68) * 5, 0, 1)

    worn = (patch(0, 0.69, 52, 0.14) + patch(180, 0.88, 40, 0.07) * 0.9 + patch(0, 0.52, 46, 0.09)
            + patch(0, 0.24, 70, 0.09) * 0.6 + patch(90, 0.60, 30, 0.22) * 0.4)
    # creases: whiskers from the crotch, folds behind the knee and stacked above the ankle
    crease = np.zeros_like(U)
    for degrees, height, slope, long in ((16, 0.855, -0.0011, 26), (20, 0.825, -0.0006, 28), (18, 0.795, 0.0002, 22),
                                         (180, 0.560, 0.0005, 45), (172, 0.515, -0.0006, 40),
                                         (184, 0.470, 0.0004, 34), (40, 0.215, 0.0007, 60), (-30, 0.180, -0.0006, 70),
                                         (60, 0.150, 0.0005, 70), (-90, 0.245, -0.0005, 50)):
        off = HEIGHT - height - (TURN - degrees) * slope
        crease += np.exp(-(off / 0.0055) ** 2 - ((TURN - degrees) / long) ** 2)

    wash = np.clip((blotches - 0.40) * 2.6, 0, 1) * 0.42 + worn * (0.35 + blotches * 0.9) + crease * 0.35
    colour = np.array((23, 21, 22)) / 255 + np.clip(wash, 0, 1)[..., None] * np.array((54, 45, 38)) / 255
    colour += (specks * (0.25 + worn * 0.6))[..., None] * np.array((60, 52, 44)) / 255
    colour = colour * (1 + twill * 0.09 + flecks * 0.55 + yarn * 0.30)[..., None]
    raised = twill * 0.3 + flecks * 0.6 + yarn * 0.35 - crease * 1.6

    def seam(distance, where, thread=True, wide=0.0042):
        """A felled seam: a ridge worn pale in beads, a shadowed groove and a row of stitches each side."""
        nonlocal raised
        near = where & (np.abs(distance) < 0.011)
        colour[near & (np.abs(distance) < 0.0013)] *= 0.45
        beads = 0.5 + 0.5 * np.sin((HEIGHT + round_metres) / 0.011 * 2 * math.pi) * (0.6 + blotches)
        ridge = near & (np.abs(np.abs(distance) - 0.0036) < 0.0024)
        colour[ridge] *= (1 + beads * 0.45)[ridge][:, None]
        raised = raised + np.where(near, np.exp(-((np.abs(distance) - 0.0035) / 0.002) ** 2) * (1.6 + beads * 1.4), 0)
        if thread:
            stitch = near & (np.abs(np.abs(distance) - wide - 0.0024) < 0.0009) & (((HEIGHT + round_metres) / 0.008) % 1 < 0.68)
            colour[stitch] = np.array((96, 80, 60)) / 255

    seam((TURN - 90) * ARC, HEIGHT < 0.965)
    seam((DEGREES + 90) * ARC, HEIGHT < 0.77, False)
    seam((TURN - 180) * ARC, (HEIGHT > 0.77) & (HEIGHT < 0.955))
    yoke = 0.962 - 0.030 * np.clip((TURN - 100) / 80, 0, 1)
    seam(HEIGHT - yoke, TURN > 92)
    across = (TURN - 141) * ARC
    bottom = 0.826 + np.abs(across) * 0.42
    top = 0.918 - (TURN - 141) * 0.0002
    colour[(np.abs(across) < 0.030) & (HEIGHT > bottom) & (HEIGHT < top)] *= 1.12
    for edge, where in (((np.abs(across) - 0.030), (HEIGHT > bottom - 0.002) & (HEIGHT < top)),
                        (HEIGHT - bottom, np.abs(across) < 0.031), (HEIGHT - top, np.abs(across) < 0.031)):
        seam(edge, where, True, 0.0026)
    mouth = HEIGHT - (0.975 - 0.085 * np.clip((TURN - 20) / 50, 0, 1) ** 1.6)
    seam(mouth, (TURN > 20) & (TURN < 74))
    seam(round_metres - 6 * ARC, (HEIGHT > 0.835) & (HEIGHT < 0.97))
    seam(HEIGHT - 0.135, np.ones_like(U, bool), True, 0.001)

    # the rips: a ragged mouth, pale frayed cloth round it and loose weft threads left across it
    solid = np.ones_like(U)
    ragged = (smooth_noise(420, 500, 8) - 0.5) * 0.55 + (smooth_noise(1100, 1300, 9) - 0.5) * 0.35
    strands = smooth_noise(60, 900, 10)
    fringe = smooth_noise(1500, 260, 11)
    for leg, middle, height, wide, tall in RIPS:
        mine = IS_LEFT if leg == "Left" else ~IS_LEFT
        reach = np.hypot((DEGREES - middle) * ARC / wide, (HEIGHT - height) / tall)
        edge = reach + ragged * 0.7
        frayed = mine & (edge >= 1) & (edge < 1.75)
        amount = np.clip((1.75 - edge) / 0.75, 0, 1) * np.clip(fringe * 2.2 - 0.5, 0, 1)
        colour[frayed] += amount[frayed][:, None] * (np.array((176, 164, 148)) / 255 - colour[frayed]) * 0.85
        hole = mine & (edge < 1)
        thread = hole & (strands > 0.80 - np.clip((reach - 0.65) * 0.6, 0, 0.3))
        colour[thread] = np.array((168, 158, 144)) / 255 * (0.65 + fringe[thread] * 0.6)[:, None]
        solid[hole & ~thread] = 0
        raised[frayed] += amount[frayed] * 2.5
    return np.clip(colour, 0, 1), raised, solid


def pictured(name, pixels, is_colour, solid=None):
    old = bpy.data.images.get(name)
    if old:
        bpy.data.images.remove(old)
    image = bpy.data.images.new(name, SIZE, SIZE, alpha=True)
    if not is_colour:
        image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((SIZE, SIZE, 4), np.float32)
    rgba[..., :3] = pixels
    if solid is not None:
        rgba[..., 3] = solid
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image


def weave_on(material, colour, normal):
    tree = material.node_tree
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    texture = next(node for node in tree.nodes if node.type == "TEX_IMAGE")
    texture.image = colour
    shader.inputs["Roughness"].default_value = 0.93
    shader.inputs["Specular IOR Level"].default_value = 0.12
    relief = tree.nodes.new("ShaderNodeTexImage")
    relief.image = normal
    bent = tree.nodes.new("ShaderNodeNormalMap")
    bent.inputs["Strength"].default_value = 1.0
    tree.links.new(relief.outputs["Color"], bent.inputs["Color"])
    tree.links.new(bent.outputs["Normal"], shader.inputs["Normal"])
    tree.links.new(texture.outputs["Alpha"], shader.inputs["Alpha"])


def dress_black_jeans():
    collection = bpy.data.collections["Game fighter"]
    rig = collection.objects["FighterRig"]
    looks = bpy.data.collections["Fighter looks"].objects
    joints = [rig.data.bones["mixamorig:Left" + name].head_local for name in ("Foot", "Leg", "UpLeg")]
    knee = joints[1].z

    colour, raised, solid = denim()
    slope_up, slope_across = np.gradient(raised)
    normal = np.dstack((-slope_across * 0.9, -slope_up * 0.9, np.ones_like(raised)))
    normal /= np.linalg.norm(normal, axis=2)[..., None]
    colour_image = pictured("Black denim", colour, True, solid)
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
        both_ways = np.concatenate((edges, edges[:, ::-1]))
        count = np.maximum(np.bincount(both_ways[:, 0], minlength=len(mesh.vertices)), 1)[:, None]

        def averaged(values):
            total = np.zeros_like(values)
            np.add.at(total, both_ways[:, 0], values[both_ways[:, 1]])
            return total / count

        basis = coordinates(mesh.shape_keys.key_blocks["Basis"])
        height = basis[:, 2]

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
            half = 0.0 if basis[list(face.vertices), 0].mean() >= 0 else 0.5
            for loop, index, u in zip(face.loop_indices, face.vertices, at):
                layer[loop].uv = ((u + 1 if is_split and u < 0.5 else u) / 2 + half, basis[index][2] / 1.2 * 0.9)

        material = mesh.materials[0].copy()
        material.name = f"Legs {name} denim"
        weave_on(material, colour_image, normal_image)
        mesh.materials[0] = material
        mesh.update()
        mesh[DONE] = True
        dressed.append(name)
    return dressed


result = {"dressed": dress_black_jeans()}

# Builds the hairstyles and beards of the user's Asian and Black face pictures (reference/faces in the art
# repository). Each goes into the "Fighter looks" collection for the Gambit panel, and the bald scalp into the
# "scalps" folder. Run in "Gambit fighters.blend" after build_hair.py; running it again rebuilds them all.
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
for module in ("part_building", "hair_cards", "fighter_parts", "skin_painting"):
    sys.modules.pop(module, None)
from hair_cards import (  # noqa: E402
    LIPS_HIGH, beard_area, card, card_picture, growing, guided_line, put_hanging, put_on_face, put_on_head,
    scalp_roots, undercoat,
)
from part_building import (  # noqa: E402
    HEAD, MIDDLE, TOP, Shape, grain, joined_to, material_from, plain, skin_shell, skin_under, stubble, surface, swept_line,
)
from skin_painting import blurred, paint_layer, points, save  # noqa: E402

random = np.random.default_rng(211)


def turn_of(place):
    """Degrees round the head from the middle of the face."""
    out = place - MIDDLE
    return abs(math.degrees(math.atan2(out[0], -out[1])))


def pitch_of(place):
    """Degrees over the top of the head: under nothing at the front, over it at the back."""
    return math.degrees(math.atan2(place[1] - MIDDLE[1], place[2] - MIDDLE[2]))


def hairline(place):
    """The height the hair grows down to all round a full head of it."""
    return TOP - np.interp(turn_of(place), (0, 40, 65, 85, 100, 125, 150, 180),
                           (0.040, 0.036, 0.055, 0.080, 0.072, 0.108, 0.132, 0.138))


def top_strip(place):
    """The same with high shaved sides, so that only the top and the back keep their length."""
    return TOP - np.interp(turn_of(place), (0, 35, 55, 68, 82, 100, 125, 150, 180),
                           (0.040, 0.036, 0.050, 0.070, 0.050, 0.052, 0.090, 0.120, 0.128))


def outside(turn, height, off):
    """A place that far off the head, at a height and an angle round it from the face, in radians."""
    way = Vector((math.sin(turn), -math.cos(turn), 0.0))
    middle = Vector((0.0, float(MIDDLE[1]), height))
    hit = surface.ray_cast(middle + way * 0.4, -way)[0]
    reach = (hit - middle).length if hit else 0.05
    return np.array(middle + way * (reach + off))


def draped(root, side, drop_to, off=0.007, flare=0.012, wave=0.006, stations=8):
    """A lock that runs from its root over the side or back of the head and hangs down to a height."""
    # hair from the front goes round to the side it is combed to, never across the face
    turn = math.radians(max(turn_of(root), random.uniform(78, 105))) * side
    phase = random.random() * 6.3
    path = [root]
    for height in (TOP - 0.055, TOP - 0.115):
        if drop_to < height < root[2] - 0.01:
            path.append(outside(turn, height, off))
    last = outside(turn, max(drop_to, 1.55), off + flare)
    last[2] = drop_to
    middle = (path[-1] + last) / 2 + np.array((math.sin(phase) * wave, math.cos(phase) * wave, 0))
    if drop_to < 1.55:
        # below the jaw the hair lies behind the neck rather than against it
        last[1] = max(last[1], MIDDLE[1] + 0.01 + (turn_of(root) > 130) * 0.06)
    return guided_line((*path, middle, last), stations)


def rope(shape, line, radius, around=5, bumps=0.22, pitch=1.9, column=None):
    """A lock or braid: a tube along the line, swelling and pinching as twisted hair does."""
    line = [np.asarray(p, float) for p in line]
    rows, side = [], None
    for station, centre in enumerate(line):
        along = line[min(station + 1, len(line) - 1)] - line[max(station - 1, 0)]
        along /= np.linalg.norm(along) or 1
        if side is None:
            side = np.cross(along, (0.31, 0.45, 0.83))
        side = side - along * (side @ along)
        side /= np.linalg.norm(side) or 1
        other = np.cross(along, side)
        share = station / (len(line) - 1)
        wide = radius * (1 + bumps * math.sin(station * pitch * math.pi)) * (1 - 0.45 * share ** 3) * min(1.0, 0.5 + station * 0.2)
        rows.append([centre + (side * math.cos(t) + other * math.sin(t)) * wide
                     for t in np.arange(around + 1) / around * 2 * math.pi])
    shape.grid(rows, closed=False, uv=lambda i, j: (j / around, i / (len(line) - 1)))


def rope_picture(tip_from, size=256):
    """Twisted strands: dark at the root, and past tip_from (a share of the length) pale for the dye."""
    across, up = np.meshgrid(np.arange(size) / size, np.arange(size) / size)
    twist = 0.62 + 0.38 * np.abs(np.sin((across * 3 + up * 11) * math.pi))
    fine = 0.7 + grain(size, 96, 31) * 0.6
    shade = 0.03 + np.clip((up - tip_from) / 0.22, 0, 1) * 0.85
    pixels = np.ones((size, size, 3), np.float32)
    pixels[...] = (shade * twist * fine)[..., None]
    return pixels


def strands(name, tip_from, seed, roughness=0.62):
    """The picture of loose hair, black at the root and pale past tip_from for the dye."""
    def shade(height, column):
        start = tip_from + column * 0.03
        return 0.03 + np.clip((height - start) / 0.22, 0, 1) * 0.85 + (column == 3) * 0.012

    return material_from(name, card_picture(shade, seed), roughness, tint=True)


def add_stubble(obj, line):
    cap, material = stubble(line)
    joined_to(obj, cap, material, {"Head": 1.0}, is_mapped=True)


# ---------- hairstyles


def curtains():
    """Straight, parted in the middle and down to the shoulders, pale over its ends."""
    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > hairline(p) + 0.004, 330, random):
        side = 1 if root[0] >= 0 else -1
        drop = random.uniform(1.475, 1.545) - (turn_of(root) > 120) * 0.035
        line = draped(root, side, drop, off=random.uniform(0.004, 0.012), flare=random.uniform(0.0, 0.016))
        out = root - MIDDLE
        card(shape, line, out / np.linalg.norm(out), 0.024, int(random.integers(4)), 0.55)
    obj = put_hanging("Hair.Curtains", shape, strands("Hair Curtains", 0.55, 41))
    add_stubble(obj, hairline)


def tied_back_locs():
    """Long locs swept back off the forehead, gathered behind the head and falling from there."""
    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > hairline(p) + 0.004, 110, random):
        jitter = random.normal(0, 0.010, 3)
        side = 1 if root[0] >= 0 else -1
        turn = math.radians(random.uniform(118, 180)) * side
        gathered = outside(turn, TOP - random.uniform(0.050, 0.095), random.uniform(0.008, 0.028))
        over = outside(math.radians(max(60, turn_of(root))) * side, min(TOP - 0.02, root[2]), 0.012)
        fall = outside(turn, 1.57, random.uniform(0.020, 0.050))
        end = fall + np.array((random.normal(0, 0.035) + side * 0.015, random.uniform(0.0, 0.03),
                               -random.uniform(0.07, 0.17)))
        path = (root, over + jitter * 0.4, gathered, fall + jitter, end)
        if root[1] > MIDDLE[1] + 0.02:
            path = (root, gathered, fall + jitter, end)
        rope(shape, guided_line(path, 11, 0.007), random.uniform(0.0064, 0.0082))
    obj = put_hanging("Hair.Tied-back locs", shape, material_from("Hair Locs", rope_picture(0.66), 0.8, tint=True))
    add_stubble(obj, hairline)


def band_height(turn):
    """The middle of the bandana: low on the forehead, falling away towards the nape."""
    return TOP - np.interp(abs(math.degrees(turn)), (0, 60, 100, 140, 180), (0.047, 0.052, 0.062, 0.084, 0.092))


def bandana_cloth(size=256):
    fold = 0.75 + 0.25 * np.sin(np.linspace(0, 5 * math.pi, size) ** 1.0)[:, None]
    mottle = grain(size, 14, 51)
    pattern = (grain(size, 40, 52) > 0.62) * 0.45
    tone = (0.55 + mottle * 0.7 - pattern) * fold * (0.85 + grain(size, 128, 53) * 0.3)
    return np.array((0.20, 0.17, 0.12)) * tone[..., None]


def bandana_locs():
    """A tied cloth round the forehead with long locs coming out above and behind it."""
    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > max(hairline(p), band_height(math.radians(turn_of(p))) + 0.012),
                            100, random):
        side = 1 if root[0] >= 0 else -1
        drop = random.uniform(1.43, 1.55)
        turn = math.radians(max(turn_of(root), random.uniform(100, 175))) * side
        lift = random.uniform(0.010, 0.028)
        crown = outside(turn, TOP - 0.035, lift + 0.006)
        over_band = outside(turn, band_height(turn) - 0.012, lift + 0.008)
        low = outside(turn, 1.56, random.uniform(0.018, 0.045))
        end = low + np.array((random.normal(0, 0.03), random.uniform(0, 0.03), drop - 1.56))
        rope(shape, guided_line((root, crown, over_band, low, end), 11, 0.008), random.uniform(0.0064, 0.0082))
    obj = put_hanging("Hair.Bandana locs", shape, material_from("Hair Locs", rope_picture(0.3), 0.8, tint=True))
    band = Shape()
    turns = np.linspace(-math.pi, math.pi, 41)
    rows = [[outside(t, band_height(t) + rise, off) for t in turns]
            for rise, off in ((-0.019, 0.003), (-0.009, 0.0075), (0.004, 0.006), (0.019, 0.003))]
    band.grid(rows, closed=False, uv=lambda i, j: (j / 40 * 3, i / 3))
    joined_to(obj, band, material_from("Bandana", bandana_cloth(), 0.9), {"Head": 1.0}, is_mapped=True)
    add_stubble(obj, hairline)


def swept_undercut():
    """Shaved sides, with a long tousled top brushed up and back."""
    def on_top(place):
        return abs(place[0]) < 0.056 and place[2] > top_strip(place) and pitch_of(place) < 95

    shape = Shape()
    for root in scalp_roots(on_top, 260, random):
        pitch = pitch_of(root)
        is_front = pitch < -30
        way = (random.normal(0, 0.3) + root[0] * 5, 0.55 + random.normal(0, 0.2), 0.95 if is_front else 0.45)
        length = random.uniform(0.060, 0.095) if is_front else random.uniform(0.038, 0.062)
        line, out = swept_line(root, way, length, 0.026 if is_front else 0.014, 0.35, random, 6)
        card(shape, line, out, 0.019, int(random.integers(4)), 0.85)
    obj = put_on_head("Hair.Swept undercut", shape, strands("Hair Undercut", 0.36, 43))
    add_stubble(obj, top_strip)


def braid(shape, spine, radius):
    """Three strands plaited along a line."""
    for strand in range(3):
        phase = strand * 2 * math.pi / 3
        line = [point + np.array((math.sin(i * 0.95 + phase) * radius * 1.05,
                                  math.sin((i * 0.95 + phase) * 2) * radius * 0.45, 0.0)) * (1 - 0.4 * i / len(spine))
                for i, point in enumerate(spine)]
        rope(shape, line, radius, 6, 0.1, 0.4)


def cornrows(shape):
    """Rows braided flat to the scalp from the forehead back to the nape. Returns where they meet."""
    nape = outside(math.pi, TOP - 0.118, 0.010)
    for turn_degrees, across in ((-90, -0.074), (-70, -0.061), (-48, -0.045), (-24, -0.024), (0, 0.0), (24, 0.024),
                                 (48, 0.045), (70, 0.061), (90, 0.074)):
        turn = math.radians(turn_degrees)
        front = outside(turn, max(hairline(outside(turn, TOP - 0.05, 0.0)) + 0.008, TOP - 0.07), 0.002)
        path = [front]
        for pitch, narrow in ((-20, 0.95), (12, 0.9), (45, 0.75), (80, 0.55)):
            angle = math.radians(pitch)
            aim = Vector((across * narrow * 1.6, MIDDLE[1] + math.sin(angle) * 0.2, MIDDLE[2] + math.cos(angle) * 0.2))
            start = Vector((across * narrow * 0.5, float(MIDDLE[1]), float(MIDDLE[2])))
            hit = surface.ray_cast(start, (aim - start).normalized())[0]
            if hit and pitch_of(front) < pitch - 8:
                path.append(np.array(hit + (hit - start).normalized() * 0.003))
        path.append(nape + np.array((across * 0.2, 0.0, 0.004)))
        rope(shape, guided_line(path, 22, 0.004), 0.0074, 5, 0.3, 0.5)
    return nape


def cornrow_braid():
    """Cornrows joined into one braid down the back."""
    shape = Shape()
    nape = cornrows(shape)
    spine = guided_line((nape, outside(math.pi, 1.54, 0.022), np.array((0.012, 0.095, 1.47)),
                         np.array((0.02, 0.135, 1.36))), 26, 0.014)
    braid(shape, spine, 0.0092)
    obj = put_hanging("Hair.Cornrow braid", shape, material_from("Hair Cornrows", rope_picture(0.75), 0.6, tint=True))
    add_stubble(obj, hairline)


def shaved_side(place):
    return place[0] > 0.028 + 0.008 * math.sin(place[1] * 60)


def soften(material):
    """Blends a material by its picture instead of cutting it out: stubble is a shade on the skin."""
    tree = material.node_tree
    texture = next(node for node in tree.nodes if node.type == "TEX_IMAGE")
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    tree.links.new(texture.outputs["Alpha"], shader.inputs["Alpha"])
    tree.nodes.remove(next(node for node in tree.nodes if node.type == "MATH"))
    material.surface_render_method = "BLENDED"


def scalp_uv(place):
    """Lays a picture over the head from the crown down."""
    out = (place - MIDDLE) / np.linalg.norm(place - MIDDLE)
    from_top = math.acos(np.clip(out[2], -1, 1)) / math.pi
    turn = math.atan2(out[1], out[0])
    return 0.5 + math.cos(turn) * from_top * 0.7, 0.5 + math.sin(turn) * from_top * 0.7


def side_stubble_picture(size=1024):
    """Dense short hair that takes the whole of the dye."""
    speckle = grain(size, 512, 61) * 0.7 + grain(size, 260, 62) * 0.3
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = (0.15 + grain(size, 230, 63) * 0.85 * (0.5 + grain(size, 40, 64)))[..., None]
    pixels[..., 3] = np.clip((speckle - 0.30) * 4.0, 0, 0.9)
    return pixels


def roots_under(obj):
    """A solid layer of roots under the long strands, so that no scalp shows where they part."""
    cap = skin_shell(lambda p: not shaved_side(p) and p[2] > hairline(p) + 0.006, 1, lambda place: 0.0022,
                     lambda place: (0.5 + place[0] * 4, 0.05 + (place[1] + 0.12) * 0.9))
    solid = obj.data.materials[0].copy()
    solid.name = "Hair Long sweep roots"
    tree = solid.node_tree
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    for link in list(shader.inputs["Alpha"].links):
        tree.links.remove(link)
    joined_to(obj, cap, solid, {"Head": 1.0}, is_mapped=True)


def temple_locks():
    """Locks over the temple, between the front thrown across the face and the hair falling down the side."""
    shape = Shape()
    chance = np.random.default_rng(5)
    for _ in range(46):
        turn = -math.radians(chance.uniform(42, 92))
        top = outside(turn * 0.8, TOP - chance.uniform(0.014, 0.030), 0.006)
        brow = outside(turn, TOP - chance.uniform(0.050, 0.064), chance.uniform(0.006, 0.010))
        cheek = outside(turn * 1.08, TOP - chance.uniform(0.105, 0.125), chance.uniform(0.008, 0.014))
        end = cheek + np.array((chance.normal(0, 0.008), chance.uniform(0.0, 0.016), -chance.uniform(0.03, 0.09)))
        out = brow - MIDDLE
        card(shape, guided_line((top, brow, cheek, end), 9, 0.005), out / np.linalg.norm(out), 0.020,
             int(chance.integers(4)), 0.75)
    return shape


def long_side_sweep():
    """One side shaved and dyed, the rest long and black, thrown over to the other side and past the eye."""
    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > hairline(p) + 0.004 and not shaved_side(p), 300, random):
        out = root - MIDDLE
        out = out / np.linalg.norm(out)
        if pitch_of(root) < 5 and root[2] > TOP - 0.06:
            # the long front: up over the forehead, across the right brow and down by the cheek
            reach = random.random()
            crest = np.array((root[0] * 0.5 - 0.022, root[1] - 0.008, TOP + random.uniform(-0.006, 0.008)))
            brow = outside(-math.radians(random.uniform(8, 48)), TOP - 0.036 - reach * 0.034, random.uniform(0.006, 0.012))
            cheek = outside(-math.radians(random.uniform(62, 95)), 1.60 - reach * 0.02, 0.012 + reach * 0.012)
            end = cheek + np.array((random.normal(0, 0.012), random.uniform(0.0, 0.02), -random.uniform(0.05, 0.13)))
            card(shape, guided_line((root, crest, brow, cheek, end), 9, 0.006), np.array((-0.4, -0.85, 0.35)),
                 0.021, int(random.integers(4)), 0.75)
        else:
            drop = random.uniform(1.46, 1.55)
            line = draped(root, -1, drop, off=random.uniform(0.005, 0.016), flare=random.uniform(0.0, 0.020),
                          wave=0.012)
            if root[0] > -0.01 and pitch_of(root) > 25:
                line = draped(root, -1 if random.random() < 0.6 else 1, drop, wave=0.012)
                if line[-1][0] > 0:
                    continue
            card(shape, line, out, 0.022, int(random.integers(4)), 0.65)
    obj = put_hanging("Hair.Long side sweep", shape, strands("Hair Long sweep", 2.0, 47, 0.62))
    cap = skin_shell(lambda p: shaved_side(p) and p[2] > hairline(p)
                     and not (p[2] < TOP - 0.07 and abs(p[0]) > 0.079), 1, lambda place: 0.0009, scalp_uv)
    dyed = material_from("Side stubble", side_stubble_picture(), 0.75, tint=True)
    soften(dyed)
    joined_to(obj, cap, dyed, {"Head": 1.0}, is_mapped=True)
    roots_under(obj)
    joined_to(obj, temple_locks(), obj.data.materials[0], {"Head": 1.0}, is_mapped=True)


# ---------- the second set of pictures


def shaved_top(half_wide, back=95):
    """A strip along the top of the head, between shaved sides."""
    return lambda p: abs(p[0]) < half_wide and p[2] > top_strip(p) and pitch_of(p) < back


def striped_curls():
    """A high crop of small tight curls, taking the dye all over, with lines shaved dark into the sides."""
    shape = Shape()
    for root in scalp_roots(shaved_top(0.052, 100), 330, random):
        spot, out = skin_under(root)
        side = np.cross(out, (0.0, 1.0, 0.0))
        side /= np.linalg.norm(side) or 1
        other = np.cross(out, side)
        phase, height = random.random() * 6.3, random.uniform(0.012, 0.030) * (1 - max(0, pitch_of(root)) / 220)
        line = [spot + out * (0.002 + height * s) + (side * math.cos(phase + s * 8) + other * math.sin(phase + s * 8))
                * 0.0065 for s in np.linspace(0, 1, 7)]
        rope(shape, line, 0.0034, 3, 0.2, 0.9)
    obj = put_on_head("Hair.Striped curls", shape, material_from("Hair Curls", rope_picture(-0.4), 0.8, tint=True))
    add_stubble(obj, top_strip)
    stripes = Shape()
    for side in (1, -1):
        for number in range(3):
            turns = np.linspace(math.radians(52), math.radians(150), 22) * side
            heights = TOP - 0.052 - number * 0.017 - np.linspace(0, 1, 22) ** 2 * 0.030
            stripes.grid([[outside(t, h + rise, 0.0014) for t, h in zip(turns, heights)] for rise in (-0.0032, 0.0032)],
                         closed=False)
    joined_to(obj, stripes, material_from("Shaved lines", np.full((8, 8, 3), 0.008, np.float32), 0.9), {"Head": 1.0})


def over_head(start, end, stations, lift):
    """A line combed over the head from one place to another, standing lift(share of the way) off the skin."""
    first, last = (np.array(place, float) - MIDDLE for place in (start, end))
    first, last = first / np.linalg.norm(first), last / np.linalg.norm(last)
    line = []
    for share in np.linspace(0, 1, stations):
        way = first * (1 - share) + last * share
        way = Vector(way / np.linalg.norm(way))
        hit, normal, _, _ = surface.ray_cast(Vector(MIDDLE) + way * 0.4, -way)
        line.append(np.array(hit) + np.array(normal) * lift(share))
    return line


def round_off(obj, materials, share=0.68):
    """Lights the loose hair mostly as one rounded head of it. What is left of the flat strips it is made of
    keeps one lock apart from the next."""
    mesh = obj.data
    normals = [vertex.normal.copy() for vertex in mesh.vertices]
    for polygon in mesh.polygons:
        if mesh.materials[polygon.material_index].name in materials:
            for index in polygon.vertices:
                out = (mesh.vertices[index].co - Vector(MIDDLE)).normalized()
                own = mesh.vertices[index].normal
                # a strip may face either way
                own = own if own.dot(out) > 0 else -own
                normals[index] = own.lerp(out, share).normalized()
    mesh.normals_split_custom_set_from_vertices(normals)


def long_braid():
    """Straight black hair over shaved sides, combed forward into a choppy fringe and back into one long plait."""
    start = outside(math.pi, TOP - 0.078, 0.010)
    # where the hair starts above the brow
    forehead = TOP - 0.040

    def has_length(place):
        return abs(place[0]) < 0.066 and place[2] > top_strip(place) and pitch_of(place) < 112

    def lay(root, end, off, rise, width, taper, stations=8, body=0.004):
        # body is how full the lock stands between its root and its tip
        # each lies low at its root and over the next at its tip, so that they overlap one way, like thatch
        # flat at the temples, where a standing lock would show its underside over the shaved side
        full = max(0.15, 1 - (abs(root[0]) / 0.062) ** 4)
        line = over_head(root, end, stations,
                         lambda s: 0.002 + off * s + full * (body * math.sin(s * math.pi) + rise * s ** 3))
        out = line[len(line) // 2] - MIDDLE
        card(shape, line, out / np.linalg.norm(out), width, int(random.integers(4)), taper)

    shape = Shape()
    for root in scalp_roots(has_length, 230, random):
        x, pitch = root[0], pitch_of(root)
        off = random.uniform(0.005, 0.007)
        if pitch < 8:
            # the fringe: forward and a little to one side, ending in points at different heights
            tip = outside(math.atan2(x, 0.07) + random.normal(0, 0.10) + 0.12,
                          forehead + random.uniform(-0.052, -0.012), 0.0)
            lay(root, tip, off, random.uniform(0.002, 0.010), 0.024, 0.75, body=random.uniform(0.007, 0.012))
        else:
            gathered = start + np.array((x * 0.12 + random.normal(0, 0.004), 0.0, random.normal(0, 0.006)))
            lay(root, gathered, off, 0.0, 0.022, 0.55, 10)
    # more of the fringe, so that it falls in thick pieces rather than in strings
    for root in scalp_roots(lambda p: has_length(p) and pitch_of(p) < 20, 80, random):
        tip = outside(math.atan2(root[0], 0.07) + random.normal(0, 0.08) + 0.12,
                      forehead + random.uniform(-0.038, -0.004), 0.0)
        lay(root, tip, 0.008, random.uniform(0.002, 0.008), 0.020, 0.85, body=random.uniform(0.009, 0.014))
    # short ends lifting off the crown, so that the outline is not a smooth cap
    for root in scalp_roots(lambda p: has_length(p) and -15 < pitch_of(p) < 45, 26, random):
        forward = root + np.array((random.normal(0, 0.012) + root[0] * 0.25, -0.042, -0.004))
        lay(root, forward, 0.008, random.uniform(0.006, 0.014), 0.012, 0.95, 6)

    plait = Shape()
    spine = guided_line((start, outside(math.pi, 1.57, 0.022), np.array((0.0, 0.090, 1.47)),
                         np.array((0.0, 0.140, 1.35)), np.array((0.0, 0.155, 1.25))), 40, 0.016)
    braid(plait, spine, 0.0105)
    obj = put_hanging("Hair.Long braid", plait, material_from("Hair Plait", rope_picture(2.0), 0.55, tint=True))
    # the tie at the end of the plait and the loose tuft under it
    end, along = spine[-1], spine[-1] - spine[-3]
    along /= np.linalg.norm(along)
    tie = Shape()
    rope(tie, [end + along * step for step in (-0.007, 0.0, 0.007)], 0.0085, 8, 0.0, 0.0)
    joined_to(obj, tie, material_from("Braid tie", plain((44, 34, 34), 0.3, 66, 64), 0.7), is_mapped=True)
    tuft = Shape()
    for turn in np.linspace(0, 2 * math.pi, 10, endpoint=False):
        across = np.array((math.cos(turn), math.sin(turn) * 0.6, 0.0))
        card(tuft, [end + along * 0.004 + across * 0.004,
                    end + along * 0.028 + across * 0.011,
                    end + along * random.uniform(0.050, 0.064) + across * 0.012],
             across, 0.012, int(random.integers(4)), 0.9)
    # fine strands, some catching more light than others, with little shine so that black stays black
    picture = card_picture(lambda height, column: 0.016 + column * 0.022 + height * 0.012, 53, strands=34)
    loose = material_from("Hair Braid top", picture, 0.55, tint=True)
    loose.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.3
    joined_to(obj, tuft, loose, is_mapped=True)
    joined_to(obj, shape, loose, {"Head": 1.0}, is_mapped=True)
    # the hair's own shade on the scalp, so that no skin shows between the strands
    under = skin_shell(lambda p: has_length(p) and p[2] > max(hairline(p), top_strip(p) + 0.004), 1,
                       lambda place: 0.0014, scalp_uv)
    dyed = material_from("Braid under", np.repeat(grain(512, 200, 54)[..., None] * 0.02 + 0.012, 3, 2), 0.8, tint=True)
    dyed.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.1
    joined_to(obj, under, dyed, {"Head": 1.0}, is_mapped=True)
    add_stubble(obj, top_strip)
    round_off(obj, {"Hair Braid top", "Braid under"})


def short_twists():
    """Thick short twists standing and falling forward over shaved sides."""
    shape = Shape()
    for root in scalp_roots(shaved_top(0.056, 110), 90, random):
        spot, out = skin_under(root)
        way = np.array((root[0] * 5 + random.normal(0, 0.25), -0.75 if pitch_of(root) < 0 else 0.6, 0.15))
        length = random.uniform(0.042, 0.066)
        middle = spot + (out * 0.55 + way * 0.45) * length * 0.6
        tip = middle + way * length * 0.65 + np.array((random.normal(0, 0.008), 0.0, -0.016))
        rope(shape, guided_line((spot, middle, tip), 7, 0.006), random.uniform(0.0064, 0.0080), 5, 0.16, 0.9)
    obj = put_on_head("Hair.Short twists", shape, material_from("Hair Twists", rope_picture(0.8), 0.85, tint=True))
    add_stubble(obj, top_strip)


def warrior_knot():
    """Drawn back tight into a small knot on the crown, with loose lengths down the back."""
    knot = outside(math.pi, TOP - 0.022, 0.024)
    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > hairline(p) + 0.001, 440, random):
        side = 1 if root[0] >= 0 else -1
        over = outside(math.radians(max(8, turn_of(root))) * side, min(TOP - 0.012, max(root[2], knot[2] - 0.03)), 0.005)
        line = guided_line((root, over, knot + random.normal(0, 0.004, 3)), 7, 0.003)
        card(shape, line, (root - MIDDLE) / np.linalg.norm(root - MIDDLE), 0.026, int(random.integers(4)), 0.2)
    for _ in range(46):
        turn = random.uniform(0, 6.3)
        loop = [knot + np.array((math.cos(turn) * 0.028 * math.sin(s), math.sin(turn) * 0.028 * math.sin(s),
                                 -0.004 + 0.042 * (1 - math.cos(s)) / 2)) for s in np.linspace(0.3, 2.9, 6)]
        card(shape, loop, np.array((math.cos(turn), math.sin(turn), 0.4)), 0.016, int(random.integers(4)), 0.3)
    for _ in range(70):
        x = random.uniform(-0.055, 0.055)
        low = np.array((x * 1.3, random.uniform(0.085, 0.12), random.uniform(1.42, 1.52)))
        mid = outside(math.pi - x * 9, 1.60, random.uniform(0.012, 0.030))
        card(shape, guided_line((knot, mid, low), 8), np.array((x * 6, 1.0, 0.2)), 0.015, int(random.integers(4)), 0.75)
    obj = put_hanging("Hair.Warrior knot", shape, strands("Hair Knot", 2.0, 59, 0.75))
    add_stubble(obj, hairline)


def top_knot():
    """Straight black hair drawn tight up to a small knot on the crown, with a few strands left loose."""
    knot = outside(math.pi, TOP - 0.016, 0.022)
    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > hairline(p) + 0.002, 900, random):
        side = 1 if root[0] >= 0 else -1
        over = outside(math.radians(max(6, turn_of(root))) * side, min(TOP - 0.010, max(root[2], knot[2] - 0.028)), 0.005)
        line = guided_line((root, over, knot + random.normal(0, 0.003, 3)), 9, 0.0025)
        out = line[4] - MIDDLE
        card(shape, line[::-1], out / np.linalg.norm(out), 0.012, int(random.integers(4)), 0.7)
    # the knot: hair wound round and round itself, drawn in at its foot and closed over at the top
    for turn in range(110):
        start, level = turn * 2.4, random.uniform(0.0, 1.0)
        height = -0.004 + 0.040 * level
        wide = (0.008 + 0.017 * math.sin(math.pi * min(0.12 + level * 0.86, 1)) ** 0.6) * (1 + 0.16 * math.sin(start * 1.7)) + random.uniform(-0.002, 0.004)
        loop = [knot + np.array((math.cos(start + s) * wide, math.sin(start + s) * wide, height + s * 0.0022))
                for s in np.linspace(0, 2.6, 8)]
        outward = np.array((math.cos(start + 1.3), math.sin(start + 1.3), (level - 0.5) * 1.6))
        card(shape, loop, outward, 0.014, int(random.integers(4)), 0.2)
    for turn in np.linspace(0, 2 * math.pi, 36, endpoint=False):
        loop = [knot + np.array((math.cos(turn) * 0.022 * math.sin(s), math.sin(turn) * 0.022 * math.sin(s),
                                 0.020 + 0.020 * math.cos(s))) for s in np.linspace(0.05, 1.7, 6)]
        card(shape, loop, np.array((math.cos(turn), math.sin(turn), 1.0)), 0.013, int(random.integers(4)), 0.1)
    # a few strands fallen from the temples and the nape
    for side in (1, -1):
        for turn, low, wide in ((58, 1.575, 0.006), (66, 1.60, 0.005), (74, 1.555, 0.004), (150, 1.53, 0.005),
                                (165, 1.545, 0.004)):
            root = outside(math.radians(turn) * side, hairline(outside(math.radians(turn) * side, 1.68, 0)) + 0.012, 0.003)
            middle = outside(math.radians(turn + 6) * side, (root[2] + low) / 2, 0.010)
            end = outside(math.radians(turn + 2) * side, max(low, 1.56), 0.008)
            end[2] = low
            card(shape, guided_line((root, middle, end), 8), np.array((side, -0.4, 0.2)), wide,
                 int(random.integers(4)), 0.8)
    obj = put_hanging("Hair.Top knot", shape, strands("Hair Top knot", 2.0, 67, 0.82))
    obj.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.12
    under = skin_shell(lambda p: p[2] > hairline(p) + 0.011, 1, lambda place: 0.0012, scalp_uv)
    dark = material_from("Top knot under", np.repeat(grain(512, 200, 68)[..., None] * 0.02 + 0.012, 3, 2), 0.8, tint=True)
    dark.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.1
    joined_to(obj, under, dark, {"Head": 1.0}, is_mapped=True)
    add_stubble(obj, hairline)
    round_off(obj, {"Hair Top knot", "Top knot under"})


def streaked_crop():
    """A tousled black crop over shaved sides: tapered locks swept out from a whorl on the crown, a ragged
    fringe to the middle of the forehead, and a long strand down each side of the face that takes the dye."""
    random = np.random.default_rng(317)

    def on_top(place):
        return place[2] > max(hairline(place), np.interp(turn_of(place), (0, 45, 62, 90, 125, 150, 180),
                                                          (TOP - 0.042, TOP - 0.038, TOP - 0.045, TOP - 0.048,
                                                           TOP - 0.066, TOP - 0.125, TOP - 0.135)))

    shape = Shape()

    def lock(path, out, width, cards, spread):
        """Several narrow cards that part at the root and close to a point at the tip."""
        for _ in range(cards):
            apart = random.normal(0, spread, 3)
            line = guided_line([place + apart * (1 - 0.75 * share) + random.normal(0, 0.0012, 3) * share
                                for place, share in zip(path, np.linspace(0, 1, len(path)))], 8, 0.0025)
            facing = out + random.normal(0, 0.35, 3)
            card(shape, line, facing / np.linalg.norm(facing), width * random.uniform(0.7, 1.25),
                 int(random.integers(4)), 0.9)

    whorl = np.array((0.012, float(MIDDLE[1]) + 0.035, TOP))
    for root in scalp_roots(on_top, 150, random):
        spot, out = skin_under(root)
        away = spot - whorl + np.array((random.normal(0, 0.012), -0.022, 0.0))
        away -= out * (away @ out)
        away /= np.linalg.norm(away) or 1
        turn = turn_of(root)
        if turn > 125:
            length, lift, flick = random.uniform(0.026, 0.042), 0.006, random.uniform(0.0, 0.006)
            way = away + np.array((0.0, 0.0, -0.6))
        elif turn > 58 and root[2] < TOP - 0.022:
            # over the edge of the shaved side, kicking out from the head
            length, lift, flick = random.uniform(0.030, 0.046), 0.009, random.uniform(0.008, 0.018)
            way = away + np.array((0.0, 0.15, -0.35))
        else:
            length, lift, flick = random.uniform(0.042, 0.066), random.uniform(0.009, 0.019), random.uniform(0.0, 0.012)
            way = away + random.normal(0, 0.25, 3)
        way /= np.linalg.norm(way)
        bend = np.cross(out, way) * random.normal(0, 0.008)
        middle = spot + way * length * 0.45 + out * lift + bend
        late = spot + way * length * 0.8 + out * (lift + flick * 0.3) + bend * 0.6
        tip = spot + way * length + out * (lift * 0.35 + flick) - np.array((0.0, 0.0, 0.016))
        lock((spot, middle, late, tip), out, 0.0085, 4, 0.0038)
    # the fringe: pointed pieces of uneven length lying over the forehead
    for degrees, low, wide in ((-50, 0.064, 1.0), (-39, 0.054, 0.9), (-29, 0.066, 1.1), (-20, 0.057, 1.0),
                               (-11, 0.069, 1.1), (-3, 0.060, 0.9), (5, 0.071, 1.1), (14, 0.056, 1.0),
                               (23, 0.064, 1.0), (33, 0.052, 0.9), (43, 0.062, 1.0), (52, 0.058, 0.9)):
        drift = random.uniform(-9, 9)
        root = outside(math.radians(degrees), TOP - 0.020, 0.004)
        rise = outside(math.radians(degrees + drift * 0.3), TOP - 0.033, 0.015)
        fall = outside(math.radians(degrees + drift * 0.7), TOP - (0.033 + low) / 2, 0.010)
        tip = outside(math.radians(degrees + drift), TOP - low, 0.007)
        out = (root - MIDDLE) / np.linalg.norm(root - MIDDLE)
        lock((root, rise, fall, tip), out, 0.0095 * wide, 7, 0.0042)
    # stray hairs that break up the outline
    for root in scalp_roots(on_top, 80, random):
        spot, out = skin_under(root)
        away = spot - whorl
        away /= np.linalg.norm(away) or 1
        way = away + out * 0.25 + random.normal(0, 0.35, 3)
        way /= np.linalg.norm(way)
        length = random.uniform(0.028, 0.048)
        middle = spot + out * 0.016 + way * length * 0.55
        tip = middle + way * length * 0.4 + out * random.uniform(-0.002, 0.006) - np.array((0.0, 0.0, 0.012))
        card(shape, guided_line((spot + out * 0.008, middle, tip), 7, 0.003), out, 0.0038,
             int(random.integers(4)), 0.9)

    def shade(height, column):
        # a soft sheen along the middle of each strand
        return 0.02 + height * 0.02 + column * 0.022 + (0.05 + column * 0.035) * np.exp(-((height - 0.55) / 0.16) ** 2)

    picture = card_picture(shade, 71, strands=34, tips=(0.26, 0.74), thickness=0.36)
    obj = put_on_head("Hair.Streaked crop", shape, material_from("Hair Crop", picture, 0.7, tint=True))
    obj.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.18

    streaks = Shape()
    for side, turn, low, wide in ((1, 29, 1.556, 0.0064), (-1, 27, 1.547, 0.0068)):
        root = outside(math.radians(turn) * side, TOP - 0.026, 0.016)
        brow = outside(math.radians(turn + 6) * side, TOP - 0.068, 0.016)
        cheek = outside(math.radians(turn + 10) * side, 1.615, 0.013)
        end = outside(math.radians(turn + 8) * side, 1.60, 0.015)
        end[2] = low
        for _ in range(4):
            jog = random.normal(0, 0.0014, 3)
            card(streaks, guided_line([root, *(place + jog for place in (brow, cheek, end))], 14),
                 np.array((side * 0.5, -1.0, 0.1)), wide * random.uniform(0.6, 1.0), int(random.integers(4)), 0.8)

    def pale(height, column):
        return 0.55 + height * 0.3 + column * 0.04

    dyed = material_from("Hair Streak", card_picture(pale, 72, strands=30, tips=(0.35, 0.65), thickness=0.6),
                         0.55, tint=True)
    joined_to(obj, streaks, dyed, {"Head": 1.0}, is_mapped=True)
    under = skin_shell(lambda p: on_top(p) and p[2] > hairline(p) + 0.012, 1, lambda place: 0.0012, scalp_uv)
    dark = material_from("Crop under", np.repeat(grain(512, 200, 73)[..., None] * 0.02 + 0.012, 3, 2), 0.85, tint=True)
    dark.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.08
    joined_to(obj, under, dark, {"Head": 1.0}, is_mapped=True)
    add_stubble(obj, hairline)
    # Lit as one rounded head of hair, or every card catches the light on its own and reads as a ribbon.
    outwards = [(vertex.co - Vector((0.0, float(MIDDLE[1]), TOP - 0.09))).normalized() for vertex in obj.data.vertices]
    obj.data.normals_split_custom_set_from_vertices(outwards)


def short_crop():
    """Close curls all over, in whatever colour it is dyed."""
    def shade(height, column):
        return 0.45 + height * 0.3 + column * 0.08

    shape = Shape()
    for root in scalp_roots(lambda p: p[2] > hairline(p) + 0.003, 900, random):
        spot, out = skin_under(root)
        way = np.cross(out, random.normal(0, 1, 3))
        way /= np.linalg.norm(way) or 1
        line = [spot + out * 0.001, spot + way * 0.006 + out * 0.006, spot + way * 0.012 + out * 0.004]
        card(shape, line, out, 0.009, int(random.integers(4)), 0.4)
    obj = put_on_head("Hair.Short crop", shape, material_from("Hair Crop", card_picture(shade, 65), 0.9, tint=True))
    under = skin_shell(lambda p: p[2] > hairline(p) and not (p[2] < TOP - 0.07 and abs(p[0]) > 0.079), 1,
                       lambda place: 0.0012, scalp_uv)
    dyed = material_from("Crop under", side_stubble_picture(), 0.9, tint=True)
    soften(dyed)
    joined_to(obj, under, dyed, {"Head": 1.0}, is_mapped=True)


def cornrow_tails():
    """Cornrows ending in a bunch of short plaits at the nape."""
    shape = Shape()
    nape = cornrows(shape)
    for x in (-0.042, -0.021, 0.0, 0.021, 0.042):
        start = nape + np.array((x * 0.5, 0.0, 0.0))
        end = np.array((x * 1.5, 0.095 + random.uniform(0, 0.02), 1.47 + random.uniform(-0.02, 0.025)))
        middle = (start + end) / 2 + np.array((0.0, 0.022, 0.0))
        braid(shape, guided_line((start, middle, end), 16, 0.012), 0.0052)
    obj = put_hanging("Hair.Cornrow tails", shape, material_from("Hair Cornrows", rope_picture(0.75), 0.6, tint=True))
    add_stubble(obj, hairline)


def spiky_crop():
    """A short stiff brush standing straight up, with the sides clipped."""
    shape = Shape()
    for root in scalp_roots(shaved_top(0.062, 85), 420, random):
        front = max(0.0, -pitch_of(root)) / 60
        way = (random.normal(0, 0.2) + root[0] * 3, 0.1 - 0.35 * front, 1.0)
        line, out = swept_line(root, way, random.uniform(0.018, 0.028) * (1 + 0.5 * front), 0.012, 0.0, random, 4)
        card(shape, line, out if random.random() < 0.5 else np.array((1.0, 0.0, 0.0)), 0.013, int(random.integers(4)),
             0.9)
    obj = put_on_head("Hair.Spiky crop", shape, strands("Hair Spiky", 2.0, 67, 0.55))
    add_stubble(obj, top_strip)


# ---------- beards, which keep their own near-black whatever the hair is dyed


def beard_picture(name, seed, tone):
    return material_from(name, card_picture(lambda height, column: tone * (1 + height * 1.1 + column * 0.2), seed,
                                            strands=26), 0.75)


def beard(name, top, half_wide, lip_width, chin, cheek, moustache, coat_density, hairs=620, tone=0.020):
    """top gives how high the beard grows at each distance from the middle; chin is (depth it reaches to, how
    wide it stays there) and cheek the shortest and longest hair elsewhere; moustache is (hairs a side, how far
    out it reaches, how low its ends fall)."""
    chosen = beard_area(top, half_wide, lip_width)
    roots, open_skin = growing(chosen, hairs, random)
    shape = Shape()
    for root in roots:
        spot, out = skin_under(root)
        x, _, z = spot
        if z > LIPS_HIGH and abs(x) < 0.040:
            continue
        if chin and math.exp(-((z - 1.532) / 0.024) ** 2 - (x / (chin[1] * 1.2)) ** 2) > 0.3:
            depth, width = chin
            tip = np.array((x * width / 0.04 + random.normal(0, 0.005), -0.143 + random.normal(0, 0.008) + abs(x) * 0.4,
                            depth + random.uniform(-0.004, 0.012) + abs(x) * 0.25))
            belly = (spot + tip) / 2 + out * 0.014
            card(shape, guided_line((spot + out * 0.002, belly, tip), 5), out, 0.017, int(random.integers(4)), 0.5)
        elif cheek:
            way = np.array((-x * 1.2, -0.25, -1.0))
            way = way / np.linalg.norm(way) + random.normal(0, 0.25, 3)
            length = random.uniform(*cheek) * np.clip((0.082 - abs(x)) / 0.03, 0.45, 1)
            line = guided_line((spot + out * 0.001, spot + way * length * 0.5 + out * 0.006,
                                spot + way * length + out * 0.004), 4, 0.002)
            card(shape, line, out, 0.010, int(random.integers(4)), 0.7)
    count, reach, low = moustache
    for side in (1, -1):
        for _ in range(count):
            start = np.array((side * random.uniform(0.0, 0.016), -0.17, random.uniform(1.5825, 1.590)))
            spot, out = skin_under(start)
            end = np.array((side * random.uniform(reach - 0.008, reach), spot[1] + 0.022,
                            random.uniform(low, low + 0.012)))
            middle = np.array((side * reach * 0.6, spot[1] + 0.002, spot[2] - 0.004)) + random.normal(0, 0.0015, 3)
            line = guided_line((spot + out * 0.002, middle, end), 6, 0.0035)
            card(shape, line, np.array((0.0, -1.0, 0.25)), 0.007, int(random.integers(4)), 0.85)
    inner = beard_area(lambda across: top(across) - 0.006, half_wide - 0.009, lip_width - 0.006)
    coat = undercoat(name + " coat", inner, (tone * 1.7, tone * 1.2, tone * 0.9) if tone < 0.1 else (tone * 0.8,) * 3, coat_density, len(name) * 7)
    put_on_face("FacialHair." + name, shape, beard_picture(name + " hair", len(name) * 3, tone), coat, open_skin)


def along(heights):
    """How high a beard grows at each distance from the middle."""
    return lambda across: np.interp(across, (0.0, 0.022, 0.030, 0.040, 0.050, 0.062, 0.072, 0.095), heights)


def beards():
    cheeks = (1.560, 1.562, 1.592, 1.587, 1.585, 1.600, 1.635, 1.660)
    lined = (1.556, 1.558, 1.585, 1.574, 1.570, 1.580, 1.620, 1.645)
    chin_only = (1.558, 1.560, 1.566, 1.500, 1.500, 1.500, 1.500, 1.500)
    # big and round, down over the throat
    beard("Full beard", along(cheeks), 0.074, 0.043, (1.470, 0.052), (0.018, 0.034), (22, 0.052, 1.548), 0.9, 800)
    # cut short and lined up
    beard("Trimmed beard", along(lined), 0.073, 0.040, (1.510, 0.040), (0.006, 0.013), (18, 0.044, 1.560), 0.85, 760)
    # a thin line over the lip and a small tuft on the chin
    beard("Pencil moustache", along(chin_only), 0.022, 0.034, (1.516, 0.014), None, (12, 0.038, 1.566), 0.55, 130)
    # moustache joined round the mouth to a short pointed chin
    beard("Moustache and chin", along((1.560, 1.562, 1.570, 1.545, 1.520, 1.500, 1.500, 1.500)), 0.040, 0.040,
          (1.498, 0.022), (0.008, 0.014), (18, 0.042, 1.548), 0.7, 330)
    # full but shorter and rounder
    beard("Rounded beard", along(cheeks), 0.074, 0.043, (1.488, 0.048), (0.012, 0.024), (20, 0.050, 1.550), 0.85, 760, 0.17)


# ---------- bald


def bald_scalp():
    """A see-through picture that covers the stubble painted on the head with plain skin."""
    picture = bpy.data.images["skin_colour"]
    pixels = np.empty(len(picture.pixels), np.float32)
    picture.pixels.foreach_get(pixels)
    pixels = pixels.reshape(picture.size[1], picture.size[0], 4)[..., :3]

    def at(where, inside):
        colour = np.zeros((len(where), 4), np.float32)
        colour[:, 3] = inside
        return colour

    def forehead(where):
        x, y, z = where.T
        return at(where, (np.abs(x) < 0.03) & (y < -0.12) & (z > TOP - 0.078) & (z < TOP - 0.062))

    def scalp(where):
        lines = np.array([hairline(place) for place in where]) - 0.020
        is_ear = (where[:, 2] < TOP - 0.068) & (np.abs(where[:, 0]) > 0.079)
        is_head = (where[:, 2] > 1.57) & ~is_ear
        return at(where, np.clip((where[:, 2] - lines) / 0.012 + 0.5, 0, 1) * is_head)

    skin = pixels[paint_layer(forehead, points)[..., 3] > 0.5].mean(0)
    cover = paint_layer(scalp, points)[..., 3]
    mottle = 1 + (grain(2048, 160, 81) - 0.5) * 0.10 + (grain(2048, 700, 82) - 0.5) * 0.08
    layer = np.dstack((skin * mottle[..., None], cover)).astype(np.float32)
    save(layer, "scalps", "Bald")


BUILDS = {
    "Hair.Curtains": curtains, "Hair.Tied-back locs": tied_back_locs, "Hair.Bandana locs": bandana_locs,
    "Hair.Swept undercut": swept_undercut, "Hair.Cornrow braid": cornrow_braid,
    "Hair.Long side sweep": long_side_sweep, "Hair.Striped curls": striped_curls, "Hair.Long braid": long_braid,
    "Hair.Short twists": short_twists, "Hair.Warrior knot": warrior_knot, "Hair.Short crop": short_crop,
    "Hair.Cornrow tails": cornrow_tails, "Hair.Spiky crop": spiky_crop, "Hair.Top knot": top_knot,
    "Hair.Streaked crop": streaked_crop,
}
result = {}
for name, build in BUILDS.items():
    build()
beards()
bald_scalp()
for obj in bpy.data.collections["Fighter looks"].objects:
    if obj.name in BUILDS or obj.name.startswith("FacialHair."):
        obj.data.calc_loop_triangles()
        result[obj.name] = len(obj.data.loop_triangles)
print(result)

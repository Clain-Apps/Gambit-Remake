# Builds the hair and beards made of see-through cards: Hyena's spikes, Spider's side sweep, Feral's mullet
# and goatee and Brawler's beard, after the user's artwork. Each goes into the "Fighter looks" collection for
# the Gambit panel. Run in "Gambit fighters.blend" after the fighters' own build scripts.
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
for module in ("part_building", "hair_cards"):
    sys.modules.pop(module, None)
from hair_cards import card, card_picture, guided_line, scalp_roots  # noqa: E402
from part_building import (  # noqa: E402
    HEAD, MIDDLE, TOP, Shape, body, follow_face, grain, joined_to, make, material_from, nearest_points, points,
    skin_shell, skin_under, skin_weights, stubble, surface, swept_line,
)

random = np.random.default_rng(97)


def turn_of(place):
    """Degrees round the head from the middle of the face."""
    out = place - MIDDLE
    return abs(math.degrees(math.atan2(out[0], -out[1])))


def strip_hairline(place):
    """High shaved sides, so that only the top and the back keep their length."""
    return TOP - np.interp(turn_of(place), (0, 35, 55, 68, 82, 100, 125, 150, 180),
                           (0.038, 0.036, 0.055, 0.088, 0.066, 0.072, 0.115, 0.140, 0.145))


def pitch_of(place):
    """Degrees over the top of the head: under nothing at the front, over it at the back."""
    return math.degrees(math.atan2(place[1] - MIDDLE[1], place[2] - MIDDLE[2]))


def put_on_head(name, shape, material):
    follows = nearest_points(np.array(shape.vertices), np.flatnonzero(HEAD))
    return make(name, shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(shape.vertices), material,
                follows)


def add_stubble(obj, hairline):
    cap, material = stubble(hairline)
    joined_to(obj, cap, material, {"Head": 1.0})


# ---------- the spikes


def spiked_mohawk():
    def shade(height, column):
        dark = 0.025 + height * 0.02
        # two of the clumps turn to the dye towards their tips
        return dark + np.clip((height - 0.3) / 0.3, 0, 1) * 0.95 if column < 2 else dark

    def on_strip(place):
        return abs(place[0]) < 0.046 and place[2] > strip_hairline(place) and pitch_of(place) < 105

    shape = Shape()

    def spike(root, way, length, lift, fall, is_dyed):
        main, out = swept_line(root, way, length, lift, fall, random, 6)
        column = int(random.integers(2)) + (0 if is_dyed else 2)
        for number in range(7):
            own, _ = swept_line(root + random.normal(0, 0.008, 3), way, length * random.uniform(0.6, 1.0), lift,
                                fall, random, 6)
            line = [a * (1 - s) + b * s for a, b, s in zip(own, main, np.linspace(0, 0.85, 6))]
            turned = np.cross(out, np.array(way, float))
            turned /= np.linalg.norm(turned) or 1
            # every other card stands across its neighbour, so that a spike is solid from any side
            card(shape, line, turned if number % 2 else out, 0.017, column, 0.93)

    for number, root in enumerate(scalp_roots(on_strip, 46, random)):
        pitch = pitch_of(root)
        is_dyed = number % 3 != 2
        if pitch < -40:
            # the fringe, thrown forward and over to the right brow
            spike(root, (-0.55 + random.normal(0, 0.12), -0.85, 0.1), random.uniform(0.095, 0.135), 0.030, 0.8,
                  is_dyed)
        else:
            back = np.clip((pitch + 40) / 120, 0, 1)
            way = (random.normal(0, 0.22) + root[0] * 3, -0.45 + back * 1.35, 0.85 - back * 0.45)
            spike(root, way, random.uniform(0.078, 0.128) * (1 - back * 0.3), 0.026, 0.05 + back * 0.35, is_dyed)
    # short hair under the spikes
    for root in scalp_roots(on_strip, 110, random):
        line, out = swept_line(root, (random.normal(0, 0.2), 0.7, 0.4), 0.03, 0.01, 0.2, random, 4)
        card(shape, line, out, 0.018, 2 + int(random.integers(2)), 0.3)
    material = material_from("Hair Spiked mohawk", card_picture(shade, 3, tips=(0.44, 0.56)), 0.7, tint=True)
    add_stubble(put_on_head("Hair.Spiked mohawk", shape, material), strip_hairline)


# ---------- the side sweep


def side_sweep():
    def shade(height, column):
        # black at the root, pale over the lower half, where the dye takes
        start = 0.36 + column * 0.06
        return 0.028 + np.clip((height - start) / 0.32, 0, 1) * 0.8

    def hairline(place):
        return TOP - np.interp(turn_of(place), (0, 40, 70, 110, 150, 180), (0.040, 0.036, 0.048, 0.062, 0.10, 0.118))

    def on_strip(place):
        return -0.040 < place[0] < 0.054 and place[2] > hairline(place)

    shape = Shape()
    for root in scalp_roots(on_strip, 450, random):
        x, y, z = root
        pitch = pitch_of(root)
        jitter = random.normal(0, 0.006, 3)
        if pitch < 22:
            # from the parting, across the forehead and down past the left eye
            back = np.clip((pitch + 55) / 77, 0, 1)
            # each lock stops somewhere else along the fringe, so that it lies across the whole brow
            reach = random.random()
            middle = np.array((x * 0.6 + 0.004, MIDDLE[1] - 0.088 + back * 0.06, TOP + 0.026 - back * 0.006))
            brow = np.array((-0.028 + reach * 0.090 + back * 0.018, MIDDLE[1] - 0.107 + back * 0.04,
                             TOP - 0.016 - reach * 0.056))
            tip = np.array((-0.014 + reach * 0.094 + back * 0.022, MIDDLE[1] - 0.104 + back * 0.055,
                            TOP - 0.038 - reach * 0.100 - random.random() * 0.02))
            path = (root, middle + jitter, brow + jitter * 1.5, tip + jitter * 2)
            if random.random() < 0.3:
                path = (root, middle + jitter, brow + jitter * 2)
            card(shape, guided_line(path, 6), np.array((0.35, -0.7, 0.65)), 0.023, int(random.integers(4)), 0.6)
        else:
            # lying back and across, shorter towards the nape
            line, out = swept_line(root, (0.45, 0.8, 0.12), random.uniform(0.04, 0.07), 0.012,
                                   0.55 + max(0, pitch - 50) / 100, random, 5)
            card(shape, line, out, 0.018, int(random.integers(4)), 0.5)
    material = material_from("Hair Side sweep", card_picture(shade, 5), 0.72, tint=True)
    put_on_head("Hair.Side sweep", shape, material)


# ---------- the shaggy mullet


def shaggy_mullet():
    def shade(height, column):
        return 0.32 + height * (0.75 + column * 0.06)

    def on_strip(low, high):
        return lambda p: abs(p[0]) < 0.056 and p[2] > strip_hairline(p) and low < pitch_of(p) < high

    def hanging(root, drop_to):
        """A wavy lock from the back of the head, lying down over the neck and the top of the back."""
        spot, normal = skin_under(root)
        path = [spot + normal * 0.004]
        wave = random.random() * 6.3
        for share in (0.3, 0.55, 0.78, 1.0):
            z = path[0][2] - (path[0][2] - drop_to) * share
            x = path[0][0] * (1 - share * 0.3) + math.sin(share * 9 + wave) * 0.016 * share
            hit = surface.ray_cast(Vector((x, 0.6, z)), Vector((0.0, -1.0, 0.0)))[0]
            behind = (hit.y if hit else 0.0) + 0.014 + 0.018 * math.sin(share * math.pi)
            y = max(behind, path[0][1] + 0.028 - 0.02 * share) + math.cos(share * 8 + wave) * 0.008
            path.append(np.array((x, y, z)))
        return guided_line(path, 7)

    shape = Shape()
    # the choppy fringe
    for root in scalp_roots(on_strip(-75, -20), 90, random):
        line, out = swept_line(root, (random.normal(0, 0.35), -1.0, 0.15), random.uniform(0.038, 0.072), 0.012, 0.8,
                               random, 5)
        card(shape, line, out, 0.019, int(random.integers(4)), 0.8)
    # tousled over the crown
    for root in scalp_roots(on_strip(-35, 45), 130, random):
        line, out = swept_line(root, (random.normal(0, 0.45), random.normal(0.45, 0.45), 0.55),
                               random.uniform(0.035, 0.068), 0.018, 0.55, random, 5)
        card(shape, line, out, 0.019, int(random.integers(4)), 0.8)
    # the long tail
    for root in scalp_roots(on_strip(30, 130), 120, random):
        line = hanging(root, 1.425 + abs(root[0]) * 1.2 + random.random() * 0.12)
        card(shape, line, np.array((random.normal(0, 0.5), 1.0, 0.3)), 0.019, int(random.integers(4)), 0.7)
    # short hair underneath
    for root in scalp_roots(on_strip(-70, 120), 90, random):
        line, out = swept_line(root, (0.0, 0.8, -0.2), 0.028, 0.007, 0.2, random, 4)
        card(shape, line, out, 0.019, int(random.integers(4)), 0.3)

    scalp = np.flatnonzero(HEAD)
    back = np.flatnonzero((np.abs(points[:, 0]) < 0.09) & (points[:, 1] > -0.02) & (points[:, 2] > 1.36)
                          & (points[:, 2] < 1.66))
    # The head carries the hair; where it hangs below the skull it goes more and more with the back.
    vertices = np.array(shape.vertices)
    on_head = np.clip((vertices[:, 2] - 1.50) / 0.10, 0, 1)
    on_head[vertices[:, 1] < MIDDLE[1] + 0.06] = 1
    head_follow, back_follow = nearest_points(vertices, scalp), nearest_points(vertices, back)
    rows = []
    for share, under in zip(on_head, back_follow):
        row = {bone: w * (1 - share) for bone, w in skin_weights[under].items()}
        row["Head"] = row.get("Head", 0) + share
        rows.append(row)
    material = material_from("Hair Shaggy", card_picture(shade, 7), 0.65, tint=True)
    obj = make("Hair.Shaggy mullet", shape.vertices, shape.faces, shape.uvs, rows, material,
               np.where(on_head > 0.5, head_follow, back_follow))
    add_stubble(obj, strip_hairline)


# ---------- beards

LIPS_LOW, LIPS_HIGH, NOSE_BASE = 1.561, 1.579, 1.595


def on_the_face(place):
    """Whether a place is open skin of the face, not the throat or the inside of the mouth."""
    spot, normal = skin_under(place)
    hit = surface.ray_cast(Vector(spot + normal * 0.002), Vector(normal), 0.025)[0]
    return hit is None and normal[2] > -0.93


def beard_area(top, half_wide, lip_width):
    def chosen(place):
        x, y, z = place
        across = abs(x)
        if y > -0.045 or z < 1.515 or across > half_wide:
            return False
        is_moustache = LIPS_HIGH < z < NOSE_BASE - 0.002 - across * 0.12 and across < lip_width
        if not is_moustache and (z > top(across) or (across < 0.029 and LIPS_LOW < z < LIPS_HIGH)):
            return False
        return on_the_face(place)

    return chosen


def face_uv(place):
    """Lays a picture round the jaw without stretching it."""
    return math.atan2(place[0], -(place[1] - MIDDLE[1])) * 0.9, place[2] * 9


def undercoat(name, chosen, colour, density, seed, is_soft=False):
    """A second skin of fine flecks, so that no bare skin shows through the beard. A soft one is blended
    rather than cut out, for a shadow of stubble that would otherwise vanish at a distance."""
    size = 512
    # short strokes, running down the face
    flecks = grain(size, 200, seed) * 0.65 + grain(size, 90, seed + 1) * 0.35
    flecks = (flecks + np.roll(flecks, 3, 0) + np.roll(flecks, 6, 0)) / 3
    threshold = np.quantile(flecks, 1 - density)
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = colour
    pixels[..., :3] *= (0.6 + grain(size, 110, seed + 2) * 0.9)[..., None]
    pixels[..., 3] = 0.25 + 0.75 * np.clip((flecks - threshold) * 8, 0, 1) if is_soft else flecks > threshold
    shape = skin_shell(chosen, 1, lambda place: 0.0009, face_uv)
    material = material_from(name, pixels, 0.75)
    if is_soft:
        tree = material.node_tree
        texture = next(node for node in tree.nodes if node.type == "TEX_IMAGE")
        fade = next(node for node in tree.nodes if node.type == "MATH")
        fade.operation = "MULTIPLY"
        fade.inputs[1].default_value = 0.8
    return shape, material


def growing(chosen, count):
    """Places spread over the skin of a beard."""
    open_skin = np.flatnonzero(HEAD & np.array([chosen(p) for p in points]))
    body.data.calc_loop_triangles()
    wanted = set(open_skin.tolist())
    corners = np.array([
        points[list(t.vertices)] for t in body.data.loop_triangles if wanted.intersection(t.vertices)
    ])
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    roots = []
    while len(roots) < count:
        face = corners[random.choice(len(corners), p=areas / areas.sum())]
        a, b = random.random(2)
        if a + b > 1:
            a, b = 1 - a, 1 - b
        root = face[0] + (face[1] - face[0]) * a + (face[2] - face[0]) * b
        if chosen(root):
            roots.append(root)
    return roots, open_skin


def put_on_face(name, shape, material, coat, open_skin):
    places = np.array(shape.vertices)
    obj = make(name, shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(shape.vertices), material,
               nearest_points(places, open_skin))
    follow_face(obj, places, nearest_points(places, open_skin))
    # the second skin moves with the face as the nearest hair does
    joined_to(obj, coat[0], coat[1])


def pointed_beard():
    def shade(height, column):
        return 0.45 + height * (0.55 + column * 0.1)

    top = lambda across: np.interp(across, (0.0, 0.022, 0.030, 0.040, 0.050, 0.062, 0.072, 0.095),  # noqa: E731
                                   (1.558, 1.561, 1.587, 1.580, 1.577, 1.590, 1.625, 1.650))
    chosen = beard_area(top, 0.073, 0.042)
    point = np.array((0.0, -0.148, 1.476))
    roots, open_skin = growing(chosen, 620)
    shape = Shape()
    for root in roots:
        spot, out = skin_under(root)
        x, _, z = spot
        chin = math.exp(-((z - 1.532) / 0.022) ** 2 - (x / 0.040) ** 2)
        if z > LIPS_HIGH and abs(x) < 0.040:
            continue
        if chin > 0.3:
            # the long hair of the chin fills out and then gathers to a point
            tip = root + (point - root) * random.uniform(0.6, 1.0) + random.normal(0, 0.006, 3)
            belly = (root + tip) / 2 + out * 0.012 + np.array((root[0] * 0.35, 0.0, 0.0))
            card(shape, guided_line((spot + out * 0.002, belly, tip), 5), out, 0.017, int(random.integers(4)), 0.7)
        else:
            way = np.array((-x * 1.5, -0.2, -1.0))
            way = way / np.linalg.norm(way) + random.normal(0, 0.18, 3)
            length = random.uniform(0.012, 0.024) * np.clip((0.082 - abs(x)) / 0.03, 0.35, 1)
            line = guided_line((spot + out * 0.001, spot + way * length * 0.5 + out * 0.006, spot + way * length
                                + out * 0.004), 4, 0.002)
            card(shape, line, out, 0.010, int(random.integers(4)), 0.7)
    # a thick moustache, sweeping out and down into the beard
    for side in (1, -1):
        for _ in range(16):
            start = np.array((side * random.uniform(0.0, 0.018), -0.16, random.uniform(1.582, 1.591)))
            spot, out = skin_under(start)
            end = np.array((side * random.uniform(0.044, 0.060), spot[1] + 0.024, random.uniform(1.540, 1.562)))
            middle = np.array((side * 0.033, spot[1] + 0.001, spot[2] - 0.006)) + random.normal(0, 0.002, 3)
            line = guided_line((spot + out * 0.003, middle, end), 6, 0.0045)
            card(shape, line, np.array((0.0, -1.0, 0.25)), 0.010, int(random.integers(4)), 0.8)
    # kept inside the edge, where the cards hide its outline
    inner = beard_area(lambda across: top(across) - 0.007, 0.062, 0.036)
    coat = undercoat("Beard undercoat", inner, (0.2, 0.07, 0.032), 0.8, 85)
    material = material_from("Beard", card_picture(shade, 11), 0.7, tint=True)
    put_on_face("FacialHair.Pointed beard", shape, material, coat, open_skin)


def goatee():
    def shade(height, column):
        return 0.2 + height * (0.26 + column * 0.04)

    top = lambda across: np.interp(across, (0.0, 0.022, 0.030, 0.040, 0.055, 0.068),  # noqa: E731
                                   (1.558, 1.561, 1.580, 1.565, 1.565, 1.595))
    chosen = beard_area(top, 0.068, 0.034)
    roots, open_skin = growing(chosen, 700)
    shape = Shape()
    for root in roots:
        spot, out = skin_under(root)
        x, _, z = spot
        if LIPS_HIGH < z < NOSE_BASE and abs(x) < 0.034:
            way, length, width = np.array((math.copysign(1.0, x), -0.1, -0.45)), random.uniform(0.010, 0.017), 0.013
        elif z < 1.555 and abs(x) < 0.024:
            way, length, width = np.array((-x * 5, -0.4, -1.0)), random.uniform(0.010, 0.020), 0.012
        elif random.random() < 0.4:
            way, length, width = np.array((-x, -0.2, -1.0)), random.uniform(0.004, 0.008), 0.008
        else:
            continue
        way = way / np.linalg.norm(way) + random.normal(0, 0.15, 3)
        line = [spot + out * 0.001 + way * length * s + out * 0.0015 * math.sin(s * 2.6) for s in (0, 0.5, 1)]
        card(shape, line, out, width, int(random.integers(4)), 0.6)
    coat = undercoat("Beard shadow", chosen, (0.07, 0.042, 0.028), 0.55, 185, is_soft=True)
    material = material_from("Goatee", card_picture(shade, 13, 512, 9), 0.75, tint=True)
    put_on_face("FacialHair.Goatee", shape, material, coat, open_skin)


BUILDS = {
    "Hair.Spiked mohawk": spiked_mohawk, "Hair.Side sweep": side_sweep, "Hair.Shaggy mullet": shaggy_mullet,
    "FacialHair.Pointed beard": pointed_beard, "FacialHair.Goatee": goatee,
}
result = {}
for name, build in BUILDS.items():
    build()
    made = bpy.data.objects[name].data
    made.calc_loop_triangles()
    result[name] = len(made.loop_triangles)
print(result)

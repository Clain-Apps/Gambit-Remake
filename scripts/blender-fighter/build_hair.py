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
        return 0.22 + height * (0.45 + column * 0.11)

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
    material = material_from("Hair Shaggy", card_picture(shade, 7), 0.85, tint=True)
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


def undercoat(name, chosen, colour, density, seed):
    """A second skin of fine see-through flecks, so that no bare skin shows through the beard."""
    size = 512
    # short strokes, running down the face
    flecks = grain(size, 200, seed) * 0.65 + grain(size, 90, seed + 1) * 0.35
    flecks = (flecks + np.roll(flecks, 3, 0) + np.roll(flecks, 6, 0)) / 3
    threshold = np.quantile(flecks, 1 - density)
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = colour
    pixels[..., :3] *= (0.6 + grain(size, 110, seed + 2) * 0.9)[..., None]
    pixels[..., 3] = flecks > threshold
    shape = skin_shell(chosen, 1, lambda place: 0.0009, face_uv)
    return shape, material_from(name, pixels, 0.75)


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
    """A simple moustache and short stubble, painted on a second skin with soft edges: no loose strands."""
    low, high, size = 1.500, 1.610, 1536

    def uv_at(place):
        turn = math.atan2(place[0], 0.03 - place[1])
        return 0.5 + turn / 1.8, (place[2] - low) / (high - low)

    def near_the_mouth(place):
        return place[1] < -0.045 and abs(place[0]) < 0.085 and 1.495 < place[2] < 1.615

    shape = skin_shell(near_the_mouth, 0, lambda place: 0.0006, uv_at)
    # where on the face each point of the picture lies
    places = np.zeros((size, size, 3))
    is_on_face = np.zeros((size, size), bool)
    # the inside of the mouth lies behind the lips in this picture, so only the frontmost place is kept
    nearest_front = np.full((size, size), np.inf)
    for face in shape.faces:
        for k in range(1, len(face) - 1):
            corners = [face[0], face[k], face[k + 1]]
            a, b, c = (np.array(shape.uvs[i]) * size for i in corners)
            area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            low_u, low_v = np.clip(np.floor(np.min((a, b, c), 0)).astype(int) - 1, 0, size - 1)
            high_u, high_v = np.clip(np.ceil(np.max((a, b, c), 0)).astype(int) + 1, 0, size - 1)
            if abs(area) < 1e-9 or high_u <= low_u or high_v <= low_v:
                continue
            v, u = np.mgrid[low_v:high_v + 1, low_u:high_u + 1] + 0.5
            first = ((b[0] - u) * (c[1] - v) - (c[0] - u) * (b[1] - v)) / area
            second = ((c[0] - u) * (a[1] - v) - (a[0] - u) * (c[1] - v)) / area
            third = 1 - first - second
            inside = (first > -0.02) & (second > -0.02) & (third > -0.02)
            rows, columns = np.nonzero(inside)
            spot = sum(share[inside][:, None] * shape.vertices[i]
                       for share, i in zip((first, second, third), corners))
            is_front = spot[:, 1] < nearest_front[rows + low_v, columns + low_u]
            rows, columns, spot = rows[is_front] + low_v, columns[is_front] + low_u, spot[is_front]
            nearest_front[rows, columns] = spot[:, 1]
            places[rows, columns] = spot
            is_on_face[rows, columns] = True

    x, z = places[..., 0], places[..., 2]
    across = np.abs(x)

    def soft(value, edge, width):
        """1 well below the edge, 0 well above it, and a gradual change between."""
        return np.clip((edge - value) / width + 0.5, 0, 1)

    def oval(middle_across, middle_up, half_wide, half_tall, blur=0.7):
        return soft(np.sqrt(((across - middle_across) / half_wide) ** 2 + ((z - middle_up) / half_tall) ** 2), 1.0, blur)

    # Where each part of the beard grows, as in the artwork: a full soft moustache from the nose to the upper lip
    # (which parts from the lower at 1.574), a tuft under the lip, a scruffy chin, and thin stubble along the jaw.
    sides = (0.000, 0.008, 0.018, 0.026, 0.031, 0.035)
    lip = np.interp(across, sides, (1.5818, 1.5828, 1.5805, 1.5765, 1.5700, 1.5640))
    nose = np.interp(across, sides, (1.5930, 1.5945, 1.5915, 1.5855, 1.5790, 1.5700))
    jaw_top = np.interp(across, (0.0, 0.022, 0.034, 0.050, 0.065, 0.085), (1.556, 1.556, 1.556, 1.560, 1.578, 1.604))
    front = is_on_face & (places[..., 1] < -0.11)
    moustache = soft(lip, z, 0.002) * soft(z, nose, 0.004) * soft(across, 0.031, 0.007) * front
    tuft = oval(0.0, 1.558, 0.008, 0.007) * front
    chin = oval(0.0, 1.534, 0.031, 0.021) * is_on_face * (z < 1.556)
    joins = oval(0.029, 1.555, 0.007, 0.017, 1.0) * front
    jaw = soft(z, jaw_top, 0.012) * soft(1.512, z, 0.010) * is_on_face

    pixels = np.zeros((size, size, 4), np.float32)
    pixels[..., :3] = np.array((61, 43, 30)) / 255
    pixels[..., 3] = np.maximum.reduce((moustache * 0.42, tuft * 0.35, chin * 0.3, joins * 0.12, jaw * 0.13))

    # every pixel of the face, filed by where it is, so that each hair only looks at those close by
    at = places[is_on_face]
    colour = pixels[is_on_face]
    cell = 0.0035
    keys = np.floor(at / cell).astype(int)
    order = np.lexsort(keys.T)
    names, starts = np.unique(keys[order], axis=0, return_index=True)
    filed = {tuple(name): members for name, members in zip(names, np.split(order, starts[1:]))}

    random = np.random.default_rng(187)
    browns = np.array(((31, 21, 16), (54, 37, 25), (82, 59, 39), (120, 93, 67))) / 255

    def grow(area, count, way_of, lengths, half_width, strength, shares):
        chances = area[is_on_face].astype(float)
        # a pixel of a surface turned away covers more skin, but roots need only be spread, not exact
        for index in random.choice(len(at), count, p=chances / chances.sum()):
            root = at[index]
            _, out = skin_under(root)
            way = np.array(way_of(root[0]), float)
            way = way / np.linalg.norm(way) + random.normal(0, 0.28, 3)
            way -= out * (way @ out)
            along = way / np.linalg.norm(way) * random.uniform(*lengths)
            key = np.floor(root / cell).astype(int)
            near = [filed.get((key[0] + i, key[1] + j, key[2] + k)) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)
                    for k in (-2, -1, 0, 1, 2)]
            near = np.concatenate([members for members in near if members is not None])
            near = near[(np.abs(at[near] - root) < lengths[1] + half_width * 2).all(1)]
            share = np.clip((at[near] - root) @ along / (along @ along), 0, 1)
            off = np.linalg.norm(at[near] - root - share[:, None] * along, axis=1)
            half = half_width * (1 - 0.75 * share)
            line = np.clip((half - off) / 0.00012 + 0.5, 0, 1) * strength * (1 - 0.3 * share)
            near, line = near[line > 0], line[line > 0][:, None]
            shade = browns[random.choice(4, p=shares)]
            alpha = colour[near, 3:]
            total = line + alpha * (1 - line)
            colour[near, :3] = (shade * line + colour[near, :3] * alpha * (1 - line)) / total
            colour[near, 3:] = total

    # moustache hairs run down and outwards from under the nose
    grow(moustache, 1500, lambda side: (side * 45, 0.0, -0.8), (0.0030, 0.0062), 0.00021, 0.9, (0.3, 0.4, 0.22, 0.08))
    grow(tuft, 220, lambda side: (side * 15, 0.0, -1.0), (0.0028, 0.0055), 0.00021, 0.9, (0.35, 0.4, 0.2, 0.05))
    # the chin is the scruffiest: longer hairs, some of them catching the light
    grow(chin, 2100, lambda side: (side * 18, -0.2, -1.0), (0.0025, 0.0060), 0.00021, 0.85, (0.22, 0.33, 0.28, 0.17))
    grow(joins, 140, lambda side: (side * 6, 0.0, -1.0), (0.0020, 0.0040), 0.00019, 0.7, (0.3, 0.4, 0.3, 0.0))
    grow(jaw, 2400, lambda side: (side * 6, 0.0, -1.0), (0.0008, 0.0022), 0.00022, 0.6, (0.3, 0.4, 0.3, 0.0))
    pixels[is_on_face] = colour
    material = material_from("Goatee", pixels, 0.8)
    # blended, not cut out: stubble is a soft shade on the skin
    tree = material.node_tree
    texture = next(node for node in tree.nodes if node.type == "TEX_IMAGE")
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    tree.links.new(texture.outputs["Alpha"], shader.inputs["Alpha"])
    tree.nodes.remove(next(node for node in tree.nodes if node.type == "MATH"))
    material.surface_render_method = "BLENDED"
    open_skin = np.flatnonzero(HEAD & np.array([near_the_mouth(p) for p in points]))
    where = np.array(shape.vertices)
    follows = nearest_points(where, open_skin)
    obj = make("FacialHair.Goatee", shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(where), material,
               follows)
    follow_face(obj, where, follows)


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

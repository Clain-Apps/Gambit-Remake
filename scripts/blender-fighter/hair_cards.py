# Hair as see-through cards: a few flat strips, each painted with many fine strands. They look finer than
# solid locks and cost a fraction of the triangles, which the game has few of to spare.
import math

import numpy as np
from mathutils import Vector

from part_building import (
    HEAD, MIDDLE, body, follow_face, grain, joined_to, make, material_from, nearest_points, points, skin_shell,
    skin_under, skin_weights, surface,
)

COLUMNS = 4


def card_picture(shade, seed, size=1024, strands=20, tips=(0.2, 0.8), thickness=1.0):
    """Four clumps of strands side by side, roots at the bottom. shade(height, column) says how bright a
    strand is that far up, for the dye to colour; the fourth channel is where there is hair at all. tips is how
    far apart across a clump its strands end: narrow makes a spike. thickness is how
    broad each strand is painted."""
    random = np.random.default_rng(seed)
    wide = size // COLUMNS
    across = np.arange(wide) / wide
    pixels = np.zeros((size, size, 4), np.float32)
    for column in range(COLUMNS):
        clump = np.zeros((size, wide, 4), np.float32)
        height = np.arange(size) / size
        clump[..., :3] = shade(height, column)[:, None, None] * 0.8
        for _ in range(strands):
            root, tip = random.uniform(0.08, 0.92), random.uniform(*tips)
            length = random.uniform(0.6, 1.0)
            rows = int(length * size)
            share = np.arange(rows) / rows
            middle = root + (tip - root) * share + np.sin(share * random.uniform(3, 8) + random.random() * 6) * 0.025
            half = (random.uniform(0.022, 0.042) * (1 - share ** 1.6) + 0.004) * thickness
            covered = np.abs(across[None, :] - middle[:, None]) < half[:, None]
            colour = shade(height[:rows], column) * random.uniform(0.6, 1.45)
            block = clump[:rows]
            block[..., :3][covered] = np.repeat(colour[:, None], wide, 1)[covered][:, None]
            block[..., 3][covered] = 1
        pixels[:, column * wide:(column + 1) * wide] = clump
    pixels[..., :3] = np.clip(pixels[..., :3], 0, 1)
    return pixels


def card(shape, line, outward, width, column, taper=0.45):
    """One strip along a line, showing one clump of the picture."""
    rows = []
    for station, centre in enumerate(line):
        along = line[min(station + 1, len(line) - 1)] - line[max(station - 1, 0)]
        side = np.cross(along, outward)
        side /= np.linalg.norm(side) or 1
        share = station / (len(line) - 1)
        half = width * (1 - share ** 2 * taper) / 2
        rows.append([centre - side * half, centre + side * half])
    left = column / COLUMNS + 0.006
    right = (column + 1) / COLUMNS - 0.006
    shape.grid(rows, closed=False, uv=lambda i, j: (left + (right - left) * j, i / (len(line) - 1)))


def scalp_roots(chosen, count, random):
    """Places spread evenly over the part of the scalp that is chosen."""
    body.data.calc_loop_triangles()
    scalp = np.array([list(t.vertices) for t in body.data.loop_triangles if all(HEAD[list(t.vertices)])])
    corners = points[scalp]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    picked = random.choice(len(corners), 40000, p=areas / areas.sum())
    share = random.random((40000, 2))
    share = np.where((share.sum(1) > 1)[:, None], 1 - share, share)
    places = corners[picked, 0] + (corners[picked, 1] - corners[picked, 0]) * share[:, :1] \
        + (corners[picked, 2] - corners[picked, 0]) * share[:, 1:]
    places = places[[chosen(place) for place in places]]
    spread = [int(np.argmax(places[:, 2]))]
    distance = np.linalg.norm(places - places[spread[0]], axis=1)
    while len(spread) < count:
        spread.append(int(np.argmax(distance)))
        distance = np.minimum(distance, np.linalg.norm(places - places[spread[-1]], axis=1))
    return places[spread]


def guided_line(path, stations, clearance=0.003):
    """A smooth curve through the places given, from root to tip, held off the skin."""
    path = [np.array(place, float) for place in path]
    path = [path[0], *path, path[-1]]
    line = []
    for share in np.linspace(0, len(path) - 3, stations):
        index = min(int(share), len(path) - 4)
        t = share - index
        a, b, c, d = path[index:index + 4]
        point = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
        spot, normal, _, _ = surface.find_nearest(Vector(point))
        spot, normal = np.array(spot), np.array(normal)
        if np.linalg.norm(point - spot) < 0.03 and (point - spot) @ normal < clearance:
            point = spot + normal * clearance
        line.append(point)
    return line


def put_on_head(name, shape, material):
    follows = nearest_points(np.array(shape.vertices), np.flatnonzero(HEAD))
    return make(name, shape.vertices, shape.faces, shape.uvs, [{"Head": 1.0}] * len(shape.vertices), material,
                follows)


def put_hanging(name, shape, material):
    """Hair long enough to reach below the skull: the head carries it, and where it hangs lower it goes more
    and more with the back."""
    scalp = np.flatnonzero(HEAD)
    back = np.flatnonzero((np.abs(points[:, 0]) < 0.09) & (points[:, 1] > -0.02) & (points[:, 2] > 1.36)
                          & (points[:, 2] < 1.66))
    vertices = np.array(shape.vertices)
    on_head = np.clip((vertices[:, 2] - 1.50) / 0.10, 0, 1)
    on_head[vertices[:, 1] < MIDDLE[1] + 0.06] = 1
    head_follow, back_follow = nearest_points(vertices, scalp), nearest_points(vertices, back)
    rows = []
    for share, under in zip(on_head, back_follow):
        row = {bone: w * (1 - share) for bone, w in skin_weights[under].items()}
        row["Head"] = row.get("Head", 0) + share
        rows.append(row)
    return make(name, shape.vertices, shape.faces, shape.uvs, rows, material,
                np.where(on_head > 0.5, head_follow, back_follow))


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


def growing(chosen, count, random):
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

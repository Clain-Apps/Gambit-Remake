# Hair as see-through cards: a few flat strips, each painted with many fine strands. They look finer than
# solid locks and cost a fraction of the triangles, which the game has few of to spare.
import numpy as np
from mathutils import Vector

from part_building import HEAD, body, points, surface

COLUMNS = 4


def card_picture(shade, seed, size=1024, strands=20, tips=(0.2, 0.8)):
    """Four clumps of strands side by side, roots at the bottom. shade(height, column) says how bright a
    strand is that far up, for the dye to colour; the fourth channel is where there is hair at all. tips is how
    far apart across a clump its strands end: narrow makes a spike."""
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
            half = random.uniform(0.022, 0.042) * (1 - share ** 1.6) + 0.004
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

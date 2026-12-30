# Builds six pairs of shoes after the pictures in reference/gear: combat boots, boxing boots, worn canvas
# sneakers, buckled boots, high-tops and thin-soled fight shoes. Run in "Gambit fighters.blend".
import math
import os
import sys

import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    Shape, body, grain, head_of, hides, joined_to, leg_middle, make, material_from, nearest_points, plain, points,
    surface, weight_of,
)

SIZE = 512
TURNS = np.arange(32) / 32 * 2 * math.pi
LENGTHWAYS = 30
FEET = weight_of("LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase", "LeftLeg", "RightLeg") > 0.6
# On a shoe's picture u goes round it and v along it: heel to toe below a half, ankle to shaft top above.
V, U = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE
ON_FOOT = V < 0.5
# How far round from the side a place on the foot is: 0 at the side, 0.25 along the top.
FROM_SIDE = np.minimum(U, np.abs(U - 0.5))
# How far round from the front a place on the shaft is.
FROM_FRONT = np.abs(U - 0.75)


def leather(colour, scuffed, scuff_colour, seed):
    pixels = plain(colour, 0.45, seed, SIZE)
    marks = np.clip((grain(SIZE, 13, seed + 2) * 0.55 + grain(SIZE, 60, seed + 3) * 0.45 - 0.55) * 3.2, 0, 1)
    # the toe and the heel take the knocks
    marks = np.clip(marks * (1 + 1.2 * (ON_FOOT & ((V > 0.38) | (V < 0.06)))), 0, 1)[..., None] * scuffed
    return pixels * (1 - marks) + np.array(scuff_colour) / 255 * marks


def seam(pixels, distance, stitch=None, wide=0.0035, where=True):
    pixels[where & (np.abs(distance) < wide)] *= 0.45
    if stitch:
        pixels[where & (np.abs(np.abs(distance) - wide * 1.9) < wide * 0.35)] = np.array(stitch) / 255


def combat_leather():
    pixels = leather((31, 28, 27), 0.6, (86, 76, 66), 401)
    seam(pixels, V - 0.375, (70, 62, 54), where=FROM_SIDE > 0.0)
    seam(pixels, V - 0.11 - FROM_SIDE * 0.2, (70, 62, 54), where=ON_FOOT)
    seam(pixels, V - 0.93, (70, 62, 54))
    seam(pixels, FROM_FRONT - 0.09, where=~ON_FOOT)
    return pixels


def boxing_leather():
    pixels = leather((29, 29, 32), 0.45, (92, 86, 78), 411)
    seam(pixels, V - 0.38, (78, 74, 68), where=ON_FOOT)
    seam(pixels, V - 0.95)
    for start in (0.13, 0.21):
        along = V - start - FROM_SIDE * 0.55
        pixels[ON_FOOT & (FROM_SIDE < 0.2) & (np.abs(along) < 0.019)] = np.array((170, 154, 126)) / 255
    return pixels


def canvas_cloth():
    pixels = leather((88, 82, 76), 0.55, (128, 112, 92), 421)
    pixels *= (1 + 0.09 * np.sign(np.sin(U * 2 * math.pi * 120) * np.sin(V * 2 * math.pi * 120)))[..., None]
    seam(pixels, V - 0.37, (170, 156, 134), where=ON_FOOT)
    seam(pixels, V - 0.1 - FROM_SIDE * 0.3, (170, 156, 134), where=ON_FOOT)
    seam(pixels, FROM_SIDE - 0.1 - (V - 0.2) * 0.3, (170, 156, 134), where=ON_FOOT & (V > 0.12) & (V < 0.37))
    return pixels


def buckled_leather():
    pixels = leather((38, 29, 24), 0.75, (104, 82, 62), 431)
    creases = (grain(SIZE, 46, 436)[:, :1] * np.ones((1, SIZE)))
    pixels[~ON_FOOT] *= (0.62 + creases * 0.8)[~ON_FOOT][:, None]
    seam(pixels, V - 0.36, (92, 72, 52), where=FROM_SIDE > 0.0)
    seam(pixels, V - 0.09, (92, 72, 52), where=ON_FOOT)
    return pixels


def red_canvas():
    pixels = leather((128, 30, 32), 0.5, (150, 116, 98), 441)
    pixels *= (1 + 0.08 * np.sign(np.sin(U * 2 * math.pi * 120) * np.sin(V * 2 * math.pi * 120)))[..., None]
    seam(pixels, V - 0.1 - FROM_SIDE * 0.35, (206, 186, 162), where=ON_FOOT)
    seam(pixels, V - 0.93, (206, 186, 162))
    seam(pixels, FROM_FRONT - 0.11, (206, 186, 162), where=~ON_FOOT)
    return pixels


def fight_leather():
    pixels = leather((30, 27, 27), 0.6, (112, 88, 68), 451)
    for slant in (0.1, 0.19, 0.27):
        seam(pixels, V - slant - FROM_SIDE * 0.7, (64, 56, 50), where=ON_FOOT & (FROM_SIDE < 0.17))
    seam(pixels, V - 0.39, (64, 56, 50), where=ON_FOOT)
    seam(pixels, V - 0.93)
    return pixels


def oxblood_leather():
    pixels = leather((92, 30, 32), 0.55, (146, 96, 74), 461)
    seam(pixels, V - 0.37, (178, 140, 100), where=FROM_SIDE > 0.0)
    seam(pixels, V - 0.1 - FROM_SIDE * 0.25, (178, 140, 100), where=ON_FOOT)
    seam(pixels, V - 0.92, (178, 140, 100))
    return pixels


def cream_leather():
    pixels = leather((204, 190, 164), 0.55, (132, 112, 88), 471)
    for start, lean in ((0.08, 0.35), (0.2, 0.5), (0.3, -0.25)):
        seam(pixels, V - start - FROM_SIDE * lean, (148, 130, 106), 0.005, ON_FOOT)
    pixels[ON_FOOT & (FROM_SIDE < 0.12) & (np.abs(V - 0.17 - FROM_SIDE * 0.5) < 0.035)] *= 0.72
    return pixels


# shaft_top and sole are heights in metres. width widens the whole shoe, rise the upper over the foot, lugs
# notches the sole. toe_cap is rubber over the toes; straps are the heights of the buckled straps.
SHOES = {
    "Boots": {"shaft_top": 0.215, "sole": 0.028, "width": 1.07, "rise": 1.0, "lugs": 0.07,
              "picture": oxblood_leather, "sole_colour": (148, 118, 84), "lace": (60, 30, 26),
              "roughness": 0.42},
    "Sneakers": {"shaft_top": 0.14, "sole": 0.05, "width": 1.14, "rise": 1.06, "lugs": 0.07,
                 "picture": cream_leather, "sole_colour": (158, 128, 92), "lace": (210, 200, 180),
                 "roughness": 0.6, "stripe": (90, 72, 54)},
    "Combat boots": {"shaft_top": 0.265, "sole": 0.024, "width": 1.03, "rise": 1.0, "lugs": 0.02,
                     "picture": combat_leather, "sole_colour": (34, 30, 28), "lace": (26, 23, 22),
                     "roughness": 0.55},
    "Boxing boots": {"shaft_top": 0.175, "sole": 0.016, "width": 0.98, "rise": 0.96, "lugs": 0.0,
                     "picture": boxing_leather, "sole_colour": (62, 54, 46), "lace": (24, 24, 26),
                     "roughness": 0.6},
    "Worn canvas": {"shaft_top": 0.115, "sole": 0.030, "width": 1.07, "rise": 0.98, "lugs": 0.0,
                    "picture": canvas_cloth, "sole_colour": (164, 138, 104), "lace": (182, 166, 138),
                    "roughness": 0.85},
    "Buckled boots": {"shaft_top": 0.24, "sole": 0.038, "width": 1.14, "rise": 1.04, "lugs": 0.1,
                      "picture": buckled_leather, "sole_colour": (30, 24, 20), "lace": (32, 25, 20),
                      "roughness": 0.45, "straps": (0.135,)},
    "High-tops": {"shaft_top": 0.19, "sole": 0.032, "width": 1.06, "rise": 1.0, "lugs": 0.0,
                  "picture": red_canvas, "sole_colour": (190, 180, 162), "lace": (206, 196, 176),
                  "roughness": 0.85, "toe_cap": (178, 166, 146), "stripe": (60, 24, 26)},
    "Fight shoes": {"shaft_top": 0.128, "sole": 0.010, "width": 0.96, "rise": 0.92, "lugs": 0.0,
                    "picture": fight_leather, "sole_colour": (74, 56, 42), "lace": (38, 33, 31),
                    "roughness": 0.65, "toe_cap": (66, 48, 36)},
}


def shoe(name, spec):
    upper, sole, laces, metal, cap = Shape(), Shape(), Shape(), Shape(), Shape()
    shaft_top, sole_height = spec["shaft_top"], spec["sole"]
    for side, sign in (("Left", 1), ("Right", -1)):
        ankle, toe = head_of(side + "Foot"), head_of(side + "ToeBase")
        mine = points[(weight_of(side + "Foot", side + "ToeBase", side + "Leg") > 0.6) & (points[:, 2] < 0.13)]
        heel_y, toe_y = mine[:, 1].max() + 0.010, mine[:, 1].min() - 0.014
        share = np.linspace(0, 1, LENGTHWAYS)
        ys = heel_y + (toe_y - heel_y) * share
        round_ends = np.clip(np.minimum((share + 0.015) / 0.13, (1.015 - share) / 0.17), 0, 1) ** 0.45
        wide = np.interp(share, (0, 0.2, 0.45, 0.72, 1), (0.052, 0.056, 0.052, 0.064, 0.052)) * round_ends
        wide *= spec["width"]
        tall = np.interp(share, (0, 0.12, 0.34, 0.5, 0.68, 0.85, 1), (0.115, 0.125, 0.122, 0.108, 0.080, 0.070, 0.054))
        tall = tall * spec["rise"]
        floor = sole_height - 0.004

        def axis_x(y):
            return float(np.interp(y, (toe[1] - 0.07, toe[1], ankle[1]), (toe[0] + sign * 0.002, toe[0], ankle[0])))

        def ring(i, turns, lift=0.0):
            out = []
            for t in turns:
                c, s = math.cos(t), math.sin(t)
                x = axis_x(ys[i]) + (wide[i] + lift) * math.copysign(abs(c) ** 0.75, c)
                height = max(tall[i] * (0.55 + 0.45 * round_ends[i]) - floor, 0.012) + lift
                z = floor + height * abs(s) ** 0.8 if s >= 0 else floor - 0.006 * abs(s)
                out.append((x, ys[i], z))
            return out

        def around_leg(z, turns, puff):
            """A ring snug round the ankle or shin at this height."""
            middle = np.array((*leg_middle(side, z), z))
            row = []
            for t in turns:
                way = np.array((math.cos(t), math.sin(t), 0.0))
                hit, _, _, _ = surface.ray_cast(Vector(middle), Vector(way))
                reach = np.linalg.norm(np.array(hit) - middle) if hit else 0.045
                row.append(middle + way * (min(reach, 0.07) + puff))
            return row

        first = len(upper.vertices)
        upper.grid([ring(i, TURNS) for i in range(LENGTHWAYS)], uv=lambda i, j: (j / 32, i / 29 * 0.5))
        upper.faces.append([first + j for j in range(32)][::-1])
        upper.faces.append([first + 29 * 32 + j for j in range(32)])
        levels = np.linspace(0.075, shaft_top, 12)
        upper.grid([around_leg(z, TURNS, 0.006 + 0.0012 * math.sin(n * 2.1)) for n, z in enumerate(levels)],
                   uv=lambda i, j: (j / 32, 0.5 + i / 11 * 0.5))
        # the padded roll round the top of the shaft
        upper.tube(around_leg(shaft_top, TURNS, 0.007), 0.0055, 8, closed=True,
                   uv=lambda i, j: (i / 32, 0.985))

        def front_of(height, out):
            middle = np.array((*leg_middle(side, height), height))
            hit, _, _, _ = surface.ray_cast(Vector(middle), Vector((0.0, -1.0, 0.0)))
            return np.array(hit) + (0.0, -out, 0.0)

        # where the laces cross, from the toes up to just under the top
        eyes = [np.array(ring(i, [math.pi / 2])[0]) + (0.0, 0.0, 0.002) for i in (20, 18, 16, 14, 12)]
        eyes = [eye for eye in eyes if eye[2] < shaft_top]
        eyes += [front_of(z, 0.009) for z in np.arange(eyes[-1][2] + 0.017, shaft_top - 0.008, 0.019)]
        # the tongue under them
        upper.grid([[eye + (across * 0.019, 0.0012 * abs(across), -0.0015) for across in (-1, -0.5, 0, 0.5, 1)]
                    for eye in eyes], closed=False, uv=lambda i, j: (0.25 + (j - 2) * 0.012, 0.3 + i * 0.01))
        for low, high in zip(eyes, eyes[1:]):
            for cross in (-1, 1):
                laces.tube([low + (cross * 0.017, 0.0015, 0.001), (low + high) / 2 + (0.0, -0.002, 0.0025),
                            high + (-cross * 0.017, 0.0015, 0.001)], 0.0023, 6)
        for eye in eyes:
            for cross in (-1, 1):
                centre = eye + (cross * 0.019, 0.001, 0.001)
                metal.tube([centre + (math.cos(t) * 0.0035, 0.0, math.sin(t) * 0.0035)
                            for t in np.arange(8) / 8 * 2 * math.pi], 0.0012, 5, closed=True)
        for end in (-1, 1):
            knot = eyes[-1] + (0.0, -0.004, 0.002)
            laces.tube([knot + np.array((end * 0.024 * math.sin(k), -0.004, -0.013 * (1 - math.cos(k))))
                        for k in np.linspace(0, math.pi * 1.5, 12)], 0.0022, 6)
            laces.tube([knot, knot + (end * 0.008, -0.006, -0.022), knot + (end * 0.017, -0.004, -0.042)],
                       0.0021, 6)

        # the sole, a welt standing a little proud of the upper
        rows = []
        profile = ((0.0, 0.95), (0.18, 1.07), (0.45, 1.12), (0.62, 1.07), (0.85, 1.11), (1.0, 1.01))
        for level, grow in profile:
            row = []
            for j in range(64):
                # down one side from heel to toe and back up the other, both sides reaching both ends
                along, edge = (j / 31, 1) if j < 32 else ((63 - j) / 31, -1)
                i = along * 29
                low, rest = min(int(i), 28), i - min(int(i), 28)
                lerp = lambda values: values[low] * (1 - rest) + values[low + 1] * rest
                notch = spec["lugs"] * (math.sin(along * 2 * math.pi * 11) > 0.2) * (level < 0.3)
                # a thick sole is cut up under the arch, leaving a heel
                arch = 0.3 * sole_height if level < 0.3 and sole_height > 0.02 and 0.3 < along < 0.46 else 0.0
                # the toe end lifts off the floor
                spring = max(along - 0.8, 0) * 0.04
                # past the ends of the upper, whose end faces would otherwise show through
                beyond = 0.006 * (max(0.07 - along, 0) - max(along - 0.93, 0)) / 0.07
                row.append((axis_x(lerp(ys)) + edge * max(lerp(wide), 0.006) * (grow - notch) * sign, lerp(ys) + beyond,
                            level * sole_height + arch + spring))
            rows.append(row)
        first = len(sole.vertices)
        sole.grid(rows, uv=lambda i, j: (j / 64, i / 5))
        sole.faces.append([first + j for j in range(64)][::-1])
        sole.faces.append([first + 5 * 64 + j for j in range(64)])

        if "toe_cap" in spec:
            over = np.linspace(0, math.pi, 17)
            rows = [ring(i, over, 0.0022) for i in range(23, LENGTHWAYS)]
            rows[-1] = [(x, y - 0.003, z) for x, y, z in rows[-1]]
            cap.grid(rows, closed=False)
            cap.faces.append([len(cap.vertices) - 17 + j for j in range(17)])

        for height in spec.get("straps", ()):
            # one strap round the ankle and one over the instep, each with a square buckle on the outer side
            bands = [[around_leg(height + up, TURNS, 0.011) for up in (-0.011, 0.0, 0.011)]]
            bands.append([ring(i, np.linspace(0, math.pi, 32), 0.004) for i in (14, 15, 16)])
            for number, band in enumerate(bands):
                upper.grid(band, closed=number == 0, uv=lambda i, j: (j / 32, 0.97 + i * 0.008))
                outer = min(range(len(band[1])), key=lambda j: -sign * band[1][j][0] + 0.4 * band[1][j][1])
                if number == 1:
                    outer = 7 if sign > 0 else 24
                middle = np.array(band[1][outer])
                way = middle - np.array((axis_x(middle[1]), middle[1], middle[2] - 0.02 * number))
                way /= np.linalg.norm(way)
                flat = np.cross(way, (0.0, 0.0, 1.0) if number == 0 else (0.0, 1.0, 0.0))
                flat /= np.linalg.norm(flat)
                tall_way = np.cross(flat, way)
                corners = [middle + way * 0.004 + flat * a * 0.013 + tall_way * b * 0.014
                           for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                metal.tube(corners, 0.0022, 6, closed=True)

    def follow_foot(vertices):
        """Behind the ball of the foot a shoe goes with the foot, before it with the toes, and above with the shin."""
        rows = []
        for x, y, z in vertices:
            side = "Left" if x > 0 else "Right"
            toes = float(np.clip((head_of(side + "ToeBase")[1] + 0.012 - y) / 0.03, 0, 1))
            shin = float(np.clip((z - 0.09) / 0.07, 0, 1))
            rows.append({side + "Foot": (1 - toes) * (1 - shin), side + "ToeBase": toes * (1 - shin),
                         side + "Leg": shin})
        return rows

    follows = nearest_points(np.array(upper.vertices), np.flatnonzero(FEET))
    obj = make("Feet." + name, upper.vertices, upper.faces, upper.uvs, follow_foot(upper.vertices),
               material_from(name + " upper", spec["picture"](), spec["roughness"]), follows=follows, growth=1)
    sole_picture = plain(spec["sole_colour"], 0.4, 143, 256)
    height_up_sole = (np.mgrid[0:256, 0:256][0] + 0.5) / 256
    # dirt along the bottom, and a painted line where a shoe has one
    sole_picture *= (0.7 + 0.3 * np.clip(height_up_sole * 2.5, 0, 1))[..., None]
    if "stripe" in spec:
        sole_picture[np.abs(height_up_sole - 0.68) < 0.05] = np.array(spec["stripe"]) / 255
    parts = [
        (sole, material_from(name + " sole", sole_picture, 0.8), True),
        (laces, material_from(name + " laces", plain(spec["lace"], 0.3, 144, 64), 0.8), False),
        (metal, material_from(name + " metal", plain((126, 112, 88), 0.4, 145, 64), 0.4, metallic=0.8), False),
    ]
    if cap.vertices:
        parts.append((cap, material_from(name + " toe", plain(spec["toe_cap"], 0.45, 146, 128), 0.6), False))
    for part, material, is_mapped in parts:
        first = len(obj.data.vertices)
        joined_to(obj, part, material, is_mapped=is_mapped)
        # each point moves with the bones for its own place, not those of the nearest point of the upper
        for index, row in enumerate(follow_foot(part.vertices)):
            for group in obj.vertex_groups:
                group.remove([first + index])
            for bone, weight in row.items():
                group = obj.vertex_groups.get("mixamorig:" + bone) or obj.vertex_groups.new(name="mixamorig:" + bone)
                group.add([first + index], weight, "REPLACE")
    hides(body, name, FEET & (points[:, 2] < shaft_top - 0.03))
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


result = {name: shoe(name, spec) for name, spec in SHOES.items()}

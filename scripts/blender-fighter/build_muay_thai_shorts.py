# Builds the satin Muay Thai shorts after reference/legwear/muay-thai-shorts.png: a deep gathered
# waistband, short loose legs, a black stripe down each side that parts into the binding of a side slit, and
# a bound hem. The pattern is laid out ring by ring rather than fused and thinned, so that every edge and
# stripe stays clean. Run in "Gambit fighters.blend".
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("part_building", None)
from part_building import (  # noqa: E402
    Shape, grain, hide_under, joined_to, leg_middle, material_from, plain, points, surface, trousers,
    waist_height, weight_of,
)

NAME = "Muay Thai shorts"
HEM, CROTCH, BAND_DEPTH = 0.695, 0.825, 0.062
SLIT_TOP = 0.79
# Points round one leg, and from the front of the crotch to the back of it.
# Degrees round one leg at which the pattern has its points: from the front, out round the side to the back,
# closer together across the stripe, then under the crotch to the front again. The side is there twice, for
# the two edges of the slit.
OUTER = np.concatenate((np.linspace(0, 80, 18), np.linspace(82, 90, 5), np.linspace(90, 98, 5), np.linspace(100, 180, 18)))
UNDER = np.linspace(180, 360, 16)[1:-1]
HALF = len(OUTER) - 1
SIDE = 22
SIZE = 1024
RED, BLACK = np.array((88, 25, 38)) / 255, np.array((17, 15, 17)) / 255


def muay_thai_shorts():
    trunk = weight_of("Hips", "Spine", "Spine1", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg") > 0.6

    def reach_of(middle, turns, height, chosen):
        """How far the body reaches from the middle, each way round, near this height."""
        near = points[chosen & (np.abs(points[:, 2] - height) < 0.014)]
        out = near[:, :2] - middle
        ways = np.stack((np.sin(turns), -np.cos(turns)), 1)
        # the furthest point in a narrow wedge each way, which bridges hollows as hanging cloth does
        lengths = np.linalg.norm(out, axis=1)
        facing = (out @ ways.T) / np.maximum(lengths, 1e-6)[:, None]
        reach = np.where(facing > math.cos(math.radians(14)), out @ ways.T, 0).max(0)
        for _ in range(4):
            reach = np.maximum(reach, (np.roll(reach, 1) + reach + np.roll(reach, -1)) / 3)
        return reach

    waist_middle = np.array((0.0, -0.012))
    seat_turns = np.radians(np.concatenate((OUTER, 360 - OUTER[-2:0:-1])))

    def seat_ring(share):
        """A ring round the hips: 0 at the crotch, 1 at the top of the shorts, which sits lower in front."""
        tops = np.array([waist_height(0.11 if -math.cos(t) > 0.5 else -0.16 if -math.cos(t) < -0.5 else 0.0)
                         for t in seat_turns])
        front = 0.5 + 0.5 * np.cos(seat_turns)
        tops = 1.052 - 0.034 * front
        heights = CROTCH + 0.045 + (tops - CROTCH - 0.045) * share
        level = CROTCH + 0.045 + (1.035 - CROTCH - 0.045) * share
        reach = reach_of(waist_middle, seat_turns, level, trunk)
        # looser over the seat and hips than at the waist, where the elastic draws it in
        ease = 0.007 + 0.012 * math.sin(math.pi * min(share * 1.25, 1))
        ways = np.stack((np.sin(seat_turns), -np.cos(seat_turns)), 1)
        flat = waist_middle + ways * (reach + ease)[:, None]
        return np.column_stack((flat, heights))

    rows = [seat_ring(share) for share in np.linspace(0, 1, 16)]
    # the cloth hangs, so that no ring is much narrower than the one above it
    for low, high in zip(rows[-2::-1], rows[:0:-1]):
        for axis in (0, 1):
            middle = waist_middle[axis]
            wider = np.abs(high[:, axis] - middle) * 0.985 > np.abs(low[:, axis] - middle)
            low[wider, axis] = middle + (high[wider, axis] - middle) * 0.985

    shape = Shape()
    black_at = []

    def add(point, uv):
        shape.vertices.append(np.array(point, float))
        shape.uvs.append(uv)
        return len(shape.vertices) - 1

    def uv_of(degrees, height):
        return (degrees / 360 + 0.5) % 1, (height - 0.6) / 0.6

    def stitch(low, high):
        for j in range(len(low) - 1):
            shape.faces.append([low[j], low[j + 1], high[j + 1], high[j]])

    # The part round the hips, unwrapped from its own middle.
    count = len(seat_turns)
    seat_ids = []
    for row in rows:
        ids = []
        for j in range(count + 1):
            turn = math.degrees(seat_turns[j % count])
            if j == count:
                turn = 360
            x, y, z = row[j % count]
            ids.append(add((x, y, z), uv_of(turn if turn <= 180 else turn - 360, z)))
        seat_ids.append(ids)
    for low, high in zip(seat_ids, seat_ids[1:]):
        stitch(low, high)

    # Each leg starts as half of the lowest ring of the seat, closed by the seam under the crotch, and opens
    # out into a round hem.
    lowest = rows[0]
    front, back = lowest[0], lowest[HALF]
    under = []
    for degrees in UNDER:
        share = (degrees - 180) / 180
        point = back + (front - back) * share
        point[2] -= (point[2] - CROTCH) * math.sin(math.pi * share) ** 0.6
        under.append(point)

    for sign, side in ((1, "Left"), (-1, "Right")):
        outer = [j if sign > 0 else (count - j) % count for j in range(HALF + 1)]
        if sign < 0:
            outer[0] = count
        turns = np.concatenate((OUTER, UNDER, [360.0]))
        tops = [lowest[j % count] for j in outer] + under + [lowest[outer[0] % count]]
        under_ids = [add(point, uv_of(sign * (degrees - 360), point[2])) for degrees, point in zip(UNDER, under)]
        top_ids = [seat_ids[0][j] for j in outer] + under_ids + [seat_ids[0][outer[0]]]

        inner_turns = np.radians(np.arange(72) * 5)
        middle = np.array(leg_middle(side, HEM))
        own = trunk & (points[:, 0] * sign > 0.004)
        hem_reach = reach_of(middle, sign * inner_turns, HEM + 0.01, own) + 0.013

        def hem_point(degrees):
            turn = math.radians(degrees % 360)
            reach = np.interp(turn, np.append(inner_turns, 2 * math.pi), np.append(hem_reach, hem_reach[0]))
            x = middle[0] + sign * math.sin(turn) * reach
            # the two legs never cross each other
            x = sign * max(x * sign, 0.001)
            height = HEM + 0.012 * max(math.sin(turn), 0) ** 6 - 0.006 * max(-math.sin(turn), 0)
            return np.array((x, middle[1] - math.cos(turn) * reach, height))

        leg_ids = [top_ids]
        for share in np.linspace(1, 0, 34)[1:]:
            ids = []
            height_at_side = hem_point(90)[2] + (tops[SIDE][2] - hem_point(90)[2]) * share
            split = max(SLIT_TOP - height_at_side, 0) / (SLIT_TOP - HEM)
            gap = 26 * split ** 0.7
            for column, nominal in enumerate(turns[:-1]):
                before = column <= SIDE
                away = nominal - 90 if not before else 90 - nominal
                if nominal > 270:
                    away = 450 - nominal
                    before = True
                degrees = nominal + gap * max(1 - away / 55, 0) ** 2 * (-1 if before else 1)
                top, bottom = tops[column], hem_point(degrees)
                point = bottom + (top - bottom) * share
                # the leg stands out from the thigh and falls in a few soft folds, none where it meets the hips
                out = np.array((point[0] - middle[0], point[1] - middle[1], 0.0))
                out /= np.linalg.norm(out) or 1
                fall = math.sin(math.pi * min((1 - share) * 0.8, 1))
                fold = math.sin(math.radians(degrees) * 6 + share * 5 * sign) * 0.0045 * (1 - share) ** 0.7
                fold += math.sin(math.radians(degrees) * 11 - share * 9) * 0.002 * fall
                point = point + out * (0.004 * fall + fold * min((1 - share) * 4, 1))
                point[0] = sign * max(point[0] * sign, 0.0005)
                signed = nominal if nominal <= 180 else nominal - 360
                ids.append(add(point, uv_of(sign * signed, point[2])))
            leg_ids.append(ids + ids[:1])
        first_face = len(shape.faces)
        for high, low in zip(leg_ids, leg_ids[1:]):
            stitch(low, high)
        if sign < 0:
            # this leg runs the other way round
            shape.faces[first_face:] = [face[::-1] for face in shape.faces[first_face:]]

    return shape


def satin_picture():
    v, u = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE
    height, degrees = 0.6 + v * 0.6, (u - 0.5) * 360
    creases = grain(SIZE, 18, 611) * 0.6 + grain(SIZE, 47, 612) * 0.4
    pixels = RED * (0.78 + creases * 0.46)[..., None] * (0.94 + grain(SIZE, 260, 613) * 0.12)[..., None]
    side = np.abs(np.abs(degrees) - 90)
    binding = (side < 7.5) | ((height < HEM + 0.019) & (height > 0.6))
    edge = ((side >= 7.5) & (side < 8.6)) | ((height >= HEM + 0.019) & (height < HEM + 0.0215))
    pixels[edge] *= 0.55
    pixels[binding] = (BLACK * (0.8 + creases * 0.5)[..., None])[binding]
    stitch = (np.abs(side - 6.2) < 0.45) | (np.abs(height - HEM - 0.0155) < 0.0008)
    pixels[stitch & binding & ((height / 0.008 + u * 140) % 1 < 0.6)] *= 2.6
    # the seam down the front
    front = (np.abs(degrees) < 0.5) & (height < 1.0)
    pixels[front] *= 0.6
    return pixels


def waistband(shape):
    """A deep band of elastic gathered into three channels, standing just proud of the top of the shorts."""
    top = np.array(shape.vertices[: (HALF * 2 + 1) * 16]).reshape(16, HALF * 2 + 1, 3)
    heights = top[:, :, 2]
    band = Shape()
    around, up = 240, 22
    rows = []
    for i in range(up + 1):
        share = i / up
        row = []
        for j in range(around):
            column = j / around * HALF * 2
            left, part = int(column), column % 1
            stack = top[:, left] * (1 - part) + top[:, left + 1] * part
            z = stack[-1, 2] + 0.006 - BAND_DEPTH * (1 - share)
            place = np.array([np.interp(z, heights[:, left], stack[:, axis]) for axis in (0, 1)])
            out = place - (0.0, -0.012)
            out /= np.linalg.norm(out)
            channels = abs(math.sin(share * math.pi * 3)) ** 0.5 * 0.0032
            gathers = math.sin(column * 2.9 + math.sin(column * 0.7) * 2 + i * 0.25) * 0.0013
            reach = 0.0015 + channels + gathers * (0.4 + channels * 150)
            if i in (0, up):
                reach = 0.001
            row.append(np.array((*(place + out * reach), z)))
        rows.append(row)
    band.grid(rows, uv=lambda i, j: (j / around * 3, i / up))
    v, u = (np.mgrid[0:256, 0:1024] + 0.5) / np.array((256, 1024))[:, None, None]
    ridge = np.abs(np.sin(v * math.pi * 3)) ** 0.5
    pleats = np.sin(u * math.pi * 2 * 46 + np.sin(v * 9 + u * 60) * 1.5)
    pixels = RED * (0.45 + ridge * 0.62 + pleats * 0.13 * ridge)[..., None]
    return band, pixels


shorts = muay_thai_shorts()
made = trousers(NAME, shorts, satin_picture(), 0.62)
band, band_picture = waistband(shorts)
joined_to(made, band, material_from("Legs " + NAME + " waistband", band_picture, 0.68), is_mapped=True)
hide_under(NAME, HEM, lambda point: SLIT_TOP - point[2] if abs(point[0]) > 0.1 else -1.0)
# laid out smooth over the seat already, so fit_seat.py leaves them alone
made.data["seat fitted"] = True
result = {"points": len(made.data.vertices)}

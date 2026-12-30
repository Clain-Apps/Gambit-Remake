# Builds two pairs of fighting gloves after the pictures in reference/gear: black ones with a brass plate on the
# wrist strap, and maroon leather ones open over the back of the hand. Run in "Gambit fighters.blend".
import math
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
for module in ("part_building", "glove_shell"):
    sys.modules.pop(module, None)
from fighter_parts import coordinates  # noqa: E402
from glove_shell import glove_shell, lift_off_skin, normals_of, painted, places_on_hand, skin_inside, turn_edges_down  # noqa: E402
from part_building import basis, body, grain, hides, looks, material_from, plain, rig, wear  # noqa: E402

FINGERS = {"Thumb": (2, 0.5), "Index": (1, 0.72), "Middle": (1, 0.72), "Ring": (1, 0.72), "Pinky": (1, 0.72)}
# How far up the arm from the wrist these reach, and how wide the strap round the top is, in metres.
CUFF = 0.062
STRAP = 0.042
SIZE = 1024

def parts_of(places):
    """Where each part of a glove is, for places given as places_on_hand gives them."""
    palm, down, short, across = places.T
    back = palm < -0.3
    strap = down < STRAP
    return {
        "palm": palm > 0.3, "back": back, "strap": strap, "across": across, "down": down, "short": short,
        # the padded ridge over the knuckles and the first bones of the fingers
        "pad": back & (down > 0.108) & (short > 0.008),
        # the brass plate on the back of the strap
        "plate": back & (down > 0.006) & (down < STRAP - 0.006) & (np.abs(across) < 0.026),
        "opening": back & (((down - 0.085) / 0.022) ** 2 + (across / 0.021) ** 2 < 1),
    }


def black_picture(part, leather, wear_marks):
    colour = np.array((27, 26, 28)) / 255 * leather[..., None]
    colour = colour * (1 - wear_marks[..., None] * 0.5) + np.array((78, 68, 58)) / 255 * wear_marks[..., None] * 0.5
    palm, down, short, across = part["palm"], part["down"], part["short"], part["across"]
    colour[palm] *= 0.8
    # seams between the knuckle pads and across them, stitched pale
    pad = part["pad"]
    colour[pad & (np.abs(np.abs(across) - 0.019) < 0.0016)] *= 0.35
    colour[pad & (np.abs(across) < 0.0016)] *= 0.35
    colour[pad & (np.abs(down - 0.128) < 0.0014)] *= 0.4
    colour[part["back"] & (np.abs(down - 0.108) < 0.0012)] = np.array((74, 68, 62)) / 255
    strap = part["strap"]
    colour[strap] *= 0.82
    colour[strap & ((np.abs(down - 0.005) < 0.0012) | (np.abs(down - STRAP + 0.005) < 0.0012))] = np.array((82, 74, 66)) / 255
    colour[np.abs(down - STRAP) < 0.0018] *= 0.35
    plate = part["plate"]
    colour[plate] = (np.array((176, 132, 44)) / 255 * (0.55 + 0.55 * leather[plate])[..., None]
                     * (1 - wear_marks[plate][..., None] * 0.45))
    edge = plate & ((np.abs(across) > 0.0225) | (down < 0.0095) | (down > STRAP - 0.0095))
    colour[edge] *= 0.5
    colour[short < 0.007] *= 0.55
    return colour


def maroon_picture(part, leather, wear_marks):
    colour = np.array((84, 24, 28)) / 255 * leather[..., None]
    colour = colour * (1 - wear_marks[..., None] * 0.55) + np.array((138, 82, 68)) / 255 * wear_marks[..., None] * 0.55
    palm, down, short, across = part["palm"], part["down"], part["short"], part["across"]
    colour[palm] *= 0.75
    stitch = np.array((150, 98, 82)) / 255
    pad = part["pad"]
    for seam in (-0.02, 0.0, 0.02):
        colour[pad & (np.abs(across - seam) < 0.0014)] *= 0.4
    colour[pad & (np.abs(down - 0.112) < 0.001)] = stitch
    rim = ((down - 0.085) / 0.027) ** 2 + (across / 0.026) ** 2
    colour[part["back"] & (rim < 1)] *= 0.62
    colour[part["back"] & (np.abs(rim - 1) < 0.07)] = stitch
    strap = part["strap"]
    colour[strap] *= 0.85
    colour[strap & ((np.abs(down - 0.006) < 0.0011) | (np.abs(down - STRAP + 0.006) < 0.0011))] = stitch
    # the closing tab of the strap
    colour[strap & (np.abs(across - 0.012) < 0.0016) & ~part["palm"]] *= 0.35
    colour[np.abs(down - STRAP) < 0.0018] *= 0.35
    colour[short < 0.007] *= 0.55
    return colour


def colour_of(picture, is_open):
    """The glove's colour, and whether it is there at all, at places given as places_on_hand gives them."""
    leather_grain = 1 + (grain(SIZE, 220, 301) - 0.5) * 0.45 + (grain(SIZE, 30, 302) - 0.5) * 0.35
    wear_marks = np.clip((grain(SIZE, 24, 303) * 0.6 + grain(SIZE, 110, 304) * 0.4 - 0.56) * 3, 0, 1)

    def at(places, here):
        part = parts_of(places)
        colour = picture(part, leather_grain[here], wear_marks[here])
        return colour, np.where(part["opening"], 0.0, 1.0) if is_open else 1.0

    return at


def gloves(name, picture, roughness, is_open):
    hands, obj, mesh = glove_shell("Hands." + name, looks, FINGERS, CUFF)
    places = places_on_hand(mesh, hands)
    part = parts_of(places)
    stands_off = 0.0032 + 0.0012 * part["palm"]
    skin = lift_off_skin(mesh, stands_off + 0.0058 * part["pad"] + 0.0038 * part["strap"] + 0.0022 * part["plate"])
    mesh.materials.clear()
    mesh.materials.append(material_from(name, painted(mesh, places, colour_of(picture, is_open), is_open), roughness))
    turn_edges_down(mesh, skin)
    wear(obj, rig)

    bare = None
    if is_open:
        # the skin stays wherever it can be seen through the opening
        bare = np.zeros(len(basis), bool)
        for index, point in enumerate(basis):
            hand = hands[0] if point[0] > 0 else hands[1]
            offset = point - hand.wrist
            side = np.cross(hand.up_arm, hand.palm)
            across = offset @ side / np.linalg.norm(side)
            bare[index] = (offset @ hand.palm < 0.012
                           and ((CUFF - offset @ hand.up_arm - 0.085) / 0.04) ** 2 + (across / 0.038) ** 2 < 1)
    hides(body, name, skin_inside(hands, bare))
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


result = {
    "Gold strap gloves": gloves("Gold strap gloves", black_picture, 0.55, False),
    "Maroon gloves": gloves("Maroon gloves", maroon_picture, 0.42, True),
}

# Builds four kinds of hand wraps after the pictures in reference/legwear: taped knuckles over a black cuff,
# long wraps up the forearm, black wrist wraps and white hand wraps. Each is cut as a glove is, with the
# fingers free. Run in "Gambit fighters.blend".
import math
import os
import sys

import numpy as np

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
for module in ("part_building", "glove_shell"):
    sys.modules.pop(module, None)
from glove_shell import (  # noqa: E402
    glove_shell, lift_off_skin, painted, places_on_hand, skin_inside, turn_edges_down,
)
from part_building import body, grain, hides, looks, material_from, rig, wear  # noqa: E402

# Wraps end just past the knuckles.
FINGERS = {"Thumb": (2, 0.2), "Index": (1, 0.35), "Middle": (1, 0.35), "Ring": (1, 0.35), "Pinky": (1, 0.35)}
SIZE = 1024
# How far up the arm each reaches in metres, the colour of its cloth, and of the tape or cloth wound over it.
# tape_from is how far below the top edge the pale tape of a taped pair begins.
WRAPS = {
    "Maroon wraps": {"cuff": 0.125, "colour": (112, 30, 38)},
    "Taped wraps": {"cuff": 0.075, "colour": (30, 28, 30), "tape": (206, 192, 170), "tape_from": 0.092},
    "Long wraps": {"cuff": 0.19, "colour": (170, 154, 132)},
    "Black wrist wraps": {"cuff": 0.095, "colour": (33, 31, 33)},
    "White hand wraps": {"cuff": 0.062, "colour": (204, 196, 180)},
}
# How wide one turn of the cloth is, in metres.
TURN = 0.017


def winding(places):
    """Where each place lies across the turns of cloth, which cross the back and the palm at a slant."""
    palm, down, _, across = places.T
    slant = down + across * np.where(palm > 0, -0.55, 0.55)
    return slant / TURN % 1


def cloth_at(spec):
    weave = 1 + (grain(SIZE, 260, 601) - 0.5) * 0.35 + (grain(SIZE, 40, 602) - 0.5) * 0.25
    dirt = np.clip((grain(SIZE, 13, 603) * 0.6 + grain(SIZE, 70, 604) * 0.4 - 0.54) * 3, 0, 1)

    def at(places, here):
        colour = np.array(spec["colour"]) / 255 * weave[here][:, None]
        down, short = places[:, 1], places[:, 2]
        if "tape" in spec:
            tape = down > spec["tape_from"]
            colour[tape] = np.array(spec["tape"]) / 255 * weave[here][tape][:, None]
        turn = winding(places)
        # each turn is shaded towards the edge the next one covers
        colour = colour * (0.72 + 0.34 * np.sin(turn * math.pi))[:, None]
        colour[turn < 0.07] *= 0.45
        stain = dirt[here][:, None] * 0.5
        colour = colour * (1 - stain) + np.array((88, 66, 52)) / 255 * stain
        colour[short < 0.004] *= 0.7
        return colour, 1.0

    return at


def wraps(name, spec):
    hands, obj, mesh = glove_shell("Hands." + name, looks, FINGERS, spec["cuff"])
    places = places_on_hand(mesh, hands)
    # the turns stand proud of one another
    skin = lift_off_skin(mesh, 0.0026 + 0.0017 * np.sin(winding(places) * math.pi))
    mesh.materials.clear()
    mesh.materials.append(material_from(name, painted(mesh, places, cloth_at(spec))[..., :3], 0.9))
    turn_edges_down(mesh, skin)
    wear(obj, rig)
    hides(body, name, skin_inside(hands))
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)




result = {name: wraps(name, spec) for name, spec in WRAPS.items()}

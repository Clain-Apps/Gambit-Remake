# Gives the light and middle builds at fitness 5 the shape of trained muscle: fuller bellies with furrows
# between them, so that the fittest reads as slim and hard rather than skinny. The strongest already has
# it. Moves whatever is worn with them. Run in "Gambit fighters.blend"; a second run changes nothing.
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
from fighter_parts import add, coordinates, follow, shaped_points  # noqa: E402
from muscle_shapes import muscle_heights  # noqa: E402

DONE = "fittest defined"
# (strength, fitness): how large the muscles are, how large those of the arms, how deeply they are parted.
MUSCLE = {(1, 5): (0.36, 0.46, 0.75), (3, 5): (0.36, 0.46, 0.85)}


def define_fittest():
    collection = bpy.data.collections["Game fighter"]
    body, rig = collection.objects["Body"], collection.objects["FighterRig"]
    if body.data.get(DONE):
        return "already defined"
    names = [group.name.removeprefix("mixamorig:") for group in body.vertex_groups]
    shares = {name: np.zeros(len(body.data.vertices)) for name in names}
    for vertex in body.data.vertices:
        for held in vertex.groups:
            shares[names[held.group]][vertex.index] = held.weight
    worn = [
        obj for name in ("Game fighter", "Fighter looks") for obj in bpy.data.collections[name].objects
        if obj != body and obj.type == "MESH" and obj.data.shape_keys
    ]
    keys = body.data.shape_keys.key_blocks
    basis = coordinates(keys["Basis"])
    middle = shaped_points(body)
    triangles = np.array([list(polygon.vertices)[:3] for polygon in body.data.polygons])
    edges = np.array([edge.vertices for edge in body.data.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=len(basis)), 1)[:, None]
    furthest = {}
    for (strength, fitness), (size, arm_size, parting) in MUSCLE.items():
        name = f"physique_s{strength}_f{fitness}"
        points = middle + coordinates(keys[name]) - basis
        # Which way is out of the skin, evened over the neighbours so that no point sticks out on its own.
        corners = points[triangles]
        faces = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
        out = np.zeros_like(points)
        for corner in range(3):
            np.add.at(out, triangles[:, corner], faces)
        for _ in range(6):
            total = np.zeros_like(out)
            np.add.at(total, both_ways[:, 0], out[both_ways[:, 1]])
            out = (out + total / neighbours) / 2
        out /= np.maximum(np.linalg.norm(out, axis=1), 1e-9)[:, None]
        heights = muscle_heights(rig, points, shares, size, arm_size, parting)[0]
        # The mesh is too coarse for a furrow as sharp as this: left alone it breaks into jagged creases.
        for _ in range(3):
            total = np.zeros_like(heights)
            np.add.at(total, both_ways[:, 0], heights[both_ways[:, 1]])
            heights = (heights + total / neighbours[:, 0]) / 2
        moved = out * heights[:, None]
        add(body, [name], moved)
        for obj in worn:
            follow([obj], [name], points, moved)
        furthest[name] = round(float(np.linalg.norm(moved, axis=1).max()) * 1000)
    body.data[DONE] = True
    return {"furthest_moved_mm": furthest}


result = {"defined": define_fittest()}
print(result)

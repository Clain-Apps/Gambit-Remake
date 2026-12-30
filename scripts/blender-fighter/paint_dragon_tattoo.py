# Paints the dragon tattoo over the right chest, shoulder and upper arm, lifted out of the artwork in
# reference/dragon. The fighter is stood like the man in the artwork, seen from the same side, and bent
# onto the picture at places both of them have, such as the nipples and the elbow. Run in "Gambit
# fighters.blend". The picture lands in the tattoos folder beside it, for the Gambit panel to find.
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.modules.pop("skin_painting", None)
from skin_painting import blurred, body, paint_layer, rig, save, weight_of  # noqa: E402

# How far round to the fighter's right the artwork is seen from.
SEEN_FROM = np.radians(33)
# Places in the artwork, in its own pixels, are read off a three times enlargement of this corner of it.
CORNER, ENLARGED = np.array((40.0, 200.0)), 3
# An outline that holds the tattoo's ink, so that shadows and the background are not taken for it.
OUTLINE = (
    (625, 310), (660, 325), (715, 345), (725, 315), (810, 340), (875, 385), (935, 450), (975, 455), (1020, 510),
    (1075, 505), (1195, 640), (1205, 735), (1150, 790), (1105, 800), (1095, 870), (1030, 885), (940, 835),
    (855, 815), (745, 815), (700, 780), (660, 720), (610, 695), (550, 730), (495, 800), (515, 860), (545, 930),
    (550, 1010), (525, 1100), (485, 1180), (420, 1230), (330, 1280), (270, 1300), (265, 1350), (335, 1450),
    (370, 1540), (325, 1525), (240, 1470), (160, 1435), (125, 1395), (122, 1300), (135, 1180), (140, 1080),
    (145, 990), (165, 900), (185, 820), (188, 720), (200, 660), (235, 600), (290, 510), (340, 430), (440, 378),
    (550, 365),
)
# Where each place lies in the enlargement.
NIPPLES = {"Right": (907, 867), "Left": (1420, 915)}
NOTCH, NAVEL = (1085, 440), (1195, 1515)
SHOULDER_TOP = (455, 372)
# Outer and inner edge of the right upper arm, by how far down it from the shoulder to the elbow.
ARM_EDGES = {0.3: ((200, 690), (590, 800)), 0.55: ((150, 940), (540, 990)), 0.8: ((132, 1180), (500, 1160))}
ELBOW = (225, 1500)


def paint_dragon_tattoo():
    def bone_place(name):
        return np.array(rig.matrix_world @ rig.pose.bones[f"mixamorig:{name}"].head)

    def on_screen(places):
        across = np.array((np.cos(SEEN_FROM), -np.sin(SEEN_FROM), 0.0))
        return np.stack((places @ across, places[..., 2]), -1)

    def evaluated():
        mesh = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        places = np.array([body.matrix_world @ v.co for v in mesh.vertices])
        normals = np.array([v.normal for v in mesh.vertices])
        polygons = [list(p.vertices) for p in mesh.polygons]
        return places, normals, polygons

    def artwork_ink():
        image = bpy.data.images.load(bpy.path.abspath("//reference/dragon/fighter.webp"), check_existing=True)
        width, height = image.size
        colour = np.array(image.pixels[:], np.float32).reshape(height, width, 4)[::-1, :, :3]
        light = colour @ np.array((0.3, 0.55, 0.15), np.float32)
        y, x = np.mgrid[0:height, 0:width].astype(float)
        inked = np.zeros((height, width), bool)
        outline = [CORNER + np.array(p) / ENLARGED for p in OUTLINE]
        for (x1, y1), (x2, y2) in zip(outline, outline[1:] + outline[:1]):
            if y1 != y2:
                inked ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
        # The bare skin's lightness under the ink, judged from the skin round about it.
        skin = (light > 0.27).astype(np.float32)
        around = blurred(light * skin, 16) / np.maximum(blurred(skin, 16), 1e-3)
        return np.clip((0.8 - light / np.maximum(around, 0.25)) / 0.28, 0, 1) * inked

    # A thin-plate spline: bends one flat picture onto another so that every pair of places meets.
    def bent(from_places, to_places):
        def kernel(a, b):
            squared = ((a[:, None] - b[None]) ** 2).sum(-1)
            return squared * np.log(np.maximum(squared, 1e-12))

        count = len(from_places)
        flat = np.hstack((np.ones((count, 1)), from_places))
        system = np.block([[kernel(from_places, from_places) + 1e-4 * np.eye(count), flat],
                           [flat.T, np.zeros((3, 3))]])
        solved = np.linalg.solve(system, np.vstack((to_places, np.zeros((3, 2)))))
        return lambda places: kernel(places, from_places) @ solved[:count] + np.hstack(
            (np.ones((len(places), 1)), places)) @ solved[count:]

    def landmarks(places):
        arm = weight_of("RightArm", "RightForeArm") > 0.5
        front = places[:, 1]
        screen = on_screen(places)

        def frontmost(x, z):
            near = (np.hypot(places[:, 0] - x, places[:, 2] - z) < 0.012) & (front < 0)
            return screen[near][front[near].argmin()]

        pairs = [(frontmost(-0.094, 1.296), NIPPLES["Right"]), (frontmost(0.094, 1.296), NIPPLES["Left"]),
                 (frontmost(0.0, 1.46), NOTCH), (frontmost(0.0, 1.11), NAVEL)]
        shoulder, elbow = bone_place("RightArm"), bone_place("RightForeArm")
        along = (places - shoulder) @ (elbow - shoulder) / ((elbow - shoulder) @ (elbow - shoulder))
        for share, (outer, inner) in ARM_EDGES.items():
            ring = screen[arm & (np.abs(along - share) < 0.05)]
            pairs += [(ring[ring[:, 0].argmin()], outer), (ring[ring[:, 0].argmax()], inner)]
        top = (np.abs(places[:, 0] - shoulder[0]) < 0.015) & (np.abs(places[:, 1] - shoulder[1]) < 0.04)
        pairs += [(screen[top][places[top, 2].argmax()], SHOULDER_TOP), (on_screen(elbow), ELBOW)]
        return (np.array([p[0] for p in pairs]),
                np.array([CORNER + np.array(p[1]) / ENLARGED for p in pairs]))

    keys = body.data.shape_keys.key_blocks
    worn = {key.name: key.value for key in keys if key.name.startswith("physique_")}
    hidden = [m for m in body.modifiers if m.type != "ARMATURE" and m.show_viewport]
    action, pose_position = rig.animation_data.action, rig.data.pose_position
    for name in worn:
        keys[name].value = 0
    for modifier in hidden:
        modifier.show_viewport = False
    try:
        rig.animation_data.action = None
        rig.data.pose_position = "POSE"
        for bone in rig.pose.bones:
            bone.matrix_basis.identity()
        bpy.context.view_layer.update()
        # The right arm hangs a little away from the side, as in the artwork.
        arm = rig.pose.bones["mixamorig:RightArm"]
        now = (rig.pose.bones["mixamorig:RightForeArm"].head - arm.head).normalized()
        turn = now.rotation_difference(Vector((-0.22, 0.0, -1.0)).normalized()).to_matrix().to_4x4()
        arm.matrix = Matrix.Translation(arm.head) @ turn @ Matrix.Translation(-arm.head) @ arm.matrix
        bpy.context.view_layer.update()

        places, normals, polygons = evaluated()
        bend = bent(*landmarks(places))
        towards = np.array((-np.sin(SEEN_FROM), -np.cos(SEEN_FROM), 0.0))
        surface = BVHTree.FromPolygons([Vector(p) for p in places], polygons)
        # What the artwork cannot show because something is in front of it gets no ink.
        seen = np.array([
            surface.ray_cast(Vector(p + towards * 0.006), Vector(towards))[0] is None for p in places
        ])
        arm_share = np.clip(weight_of("RightShoulder", "RightArm", "RightForeArm"), 0, 1)
        allowed = seen * np.clip((normals @ towards + 0.3) / 0.3, 0, 1)
        allowed *= 1 - np.clip(weight_of("Head", "Neck") * 2 - 0.6, 0, 1)
        allowed *= (places[:, 0] < 0.07) & (places[:, 2] > 0.9)
        values = np.concatenate((bend(on_screen(places)), allowed[:, None], arm_share[:, None]), 1)
    finally:
        for name, value in worn.items():
            keys[name].value = value
        for modifier in hidden:
            modifier.show_viewport = True
        for bone in rig.pose.bones:
            bone.matrix_basis.identity()
        rig.animation_data.action, rig.data.pose_position = action, pose_position

    ink = artwork_ink()
    height, width = ink.shape

    def colour_at(at):
        x, y = np.clip(at[:, 0], 0, width - 1.001), np.clip(at[:, 1], 0, height - 1.001)
        left, top = x.astype(int), y.astype(int)
        right_share, down_share = x - left, y - top
        here = (ink[top, left] * (1 - right_share) * (1 - down_share)
                + ink[top, left + 1] * right_share * (1 - down_share)
                + ink[top + 1, left] * (1 - right_share) * down_share
                + ink[top + 1, left + 1] * right_share * down_share)
        # The trunk takes no ink from the part of the picture where the arm is.
        beside = np.interp(y, (467, 583, 650, 720), (237, 207, 185, 170))
        here = np.where((at[:, 3] < 0.25) & (y > 467) & (x < beside), 0, here)
        colour = np.empty((len(at), 4), np.float32)
        colour[:, :3] = (0.018, 0.018, 0.024)
        colour[:, 3] = np.clip((here - 0.05) * 1.7, 0, 0.97) * np.clip(at[:, 2], 0, 1)
        return colour

    save(paint_layer(colour_at, values), "tattoos", "Dragon")
    return "painted"


result = {"tattoo": paint_dragon_tattoo()}

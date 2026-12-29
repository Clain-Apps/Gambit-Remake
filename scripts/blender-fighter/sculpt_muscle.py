# Gives the strong and the lean corner fighters what MPFB's targets cannot: large muscle bellies for
# strength, and the furrows between muscles for fitness. make_fighter.py runs this after
# build_game_fighter.py, with its namespace passed in as `build`.
import bmesh
import bpy
import numpy as np

# corner: (how large the muscles are, how large those of the arms are, how deeply they are separated). The biggest man gets his size from the targets in build_game_fighter.py, so little is added here.
MUSCLE_BY_CORNER = {(5, 5): (0.15, 0.45, 1.25), (5, 1): (0.9, 0.45, 0.0), (1, 5): (0.1, 0.1, 0.7)}
# Where a big soft man carries his fat besides the belly, mirrored: the same numbers as a trunk muscle.
SOFT_FAT = ((0.140, 1.090, 0.080, 0.070, 0.038, "side"), (0.090, 1.095, 0.085, 0.065, 0.024, "back"),
            (0.045, 1.085, 0.095, 0.075, 0.022, "front"))

# Muscles of a limb: (how far along the bone, angle round it, length, angular width, height in metres).
# Angles are in degrees: 0 is the front, 90 the outer side, 180 the back.
LIMB_MUSCLES = {
    "Arm": ((0.10, 90, 0.28, 100, 0.039), (0.54, 0, 0.20, 60, 0.020), (0.42, 180, 0.25, 70, 0.022)),
    "ForeArm": ((0.24, 60, 0.26, 130, 0.025), (0.30, 250, 0.28, 110, 0.020)),
    "UpLeg": ((0.42, 75, 0.32, 70, 0.042), (0.45, 0, 0.32, 60, 0.034), (0.83, 320, 0.15, 65, 0.042), (0.93, 0, 0.12, 400, 0.009),
              (0.42, 180, 0.32, 75, 0.028)),
    "Leg": ((0.30, 150, 0.25, 70, 0.007), (0.30, 220, 0.25, 70, 0.007), (0.34, 50, 0.30, 60, 0.006), (0.66, 0, 0.45, 400, 0.014)),
}
# Furrows along a limb: (angle, from, to, depth).
LIMB_FURROWS = {
    "Arm": ((95, 0.40, 0.82, 0.012), (265, 0.38, 0.82, 0.009), (40, 0.24, 0.40, 0.007)),
    "ForeArm": ((20, 0.08, 0.55, 0.004),),
    "UpLeg": ((38, 0.30, 0.82, 0.008), (345, 0.55, 0.85, 0.006), (130, 0.30, 0.80, 0.006)),
    "Leg": ((185, 0.14, 0.36, 0.007), (80, 0.20, 0.70, 0.004)),
}
# The biggest man's limbs, in the same numbers. Arm: a shoulder muscle that ends in a point,
# the biceps, and the outer and inner heads of the triceps. UpLeg: the muscles that end just above
# the knee. Leg: two heads of the calf that end sharply halfway
# down, a lean shin and ankle, and the tendon standing out above the heel.
BIG_LIMB_MUSCLES = {
    "Arm": ((0.14, 90, 0.17, 75, 0.017), (0.55, 350, 0.19, 42, 0.022), (0.42, 145, 0.20, 40, 0.012),
            (0.46, 215, 0.24, 42, 0.013), (0.70, 82, 0.16, 26, 0.005), (0.84, 180, 0.10, 50, -0.003)),
    "UpLeg": ((0.87, 315, 0.09, 42, 0.012), (0.80, 50, 0.11, 38, 0.009)),
    "ForeArm": ((0.28, 55, 0.28, 32, 0.008), (0.36, 125, 0.28, 30, 0.006), (0.34, 270, 0.28, 60, 0.005)),
    "Leg": ((0.27, 140, 0.18, 45, 0.013), (0.33, 212, 0.17, 38, 0.007), (0.30, 180, 0.18, 45, 0.010),
            (0.58, 175, 0.16, 70, 0.005), (0.30, 270, 0.20, 45, -0.006),
            (0.30, 45, 0.24, 35, 0.009), (0.78, 0, 0.16, 400, 0.002), (0.82, 180, 0.14, 22, 0.006)),
}
BIG_LIMB_FURROWS = {
    "Arm": ((98, 0.52, 0.78, 0.007), (268, 0.46, 0.80, 0.008)),
    "UpLeg": LIMB_FURROWS["UpLeg"],
    "ForeArm": ((90, 0.10, 0.70, 0.008), (18, 0.08, 0.60, 0.007), (165, 0.08, 0.80, 0.007), (225, 0.14, 0.60, 0.005)),
    "Leg": ((95, 0.20, 0.66, 0.006), (285, 0.22, 0.62, 0.005), (150, 0.70, 0.92, 0.003), (212, 0.70, 0.92, 0.003)),
}
# Muscle edges that curve round the limb: (depth, the (how far along the bone, angle) points the edge runs through).
# Arm: the point of the shoulder muscle, the horseshoe of the triceps, the lower end of the biceps. Leg: the split
# between the two heads of the calf, and their rounded lower ends.
BIG_LIMB_EDGES = {
    "Arm": ((0.0065, ((0.08, 30), (0.30, 56), (0.54, 88), (0.32, 122), (0.10, 150))),
            (0.008, ((0.40, 118), (0.60, 128), (0.74, 152), (0.66, 180), (0.76, 204), (0.60, 232), (0.40, 240))),
            (0.0035, ((0.56, 62), (0.76, 48), (0.88, 8), (0.78, 318), (0.60, 300)))),
    "Leg": ((0.008, ((0.10, 185), (0.30, 185), (0.44, 185))),
            (0.0055, ((0.26, 112), (0.42, 130), (0.49, 156), (0.44, 185), (0.54, 212), (0.46, 242), (0.28, 262)))),
}
# Veins of the biggest man: the (how far along the bone, angle) points each one runs through.
VEINS = {
    "Arm": (((0.30, 20), (0.60, 32), (0.90, 10)),),
    "ForeArm": (((0.08, 5), (0.35, 35), (0.70, 70), (0.95, 80)), ((0.12, 320), (0.45, 345), (0.90, 20)),
                ((0.35, 35), (0.60, 10), (0.90, 350))),
    "Leg": (((0.12, 300), (0.45, 262), (0.90, 305)), ((0.30, 110), (0.60, 65), (0.88, 25))),
}
# Muscles of the trunk, mirrored: (x, height, width, tall, height in metres, which side of the body).
TRUNK_MUSCLES = (
    (0.095, 1.370, 0.090, 0.062, 0.036, "front"),
    (0.090, 1.490, 0.085, 0.065, 0.046, "any"),
    (0.160, 1.265, 0.065, 0.125, 0.032, "side"),
    (0.085, 1.385, 0.085, 0.085, 0.022, "back"),
    (0.052, 1.150, 0.035, 0.100, 0.010, "back"),
    (0.085, 0.905, 0.075, 0.075, 0.022, "back"),
    (0.115, 1.115, 0.055, 0.095, 0.017, "side"),
)
# Furrows of the trunk, mirrored: (side of the body, depth, the (x, height) points the line runs through).
TRUNK_FURROWS = (
    ("front", 0.009, ((0.0, 1.31), (0.0, 1.45))),
    ("front", 0.013, ((0.0, 1.285), (0.085, 1.262), (0.160, 1.325))),
    ("front", 0.007, ((0.0, 1.04), (0.0, 1.31))),
    ("front", 0.007, ((0.0, 1.135), (0.066, 1.140))),
    ("front", 0.007, ((0.0, 1.195), (0.068, 1.200))),
    ("front", 0.007, ((0.0, 1.255), (0.066, 1.262))),
    ("front", 0.007, ((0.075, 1.300), (0.074, 1.150), (0.050, 1.010))),
    ("front", 0.006, ((0.125, 1.045), (0.030, 0.940))),
    ("front", 0.005, ((0.100, 1.262), (0.150, 1.292))),
    ("front", 0.005, ((0.095, 1.218), (0.142, 1.248))),
    ("back", 0.013, ((0.0, 1.06), (0.0, 1.47))),
    ("back", 0.008, ((0.030, 1.270), (0.135, 1.335))),
    ("back", 0.008, ((0.030, 1.110), (0.140, 1.255))),
    ("back", 0.007, ((0.0, 1.245), (0.070, 1.405), (0.150, 1.455))),
)


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


# How far points on a limb are from an edge drawn on its skin, in metres.
def distance_to_edge(edge, along, angle, distance, length):
    nearest = np.full(len(along), np.inf)
    radius = np.radians(1) * np.maximum(distance, 0.02)

    def turn(degrees):
        return (degrees + 180) % 360 - 180

    for (first, first_angle), (last, last_angle) in zip(edge, edge[1:]):
        down, across = (along - first) * length, turn(angle - first_angle) * radius
        step_down, step_across = (last - first) * length, turn(last_angle - first_angle) * radius
        share = np.clip((down * step_down + across * step_across) / (step_down ** 2 + step_across ** 2), 0, 1)
        nearest = np.minimum(nearest, np.hypot(down - share * step_down, across - share * step_across))
    return nearest


def sculpt_muscle(build):
    collection = bpy.data.collections[build["COLLECTION"]]
    rig = collection.objects["FighterRig"]
    body, shorts, wraps = (collection.objects[name] for name in ("Body", "Shorts", "Wraps"))

    # Halves the faces of the trunk and limbs, which are too coarse to hold a furrow. Splitting straight
    # leaves every existing shape exactly as it was.
    def refine(obj, keep_coarse):
        coarse = {group.index for group in obj.vertex_groups if any(part in group.name for part in keep_coarse)}
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        deform = bm.verts.layers.deform.verify()
        fine = {v for v in bm.verts if sum(w for index, w in v[deform].items() if index in coarse) < 0.5}
        edges = [e for e in bm.edges if all(v in fine for v in e.verts)]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, use_grid_fill=True)
        bm.to_mesh(obj.data)
        bm.free()
        for polygon in obj.data.polygons:
            polygon.use_smooth = True

    def bone_shares(obj):
        rows = build["group_weights"](obj)
        names = sorted({name for row in rows for name in row})
        return {name.split(":")[1]: np.array([row.get(name, 0) for row in rows]) for name in names}

    def normals_of(mesh, points):
        copy = mesh.copy()
        temporary = bpy.data.objects.new("normals", copy)
        temporary.shape_key_clear()
        copy.vertices.foreach_set("co", np.asarray(points, np.float32).ravel())
        copy.update()
        normals = np.array([vertex.normal for vertex in copy.vertices])
        bpy.data.objects.remove(temporary)
        bpy.data.meshes.remove(copy)
        normals = build["smooth_field"](mesh, normals, 6)
        return normals / np.maximum(np.linalg.norm(normals, axis=1), 1e-9)[:, None]

    # Smoothing that goes back and forth takes the knots out without wasting the limb away.
    def rounded(mesh, points, share):
        edges = np.array([edge.vertices for edge in mesh.edges])
        ends = np.concatenate((edges, edges[:, ::-1]))
        count = np.maximum(np.bincount(ends[:, 0], minlength=len(points)), 1)[:, None]
        for _ in range(30):
            for step in (0.6, -0.62):
                total = np.zeros_like(points)
                np.add.at(total, ends[:, 0], points[ends[:, 1]])
                points = points + step * share[:, None] * (total / count - points)
        return points

    # Where each point lies on each limb: how far along the bone, the angle round it, how far from it, and how
    # much the point belongs to that limb.
    def along_limbs(points, shares):
        x = points[:, 0]
        for side, sign in (("Left", 1), ("Right", -1)):
            for part in LIMB_MUSCLES:
                bone = rig.data.bones[f"mixamorig:{side}{part}"]
                start, end = np.array(bone.head_local), np.array(bone.tail_local)
                length = np.linalg.norm(end - start)
                axis = (end - start) / length
                along = (points - start) @ axis / length
                out = points - start - np.outer(along * length, axis)
                distance = np.linalg.norm(out, axis=1)
                front = np.array((0.0, -1.0, 0.0)) - axis * -axis[1]
                front /= np.linalg.norm(front)
                outer = np.array((float(sign), 0.0, 0.0)) - axis * axis[0] * sign
                outer -= front * (outer @ front)
                outer /= np.linalg.norm(outer)
                angle = np.degrees(np.arctan2(out @ outer, out @ front)) % 360
                # The shoulder muscle sits partly on the shoulder bone, so it counts as arm.
                extra = (f"{side}Shoulder",) if part == "Arm" else ()
                mine = np.clip(sum(shares.get(name, 0 * x) for name in (f"{side}{part}", *extra)) * 1.5, 0, 1) * ramp(distance, 0.2, 0.15)
                yield side, part, along, angle, distance, mine, length

    # How far each point moves out from the skin, for muscles of the given size and separation.
    def muscle_heights(points, shares, size, arm_size, definition, big_limbs=False):
        nothing = np.zeros(len(points))
        x, y, z = points.T
        swell, furrow = nothing.copy(), nothing.copy()

        def share_of(*names):
            return sum((shares.get(name, nothing) for name in names), nothing.copy())

        for side, part, along, angle, distance, mine, length in along_limbs(points, shares):
            muscles = LIMB_MUSCLES[part]
            # A folded arm presses its two halves together, so the bulk thins out into the elbow.
            if part in ("Arm", "ForeArm"):
                elbow = np.array(rig.data.bones[f"mixamorig:{side}ForeArm"].head_local)
                mine = mine * (1 - 0.75 * np.exp(-(np.linalg.norm(points - elbow, axis=1) / 0.100) ** 2))

            def turned(target):
                return (angle - target + 180) % 360 - 180

            # Even a slim man who trains has a shape to his calves.
            of_size = arm_size if part in ("Arm", "ForeArm") else max(size, 0.45) if part == "Leg" else size
            furrows = LIMB_FURROWS[part]
            if big_limbs and part in BIG_LIMB_MUSCLES:
                of_size, muscles, furrows = 1.0, BIG_LIMB_MUSCLES[part], BIG_LIMB_FURROWS[part]
            for place, towards, long, wide, height in muscles:
                swell += of_size * mine * height * np.exp(-((along - place) / long) ** 2 - (turned(towards) / wide) ** 2)
            for towards, first, last, depth in furrows:
                across = np.radians(turned(towards)) * np.maximum(distance, 0.02)
                reach = ramp(along, first - 0.08, first + 0.04) * ramp(along, last + 0.08, last - 0.04)
                furrow += mine * depth * reach * np.exp(-(across / (0.010 * max(definition, 1))) ** 2)
            if big_limbs:
                for depth, edge in BIG_LIMB_EDGES.get(part, ()):
                    furrow += mine * depth * np.exp(-(distance_to_edge(edge, along, angle, distance, length) / 0.012) ** 2)

        trunk = np.clip(share_of("Hips", "Spine", "Spine1", "Spine2", "Neck", "LeftShoulder", "RightShoulder")
                        + 0.6 * share_of("LeftUpLeg", "RightUpLeg") * ramp(z, 0.82, 0.9), 0, 1)
        facing = {"front": ramp(y, -0.02, -0.07), "back": ramp(y, 0.0, 0.05), "any": np.ones(len(points)),
                  "side": ramp(y, -0.08, -0.02)}
        across = np.abs(x)
        for centre, height_at, wide, tall, height, which in TRUNK_MUSCLES:
            swell += size * trunk * facing[which] * height * np.exp(-((across - centre) / wide) ** 2
                                                            - ((z - height_at) / tall) ** 2)
        swell += size * 0.011 * shares.get("Neck", nothing) * ramp(z, 1.61, 1.53)

        places = np.stack((across, z), axis=1)
        for which, depth, line in TRUNK_FURROWS:
            nearest = np.full(len(points), np.inf)
            for first, last in zip(line, line[1:]):
                first, step = np.array(first), np.array(last) - np.array(first)
                share = np.clip((places - first) @ step / (step @ step), 0, 1)
                nearest = np.minimum(nearest, np.linalg.norm(places - first - share[:, None] * step, axis=1))
            furrow += trunk * facing[which] * depth * np.exp(-(nearest / 0.011) ** 2)

        return swell - definition * furrow * (1 + 0.3 * size), furrow

    refine(body, ("Head", "Hand", "Foot", "Toe"))
    for obj in (body, shorts, wraps):
        shares = bone_shares(obj)
        for corner, (size, arm_size, definition) in MUSCLE_BY_CORNER.items():
            key = obj.data.shape_keys.key_blocks[f"physique_s{corner[0]}_f{corner[1]}"]
            points = np.empty(len(obj.data.vertices) * 3, np.float32)
            key.data.foreach_get("co", points)
            points = points.reshape(-1, 3).astype(np.float64)
            # Large targets stretch the faces until the outline shows corners, and push the bottom of the chest out
            # to a point. Both are rounded off before the furrows are cut.
            if obj is body and corner == (5, 5):
                limbs = sum(shares.get(side + part, 0) for side in ("Left", "Right") for part in ("Arm", "ForeArm", "Leg"))
                points = rounded(obj.data, points, np.clip(limbs, 0, 1) * 0.8)
                x, y, z = points.T
                trunk = (1 - np.clip(limbs, 0, 1)) * ramp(y, -0.05, -0.10)
                # The bottom of the chest is smoothed, and then the whole front follows a man's profile: fullest
                # high up, and running into the ribs with a small step.
                chest = trunk * np.exp(-((np.abs(x) - 0.09) / 0.075) ** 4)
                points = rounded(obj.data, points, 0.8 * chest * np.exp(-((z - 1.30) / 0.05) ** 4))
                # The two columns of muscle beside the lower spine.
                columns = np.exp(-((np.abs(x) - 0.038) / 0.022) ** 2) * ramp(z, 0.96, 1.04) * ramp(z, 1.26, 1.14) * ramp(y, 0.0, 0.04)
                points = points + np.outer(columns * (1 - np.clip(limbs, 0, 1)), (0.0, 0.010, 0.0))
                forward = np.interp(z, (1.06, 1.16, 1.20, 1.24, 1.275, 1.30, 1.34, 1.38, 1.41, 1.44, 1.48, 1.52),
                                    (0.0, 0.007, 0.010, 0.010, 0.0, -0.013, -0.014, -0.006, 0.004, 0.009, 0.006, 0.0))
                # The nipples stood out as points once the chest behind them was smooth.
                spot = np.exp(-(((np.abs(x) - 0.094) ** 2 + (z - 1.296) ** 2) / 0.022 ** 2))
                points = rounded(obj.data, points, 0.9 * trunk * spot)
                forward = forward - 0.004 * spot
                points = points - np.outer(chest * forward, (0.0, 1.0, 0.0))
                # The upper arm is fullest in its middle and narrows steadily into the elbow.
                for side in ("Left", "Right"):
                    start, end = (np.array(rig.data.bones[f"mixamorig:{side}{part}"].head_local) for part in ("Arm", "ForeArm"))
                    axis = (end - start) / np.linalg.norm(end - start)
                    along = (points - start) @ axis / np.linalg.norm(end - start)
                    out = points - start - np.outer((points - start) @ axis, axis)
                    share = np.clip(shares[f"{side}Arm"] + shares[f"{side}ForeArm"], 0, 1)
                    radius = np.linalg.norm(out, axis=1)
                    steps = np.linspace(0.35, 1.0, 14)
                    weights = share * np.exp(-((along[None] - steps[:, None]) / 0.04) ** 2)
                    now = (weights * radius).sum(axis=1) / weights.sum(axis=1)
                    wanted = np.interp(steps, (0.35, 0.50, 0.65, 0.80, 0.92, 1.0), (now[0], 0.085, 0.082, 0.073, 0.067, 0.065))
                    change = np.interp(along, steps, wanted / now - 1) * ramp(along, 0.32, 0.48) * ramp(along, 1.12, 1.0)
                    points = points + out * (change * share)[:, None]
                # The shoulders slope down from the neck instead of standing square.
                points = points - np.outer(ramp(np.abs(x), 0.13, 0.24) * ramp(z, 1.36, 1.45), (0.0, 0.0, 0.006))
            # Cloth and wraps swell with what is under them, but show none of its furrows.
            heights = muscle_heights(points, shares, size, arm_size, definition if obj is body else 0.0,
                                     big_limbs=corner == (5, 5))[0]
            # The finger-shaped muscles over his ribs, between the chest and the back.
            if obj is body and corner == (5, 5):
                y, z = points[:, 1], points[:, 2]
                flank = ramp(np.abs(points[:, 0]), 0.10, 0.13) * np.clip(sum(
                    shares.get(name, 0 * heights) for name in ("Spine", "Spine1", "Spine2")), 0, 1)
                for forward, height_at in ((-0.075, 1.272), (-0.062, 1.236), (-0.050, 1.200), (-0.040, 1.164)):
                    slope = z - height_at - 0.5 * (y - forward)
                    heights = heights + flank * 0.008 * np.exp(-((y - forward) / 0.035) ** 2 - (slope / 0.011) ** 2)
            # A soft body carries the same bulk as one smooth layer, with no muscle showing its own outline.
            if not definition:
                heights = build["smooth_field"](obj.data, heights[:, None], 45)[:, 0]
                trunk = sum(shares.get(name, 0 * heights) for name in ("Hips", "Spine", "Spine1"))
                for centre, height_at, wide, tall, height, which in SOFT_FAT:
                    y = points[:, 1]
                    behind = (ramp(y, -0.08, -0.02) if which == "side" else
                              ramp(y, 0.0, 0.05) if which == "back" else ramp(y, -0.02, -0.07))
                    heights = heights + np.clip(trunk, 0, 1) * behind * height * np.exp(
                        -((np.abs(points[:, 0]) - centre) / wide) ** 2 - ((points[:, 2] - height_at) / tall) ** 2)
            # Cloth hangs over the thigh rather than following every bit of it out.
            if obj is shorts:
                heights = heights * (1 - 0.6 * ramp(points[:, 2], 0.95, 0.8))
                # Smoothed, or the cloth creases wherever one muscle ends and the next begins.
                heights = build["smooth_field"](obj.data, heights[:, None], 30)[:, 0]
            # The bigger fists would show through the wraps where the weave is thinnest.
            if obj is wraps and corner == (5, 5):
                heights = heights + 0.005
            moved = points + normals_of(obj.data, points) * heights[:, None]
            # The soft man's arms and shoulders are rounded off, so that no muscle keeps a hard outline.
            if obj is body and not definition:
                moved = rounded(obj.data, moved, np.clip(sum(shares.get(name, 0 * heights) for name in (
                    "LeftArm", "RightArm", "LeftShoulder", "RightShoulder", "Spine2")), 0, 1))
            # Skin that now reaches through the shorts is drawn back under them, which leaves the cloth smooth.
            if obj is shorts:
                skin = body.data.shape_keys.key_blocks[key.name]
                under = np.array([point.co for point in skin.data], np.float64)
                covered = build["below_waistband"](shorts, moved, under)
                polygons = [list(polygon.vertices) for polygon in shorts.data.polygons]
                under = build["tuck_under"](body.data, under, moved, polygons, covered)
                skin.data.foreach_set("co", np.asarray(under, np.float32).ravel())
            key.data.foreach_set("co", np.asarray(moved, np.float32).ravel())
        obj.data.update()

    def shape_triceps(basis, points, strength, fitness):
        # Measure along the resting upper arm so the same skin moves on every build.
        x, back, height = basis.T
        across = np.abs(x) - 0.173
        along = 0.66 * across - 0.75 * (height - 1.423)
        outside = 0.75 * across + 0.66 * (height - 1.423)
        rear = ramp(back, -0.022, 0.035) * ramp(across, 0.012, 0.065)
        tone = (fitness - 1) / 4
        mass = (strength - 1) / 4
        belly = np.maximum(0, 1 - ((along - 0.155) / 0.096) ** 2) ** 2
        taper = np.maximum(0, 1 - ((along - 0.115) / 0.067) ** 2) ** 2
        ridge = np.exp(-((outside - 0.027) / 0.026) ** 2)
        shaped = points.copy()
        shaped[:, 1] += rear * (0.5 + 0.5 * mass) * (
            belly * (0.013 - tone * 0.006 + tone * 0.006 * ridge) - taper * tone * 0.012
        )
        return shaped

    keys = body.data.shape_keys.key_blocks
    basis = np.array([vertex.co for vertex in keys[0].data])
    builds = {f"physique_s{s}_f{f}": (s, f) for s in (1, 3, 5) for f in (1, 3, 5)}
    for key in keys:
        strength, fitness = builds.get(key.name, (3, 3))
        points = np.array([vertex.co for vertex in key.data])
        shaped = shape_triceps(basis, points, strength, fitness)
        if strength == fitness == 5:
            x, y, z = basis.T
            rear = ramp(abs(x), 0.19, 0.25) * ramp(y, -0.03, 0.02) * ramp(z, 1.21, 1.29) * ramp(z, 1.44, 1.37)
            shaped += (build["smooth_field"](body.data, shaped, 4) - shaped) * rear[:, None]
        key.data.foreach_set("co", shaped.astype("f").ravel())
        if key == keys[0]:
            body.data.vertices.foreach_set("co", shaped.astype("f").ravel())
    body.data.update()

    # The mesh is too coarse for the sharp edges of a lean man's muscles, their fibres and his veins, so these are
    # drawn into a picture that the skin shades by: red is the height, green how much a hollow is darkened.
    def draw_fine_relief():
        dense = body.copy()
        dense.data = body.data.copy()
        bpy.context.scene.collection.objects.link(dense)
        for modifier in list(dense.modifiers):
            dense.modifiers.remove(modifier)
        basis = np.array([vertex.co for vertex in body.data.vertices], np.float64)
        big = np.array([point.co for point in body.data.shape_keys.key_blocks["physique_s5_f5"].data], np.float64)
        # A limb is round, so all of it stands out from its surroundings: only the difference along it counts.
        below = np.einsum("ij,ij->i", build["smooth_field"](body.data, big, 10) - big, normals_of(body.data, big))
        below -= build["smooth_field"](body.data, below[:, None], 14)[:, 0]
        dense.shape_key_clear()
        dense.data.vertices.foreach_set("co", basis.astype("f").ravel())
        hollow = dense.data.attributes.new("hollow", "FLOAT", "POINT")
        hollow.data.foreach_set("value", np.clip((below - 0.0002) / 0.002, 0, 1).astype("f"))
        bm = bmesh.new()
        bm.from_mesh(dense.data)
        deform = bm.verts.layers.deform.verify()
        still = {group.index for group in body.vertex_groups if any(p in group.name for p in ("Head", "Hand", "Foot", "Toe"))}
        plain = {v for v in bm.verts if sum(w for index, w in v[deform].items() if index in still) > 0.9}
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if not all(v in plain for v in e.verts)], cuts=3,
                                  use_grid_fill=True)
        bm.to_mesh(dense.data)
        bm.free()
        count = len(dense.data.vertices)
        points, dark = np.empty(count * 3, "f"), np.empty(count, "f")
        dense.data.vertices.foreach_get("co", points)
        points = points.reshape(-1, 3).astype(np.float64)
        dense.data.attributes["hollow"].data.foreach_get("value", dark)
        shares = bone_shares(dense)
        height, crease = np.zeros(count), np.zeros(count)
        for side, part, along, angle, distance, mine, length in along_limbs(points, shares):
            def across(target):
                return np.radians((angle - target + 180) % 360 - 180) * np.maximum(distance, 0.02)

            for towards, first, last, depth in BIG_LIMB_FURROWS[part]:
                reach = ramp(along, first - 0.06, first + 0.06) * ramp(along, last + 0.06, last - 0.06)
                crease += mine * reach * depth * np.exp(-(across(towards) / 0.0065) ** 2)
            for depth, edge in BIG_LIMB_EDGES.get(part, ()):
                crease += mine * depth * np.exp(-(distance_to_edge(edge, along, angle, distance, length) / 0.0065) ** 2)
            height += mine * 0.00025 * np.sin(np.radians(angle) * 22 + 3 * np.sin(along * 5)) * ramp(along, 0.1, 0.25) * ramp(along, 0.9, 0.7) * (0.6 + 0.4 * np.sin(along * 17 + angle / 25))
            for vein in VEINS.get(part, ()):
                places, angles = zip(*vein)
                wander = 5 * np.sin(along * 23) + 3 * np.sin(along * 51 + 1)
                line = np.exp(-(across(np.interp(along, places, angles) + wander) / 0.0028) ** 2)
                height += mine * 0.0011 * line * ramp(along, places[0] - 0.04, places[0] + 0.04) * ramp(
                    along, places[-1] + 0.04, places[-1] - 0.04)
        x, y, z = points.T
        trunk = np.clip(sum(shares.get(name, 0 * x) for name in ("Hips", "Spine", "Spine1", "Spine2")), 0, 1)
        places = np.stack((np.abs(x), z), axis=1)
        for which, depth, line in TRUNK_FURROWS:
            nearest = np.full(count, np.inf)
            for first, last in zip(line, line[1:]):
                first, step = np.array(first), np.array(last) - np.array(first)
                share = np.clip((places - first) @ step / (step @ step), 0, 1)
                nearest = np.minimum(nearest, np.linalg.norm(places - first - share[:, None] * step, axis=1))
            facing = ramp(y, -0.02, -0.07) if which == "front" else ramp(y, 0.0, 0.05)
            # The sheets of muscle on the back end softly; a sharp line there looks like a scratch.
            wide, share = (0.006, 1.0) if which == "front" or line[0][0] == line[-1][0] else (0.014, 0.35)
            if which == "front" and line[-1] == (0.160, 1.325):
                wide, share = 0.011, 0.45
            # The groove of the spine fades out between the shoulders.
            if which == "back" and line[0][0] == line[-1][0]:
                share = 0.7 * ramp(z, 1.42, 1.30)
            crease += trunk * facing * share * depth * np.exp(-(nearest / wide) ** 2)
        # The fibres of the chest fan out from the shoulder.
        fan = np.arctan2(z - 1.37, 0.21 - np.abs(x))
        chest = trunk * ramp(y, -0.04, -0.09) * np.exp(-((np.abs(x) - 0.09) / 0.06) ** 4 - ((z - 1.36) / 0.06) ** 4)
        height += 0.00014 * chest * np.sin(fan * 48 + 2.5 * np.sin(np.abs(x) * 60)) * (0.5 + 0.5 * np.sin(fan * 9 + np.abs(x) * 40))
        height -= 0.22 * crease
        dark = np.clip(np.maximum(dark * 0.7, crease / 0.010), 0, 1)

        shown = dense.data.attributes.new("relief", "FLOAT_COLOR", "POINT")
        colours = np.stack((height / 0.008 + 0.5, dark, 0 * dark, 0 * dark + 1), axis=1)
        shown.data.foreach_set("color", colours.astype("f").ravel())
        old = bpy.data.images.get("skin_muscle_relief")
        if old:
            bpy.data.images.remove(old)
        image = bpy.data.images.new("skin_muscle_relief", 2048, 2048, float_buffer=True, is_data=True)
        material = bpy.data.materials.new("Muscle relief")
        material.use_nodes = True
        tree = material.node_tree
        source, light, target = (tree.nodes.new(kind) for kind in (
            "ShaderNodeAttribute", "ShaderNodeEmission", "ShaderNodeTexImage"))
        source.attribute_name, target.image = "relief", image
        tree.nodes.active = target
        tree.links.new(source.outputs["Color"], light.inputs["Color"])
        tree.links.new(light.outputs[0], tree.nodes["Material Output"].inputs["Surface"])
        dense.data.materials.clear()
        dense.data.materials.append(material)
        scene = bpy.context.scene
        before = scene.render.engine, scene.cycles.samples
        scene.render.engine, scene.cycles.samples = "CYCLES", 1
        build["select_only"](dense)
        bpy.ops.object.bake(type="EMIT", margin=12)
        scene.render.engine, scene.cycles.samples = before
        image.pack()
        mesh = dense.data
        bpy.data.objects.remove(dense)
        bpy.data.meshes.remove(mesh)
        bpy.data.materials.remove(material)

    draw_fine_relief()


sculpt_muscle(build)

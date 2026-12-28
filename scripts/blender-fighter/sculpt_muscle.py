# Gives the strong and the lean corner fighters what MPFB's targets cannot: large muscle bellies for
# strength, and the furrows between muscles for fitness. make_fighter.py runs this after
# build_game_fighter.py, with its namespace passed in as `build`.
import bmesh
import bpy
import numpy as np

# corner: (how large the muscles are, how large those of the arms are, how deeply they are separated)
MUSCLE_BY_CORNER = {(5, 5): (1.0, 0.8, 1.0), (5, 1): (0.9, 0.45, 0.0), (1, 5): (0.1, 0.1, 0.7)}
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


# The biggest, leanest man is the showpiece, so he is shaped further than the others.
# Extra arm muscle: (bone, how far along it, angle round it, length, angular width, height in metres).
HERO_ARM = (("Arm", 0.12, 90, 0.26, 100, 0.016), ("Arm", 0.55, 0, 0.26, 95, 0.021), ("Arm", 0.55, 0, 0.45, 400, 0.011), ("Arm", 0.46, 180, 0.24, 90, 0.022),
            ("ForeArm", 0.66, 0, 0.34, 400, 0.011),
            ("ForeArm", 0.12, 200, 0.20, 140, -0.012))
# Plates of muscle, mirrored: (x, height, half width, half height, height in metres, side of the body).
HERO_PLATES = (
    (0.082, 1.410, 0.090, 0.050, 0.006, "front"),
    (0.105, 1.245, 0.055, 0.045, 0.020, "front"),
    (0.033, 1.232, 0.032, 0.029, 0.012, "front"),
    (0.033, 1.172, 0.032, 0.029, 0.012, "front"),
    (0.032, 1.112, 0.031, 0.029, 0.011, "front"),
    (0.112, 1.135, 0.046, 0.100, 0.022, "side"),
)


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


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

    # A deeper trunk, a thick neck, hands to match the arms, and clean plates on the chest and belly.
    def shape_hero(obj, points, shares):
        nothing = np.zeros(len(points))

        def share_of(*words):
            found = [value for name, value in shares.items() if any(word in name for word in words)]
            return np.clip(sum(found, nothing.copy()), 0, 1)

        def smoothed(values, rounds):
            return build["smooth_field"](obj.data, values, rounds)

        result = points.copy()
        x, y, z = points.T
        trunk = smoothed(share_of("Hips", "Spine", "Shoulder", "Neck")[:, None], 12)[:, 0]

        # Deeper from front to back, and a little wider at the waist.
        deeper = np.interp(z, (0.82, 0.95, 1.08, 1.20, 1.33, 1.46, 1.54), (0.0, 0.16, 0.38, 0.30, 0.04, 0.06, 0.0))
        wider = np.interp(z, (0.90, 1.00, 1.10, 1.22, 1.30), (0.0, 0.07, 0.13, 0.04, 0.0))
        result[:, 1] += (y + 0.022) * deeper * trunk
        result[:, 0] += x * wider * trunk

        # A thick round neck, no thinner anywhere than the jaw needs.
        bone = rig.data.bones["mixamorig:Neck"]
        base = np.array(bone.head_local)
        axis = np.array(rig.data.bones["mixamorig:Head"].head_local) + (0, -0.004, 0.05) - base
        axis /= np.linalg.norm(axis)
        along = (result - base) @ axis
        out = result - base - np.outer(along, axis)
        radius = np.maximum(np.linalg.norm(out, axis=1), 1e-6)
        wanted = np.interp(along, (-0.02, 0.02, 0.06, 0.09), (0.085, 0.077, 0.071, 0.066))
        thicken = share_of("Neck") * ramp(wanted - radius, -0.004, 0.01) * np.maximum(wanted - radius, 0) / radius
        result += smoothed(out * thicken[:, None], 4)

        if obj is body:
            # Takes out the old lumps before the plates go on.
            soft = smoothed((share_of("Spine", "Neck") * ramp(z, 1.0, 1.07) * ramp(z, 1.60, 1.55))[:, None], 6)[:, 0]
            edges = np.array([edge.vertices for edge in obj.data.edges])
            ends = np.concatenate((edges, edges[:, ::-1]))
            count = np.maximum(np.bincount(ends[:, 0], minlength=len(points)), 1)[:, None]
            front = ramp(y, -0.01, -0.06) + (z > 1.44)
            share = np.clip(soft * np.clip(front, 0, 1), 0, 1)[:, None]
            collar = (share_of("Spine", "Neck", "Shoulder") * ramp(z, 1.43, 1.48) * ramp(z, 1.60, 1.56))[:, None]
            for where, rounds in ((share, 45), (smoothed(collar, 4), 90)):
                for _ in range(rounds):
                    for step in (0.6, -0.62):
                        total = np.zeros_like(result)
                        np.add.at(total, ends[:, 0], result[ends[:, 1]])
                        result += step * where * (total / count - result)

        # The slope from neck to shoulder belongs at the back. In front it stood up like a collar.
        slope = np.exp(-((np.abs(x) - 0.09) / 0.085) ** 2 - ((z - 1.49) / 0.065) ** 2)
        result -= normals_of(obj.data, result) * (0.046 * trunk * slope * ramp(y, -0.02, -0.08))[:, None]

        across = np.abs(x)
        facing = {"front": ramp(y, -0.02, -0.07), "side": ramp(y, -0.08, -0.02)}
        normals = normals_of(obj.data, result)
        for centre, height_at, wide, tall, height, which in HERO_PLATES:
            # Flat on top and steep at the edge, as a muscle is, where a plain bump would look swollen.
            reach = ((across - centre) / wide) ** 4 + ((z - height_at) / tall) ** 4
            result += normals * (trunk * facing[which] * height * np.exp(-reach))[:, None]

        for side, sign in (("Left", 1), ("Right", -1)):
            elbow = np.array(rig.data.bones[f"mixamorig:{side}ForeArm"].head_local)
            clear = 1 - 0.45 * np.exp(-(np.linalg.norm(points - elbow, axis=1) / 0.055) ** 2)
            heights = nothing.copy()
            for part, place, towards, long, wide, height in HERO_ARM:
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
                extra = shares.get(f"{side}Shoulder", nothing) if part == "Arm" else nothing
                mine = np.clip((shares.get(f"{side}{part}", nothing) + extra) * 1.5, 0, 1) * ramp(distance, 0.22, 0.17)
                turned = (angle - towards + 180) % 360 - 180
                heights += mine * height * np.exp(-((along - place) / long) ** 2 - (turned / wide) ** 2)
            result += normals * (heights * clear)[:, None]

            # Bigger hands, grown from the wrist, and the wraps with them.
            wrist = np.array(rig.data.bones[f"mixamorig:{side}Hand"].head_local)
            # Goes by where a point is, not by its bones, so that skin and wraps grow exactly together.
            along = np.array(rig.data.bones[f"mixamorig:{side}HandMiddle1"].head_local) - wrist
            along /= np.linalg.norm(along)
            hand = ramp((points - wrist) @ along, -0.06, 0.03) * ramp(np.linalg.norm(points - wrist, axis=1), 0.24, 0.20)
            if obj is not shorts:
                result += (result - wrist) * (0.34 * hand)[:, None]
                if obj is wraps:
                    result += normals_of(obj.data, result) * (0.009 * hand)[:, None]

        # So much muscle folds the skin over itself round the upper arm and armpit; this irons it out.
        # The chest is a broad slab, so whatever stands out past its front face is pressed back toward it.
        x, y, z = result.T
        face = np.interp(z, (1.22, 1.27, 1.31, 1.36, 1.41, 1.45), (-0.165, -0.170, -0.182, -0.195, -0.194, -0.165))
        face = face + 2.2 * np.clip(np.abs(x) - 0.10, 0, None) ** 2 / 0.1
        chest = trunk * ramp(z, 1.22, 1.26) * ramp(z, 1.47, 1.43) * ramp(np.abs(x), 0.22, 0.16)
        result[:, 1] += np.clip(face - y, 0, None) * 0.78 * chest

        # The upper slope of the back rises high toward the ears.
        rise = np.exp(-((np.abs(x) - 0.062) / 0.04) ** 2 - ((z - 1.525) / 0.035) ** 2)
        result[:, 2] += 0.022 * trunk * rise * ramp(y, -0.05, 0.0)

        if obj is body:
            edges = np.array([edge.vertices for edge in obj.data.edges])
            ends = np.concatenate((edges, edges[:, ::-1]))
            count = np.maximum(np.bincount(ends[:, 0], minlength=len(points)), 1)[:, None]
            folds = np.clip(smoothed(share_of("LeftArm", "RightArm")[:, None], 5) * 1.5, 0, 1)
            for _ in range(50):
                for step in (0.6, -0.62):
                    total = np.zeros_like(result)
                    np.add.at(total, ends[:, 0], result[ends[:, 1]])
                    result += step * folds * (total / count - result)
        return result

    # How far each point moves out from the skin, for muscles of the given size and separation.
    def muscle_heights(points, shares, size, arm_size, definition):
        nothing = np.zeros(len(points))
        x, y, z = points.T
        swell, furrow = nothing.copy(), nothing.copy()

        def share_of(*names):
            return sum((shares.get(name, nothing) for name in names), nothing.copy())

        for side, sign in (("Left", 1), ("Right", -1)):
            for part, muscles in LIMB_MUSCLES.items():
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
                mine = np.clip(share_of(f"{side}{part}", *extra) * 1.5, 0, 1) * ramp(distance, 0.2, 0.15)

                # A folded arm presses its two halves together, so the bulk thins out into the elbow.
                if part in ("Arm", "ForeArm"):
                    elbow = np.array(rig.data.bones[f"mixamorig:{side}ForeArm"].head_local)
                    mine = mine * (1 - 0.75 * np.exp(-(np.linalg.norm(points - elbow, axis=1) / 0.100) ** 2))

                def turned(target):
                    return (angle - target + 180) % 360 - 180

                # Even a slim man who trains has a shape to his calves.
                of_size = arm_size if part in ("Arm", "ForeArm") else max(size, 0.45) if part == "Leg" else size
                for place, towards, long, wide, height in muscles:
                    swell += of_size * mine * height * np.exp(-((along - place) / long) ** 2 - (turned(towards) / wide) ** 2)
                for towards, first, last, depth in LIMB_FURROWS[part]:
                    across = np.radians(turned(towards)) * np.maximum(distance, 0.02)
                    reach = ramp(along, first - 0.08, first + 0.04) * ramp(along, last + 0.08, last - 0.04)
                    furrow += mine * depth * reach * np.exp(-(across / 0.010) ** 2)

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
            # Cloth and wraps swell with what is under them, but show none of its furrows.
            heights = muscle_heights(points, shares, size, arm_size, definition if obj is body else 0.0)[0]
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
            moved = points + normals_of(obj.data, points) * heights[:, None]
            if corner == (5, 5):
                moved = shape_hero(obj, moved, shares)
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

    # Where the furrows lie, so that the skin can be shaded darker in them.
    basis = np.array([vertex.co for vertex in body.data.vertices])
    furrow = muscle_heights(basis, bone_shares(body), 0.0, 0.0, 1.0)[1]
    attribute = body.data.attributes.get("_FURROW") or body.data.attributes.new("_FURROW", "FLOAT", "POINT")
    attribute.data.foreach_set("value", np.clip(furrow / 0.009, 0, 1).astype("f"))


sculpt_muscle(build)

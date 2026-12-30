# Where each muscle and the furrow beside it lie on the body, and how far a sculpt of a given size and
# separation moves the skin. Shared by the scripts that shape muscle.
import numpy as np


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


# Where each point lies on each limb: how far along the bone, the angle round it, how far from it, and how
# much the point belongs to that limb.
def along_limbs(rig, points, shares):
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
def muscle_heights(rig, points, shares, size, arm_size, definition, big_limbs=False):
    nothing = np.zeros(len(points))
    x, y, z = points.T
    swell, furrow = nothing.copy(), nothing.copy()

    def share_of(*names):
        return sum((shares.get(name, nothing) for name in names), nothing.copy())

    for side, part, along, angle, distance, mine, length in along_limbs(rig, points, shares):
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

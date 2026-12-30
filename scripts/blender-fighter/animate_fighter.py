# Every fight animation of the game fighter, posed by where hands, feet, hips and head should be, so
# that planted feet stay planted and blows arrive where they are meant to. All in place: the game moves
# the fighter. Run after build_game_fighter.py.
#
# Directions in a pose are (left, forwards, up) in metres from the floor between the feet. The fighter
# faces forwards. "turn" is degrees of turning to their own right, which brings the left side forward.
import math

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

FRAMES_PER_SECOND = 50

rig = bpy.data.collections["Game fighter"].objects["FighterRig"]
rest = {bone.name.split(":")[1]: bone.matrix_local.copy() for bone in rig.data.bones}
parents = {bone.name.split(":")[1]: bone.parent.name.split(":")[1] if bone.parent else None for bone in rig.data.bones}
heads = {name: matrix.translation.copy() for name, matrix in rest.items()}
order = [bone.name.split(":")[1] for bone in rig.data.bones]
order.sort(key=lambda name: len(rig.data.bones["mixamorig:" + name].parent_recursive))


def point(left, forwards, up):
    return Vector((left, -forwards, up))


def turning(turn=0.0, lean=0.0, tilt=0.0):
    # lean: positive bends forwards. tilt: positive tips towards the fighter's left.
    return (
        Matrix.Rotation(math.radians(-turn), 3, "Z")
        @ Matrix.Rotation(math.radians(lean), 3, "X")
        @ Matrix.Rotation(math.radians(tilt), 3, "Y")
    )


def frame_of(direction, normal):
    along = direction.normalized()
    side = (normal - along * normal.dot(along)).normalized()
    return Matrix((along, side, along.cross(side))).transposed()


class Skeleton(dict):
    pass


def follow(pose, name):
    parent = parents[name]
    if parent is None:
        return rest[name].copy()
    return pose[parent] @ rest[parent].inverted() @ rest[name]


def rotate_about_head(matrix, rotation):
    head = matrix.translation.copy()
    result = (rotation @ matrix.to_3x3()).to_4x4()
    result.translation = head
    return result


def place(name, pose, rotation_from_rest):
    matrix = (rotation_from_rest @ rest[name].to_3x3()).to_4x4()
    matrix.translation = follow(pose, name).translation
    pose[name] = matrix


def place_descendants(pose, names):
    for name in names:
        pose[name] = follow(pose, name)


def solve_limb(pose, upper, lower, end, target, pole, rest_normal):
    pose[upper] = follow(pose, upper)
    start = pose[upper].translation
    first = (heads[lower] - heads[upper]).length
    second = (heads[end] - heads[lower]).length
    offset = target - start
    distance = min(max(offset.length, abs(first - second) + 0.02), (first + second) * 0.998)
    direction = offset.normalized()
    along = (first * first - second * second + distance * distance) / (2 * distance)
    height = math.sqrt(max(first * first - along * along, 1e-6))
    across = pole - direction * pole.dot(direction)
    across = across.normalized()
    joint = start + direction * along + across * height
    finish = start + direction * distance
    normal = (joint - start).cross(finish - joint).normalized()
    for name, a, b, rest_a, rest_b in (
        (upper, start, joint, heads[upper], heads[lower]),
        (lower, joint, finish, heads[lower], heads[end]),
    ):
        rotation = frame_of(b - a, normal) @ frame_of(rest_b - rest_a, rest_normal[name]).inverted()
        place(name, pose, rotation)


def arm_normal(side):
    a, b, c = heads[side + "Arm"], heads[side + "ForeArm"], heads[side + "Hand"]
    return (b - a).cross(c - b).normalized()


ARM_NORMALS = {side + part: arm_normal(side) for side in ("Left", "Right") for part in ("Arm", "ForeArm")}
LEG_NORMALS = {side + part: Vector((1, 0, 0)) for side in ("Left", "Right") for part in ("UpLeg", "Leg")}


def palm_normal(side):
    along = heads[side + "HandMiddle1"] - heads[side + "Hand"]
    across = heads[side + "HandIndex1"] - heads[side + "HandPinky1"]
    normal = along.cross(across).normalized()
    return normal if normal.z < 0 else -normal


PALMS = {side: palm_normal(side) for side in ("Left", "Right")}


def curl_hand(pose, side, amount):
    fingers = {"Index": (62, 80, 55), "Middle": (68, 85, 55), "Ring": (72, 85, 55),
               "Pinky": (76, 85, 55), "Thumb": (28, 45, 65)}
    for finger, angles in fingers.items():
        total = 0
        for joint, angle in enumerate(angles, 1):
            name = f"{side}Hand{finger}{joint}"
            tip = heads.get(f"{side}Hand{finger}{joint + 1}")
            direction = (tip - heads[name]) if tip else (heads[name] - heads[f"{side}Hand{finger}{joint - 1}"])
            towards = PALMS[side] if finger != "Thumb" else heads[side + "HandPinky1"] - heads[side + "HandThumb1"]
            axis = direction.cross(towards).normalized()
            total = angle * (0.18 + 0.82 * amount)
            matrix = follow(pose, name)
            rest_space = pose[parents[name]].to_3x3() @ rest[parents[name]].to_3x3().inverted()
            pose[name] = rotate_about_head(matrix, Matrix.Rotation(math.radians(total), 3, rest_space @ axis))


def anchor_point(pose, anchor):
    if isinstance(anchor, Vector):
        return anchor
    name, offset = anchor
    offset = point(*offset)
    if name == "head":
        head = pose["Head"]
        turn = head.to_3x3() @ rest["Head"].to_3x3().inverted()
        return head.translation + turn @ offset
    if name in ("knee_left", "knee_right"):
        return pose["LeftLeg" if name.endswith("left") else "RightLeg"].translation + offset
    if name in ("thigh_left", "thigh_right"):
        return above_knee(pose, name.split("_")[1], *anchor[1])
    if name == "chest":
        chest = pose["Spine2"]
        turn = chest.to_3x3() @ rest["Spine2"].to_3x3().inverted()
        return chest.translation + turn @ offset
    if name in ("arm_left", "arm_right"):
        return hanging_wrist(pose, name.split("_")[1], *anchor[1])
    raise KeyError(name)


# A spot by the knee, measured along the thigh: outwards, off the front of the thigh, and back up it.
def above_knee(pose, side, outwards, off, back):
    side_name, sign = ("Left", 1) if side == "left" else ("Right", -1)
    knee = pose[side_name + "Leg"].translation
    along = (knee - pose[side_name + "UpLeg"].translation).normalized()
    out = point(sign, 0, 0)
    out = (out - along * out.dot(along)).normalized()
    front = along.cross(out) * sign
    return knee + out * outwards + front * off - along * back


# Where the wrist is when the arm hangs from its own shoulder: degrees it has swung forwards, degrees the
# elbow is bent, and degrees it is held out from the body.
def hanging_wrist(pose, side, swing, bend, out):
    side_name, sign = ("Left", 1) if side == "left" else ("Right", -1)
    shoulder, elbow, wrist = (heads[side_name + part] for part in ("Arm", "ForeArm", "Hand"))

    def hanging(angle, sideways):
        outwards = math.sin(math.radians(sideways))
        down = math.cos(math.radians(sideways))
        angle = math.radians(angle)
        return point(sign * outwards, down * math.sin(angle), -down * math.cos(angle))

    # The forearm hangs closer to straight down than the upper arm.
    hung = (
        follow(pose, side_name + "Arm").translation
        + hanging(swing, out) * (elbow - shoulder).length
        + hanging(swing + bend, out * 0.35) * (wrist - elbow).length
    )
    # A hand cannot hang through the floor, when somebody falls.
    hung.z = max(hung.z, 0.19)
    return hung


def resolve(pose, spec):
    if isinstance(spec, Mix):
        return resolve(pose, spec.a).lerp(resolve(pose, spec.b), spec.share)
    if isinstance(spec[0], str):
        return anchor_point(pose, spec)
    return point(*spec)


class Mix:
    def __init__(self, a, b, share):
        self.a, self.b, self.share = a, b, share


# Ankle heights in the poses are for a flat foot on a floor a little below the rig's own. A pitched foot
# pivots on its ball or heel, so the ankle rises to keep the toes out of the floor.
def stand_on_floor(ankle, pitch):
    lift = 0.022
    if 0 < pitch < 100:
        lift += 0.12 * math.sin(math.radians(pitch))
    elif pitch < 0:
        lift += 0.04 * math.sin(math.radians(-pitch))
    return ankle + Vector((0, 0, lift))


# Turns one description of a pose into a matrix for every bone.
def solve(p):
    pose = Skeleton()
    hips = turning(p["turn"], p["lean"], p["tilt"])
    matrix = (hips @ rest["Hips"].to_3x3()).to_4x4()
    matrix.translation = point(*p["hips"])
    pose["Hips"] = matrix
    bend, twist, side = p["spine"]
    for name in ("Spine", "Spine1", "Spine2"):
        matrix = follow(pose, name)
        frame = pose["Hips"].to_3x3() @ rest["Hips"].to_3x3().inverted()
        rotation = frame @ turning(twist / 3, bend / 3, side / 3) @ frame.inverted()
        pose[name] = rotate_about_head(matrix, rotation)

    place("Neck", pose, turning(*[(a + b) / 2 for a, b in zip(
        (p["turn"] + twist, p["lean"] + bend - 2 * p["neck_back"], p["tilt"] + side), p["head"])]))
    # A roll about the head's own length, for one that lies on the floor and falls to one side.
    place("Head", pose, turning(*p["head"]) @ turning(p["head_roll"]))

    for side_name, sign, key in (("Left", 1, "left"), ("Right", -1, "right")):
        toe_pitch = p.get("toe_pitch_" + key)
        foot_target = resolve(pose, p["foot_" + key])
        if toe_pitch is None:
            foot_target = stand_on_floor(foot_target, p["foot_pitch_" + key])
        knee_pole = turning(p["foot_turn_" + key]) @ point(sign * 0.12, 1, 0)
        knee_pole = p.get("knee_" + key) and point(*p["knee_" + key]) or knee_pole
        solve_limb(pose, side_name + "UpLeg", side_name + "Leg", side_name + "Foot", foot_target, knee_pole, LEG_NORMALS)
        foot = turning(p["foot_turn_" + key], p["foot_pitch_" + key])
        if key == "right" and p.get("instep"):
            # Once airborne, point the toes in the shin's frame so the ankle follows the hip roll.
            shin = pose["RightLeg"].to_3x3() @ rest["RightLeg"].to_3x3().inverted()
            foot = foot.lerp(shin @ turning(lean=60), p["instep"])
        place(side_name + "Foot", pose, foot)
        if toe_pitch is None:
            place_descendants(pose, [side_name + "ToeBase"])
        else:
            place(side_name + "ToeBase", pose, turning(p["foot_turn_" + key], toe_pitch))

    for side_name, sign, key in (("Left", 1, "left"), ("Right", -1, "right")):
        shoulder = follow(pose, side_name + "Shoulder")
        chest = pose["Spine2"].to_3x3() @ rest["Spine2"].to_3x3().inverted()
        shrug = Matrix.Rotation(math.radians(-sign * (p["shrug"] + p["lift_" + key])), 3, chest @ Vector((0, 1, 0)))
        reach = Matrix.Rotation(math.radians(-sign * p["reach_" + key]), 3, chest @ Vector((0, 0, 1)))
        pose[side_name + "Shoulder"] = rotate_about_head(shoulder, reach @ shrug)
        wrist = resolve(pose, p["hand_" + key])
        elbow_pole = chest @ point(sign * p["elbow_" + key][0], p["elbow_" + key][1], p["elbow_" + key][2])
        solve_limb(pose, side_name + "Arm", side_name + "ForeArm", side_name + "Hand", wrist, elbow_pole, ARM_NORMALS)
        hand = follow(pose, side_name + "Hand")
        current = pose[side_name + "Hand"] if side_name + "Hand" in pose else hand
        current = hand
        forearm = pose[side_name + "ForeArm"].to_3x3() @ rest[side_name + "ForeArm"].to_3x3().inverted()
        along_rest = (heads[side_name + "HandMiddle1"] - heads[side_name + "Hand"]).normalized()
        along = (wrist - pose[side_name + "ForeArm"].translation).normalized()
        if p["point_" + key]:
            along = point(*p["point_" + key]).normalized()
        along = along.lerp((wrist - pose[side_name + "ForeArm"].translation).normalized(), p.get("straight_" + key, 0.0))
        palm = p["palm_" + key]
        palm = point(sign * palm[0], palm[1], palm[2])
        rotation = frame_of(along, palm) @ frame_of(along_rest, PALMS[side_name]).inverted()
        matrix = (rotation @ rest[side_name + "Hand"].to_3x3()).to_4x4()
        matrix.translation = current.translation
        # A limp wrist has no direction of its own: the hand carries on from the forearm.
        limp = p.get("limp_" + key, 0.0)
        if limp:
            turned = matrix.to_quaternion().slerp(current.to_quaternion(), limp).to_matrix().to_4x4()
            turned.translation = matrix.translation
            matrix = turned
        pose[side_name + "Hand"] = matrix
        curl_hand(pose, side_name, p["fist_" + key])

    for name in order:
        if name not in pose:
            pose[name] = follow(pose, name)
    return pose


# ------------------------------------------------------------------ poses
# Elbows carried clear of the ribs and hands wide of the face, so that even the heaviest build has room for
# its arms and the face can be seen.
GUARD = {
    "hips": (0.0, -0.01, 0.895), "turn": 28.0, "lean": 3.0, "tilt": 0.0,
    "spine": (10.0, -5.0, 0.0), "head": (6.0, 3.0, 0.0), "head_roll": 0.0, "neck_back": 11.0, "shrug": 2.0,
    "foot_left": (0.162, 0.24, 0.075), "foot_turn_left": 4.0, "foot_pitch_left": 0.0,
    "foot_right": (-0.183, -0.24, 0.085), "foot_turn_right": 45.0, "foot_pitch_right": 4.0,
    "hand_left": (0.19, 0.38, 1.32), "elbow_left": (0.85, 0.0, -1.0), "fist_left": 1.0,
    "hand_right": (-0.20, 0.27, 1.31), "elbow_right": (0.85, -0.05, -1.0), "fist_right": 1.0,
    "palm_left": (-1.0, -0.2, 0.0), "palm_right": (-1.0, 0.0, 0.0),
    "point_left": (-0.14, 0.44, 1.0), "point_right": (0.05, 0.42, 1.0),
    "reach_left": 6.0, "reach_right": 0.0, "lift_left": 0.0, "lift_right": 0.0,
}


def make(base=GUARD, **changes):
    result = dict(base)
    result.update(changes)
    return result


STAND = make(
    hips=(0.0, 0.0, 0.915), turn=14.0, lean=1.0, spine=(2.0, 0.0, 0.0), head=(2.0, 6.0, 0.0), shrug=0.0,
    foot_left=(0.15, 0.08, 0.072), foot_turn_left=8.0, foot_right=(-0.16, -0.08, 0.072), foot_turn_right=28.0,
    foot_pitch_right=0.0,
    hand_left=(0.27, 0.09, 0.84), elbow_left=(0.4, -1.0, 0.1), fist_left=0.45, point_left=None, palm_left=(-1, 0, 0),
    hand_right=(-0.27, 0.03, 0.84), elbow_right=(0.4, -1.0, 0.1), fist_right=0.45, point_right=None, palm_right=(-1, 0, 0),
    reach_left=0.0,
)

# The rear knee chambers, then the hip turns over and the shin comes round to jaw height.
KICK_GUARD = make(instep=0.0, knee_right=(-0.79, 0.62, 0.0))
KICK_WIND_UP = make(
    hips=(0.10, 0.13, 0.92), turn=-8.0, lean=-9.0, spine=(6.0, 5.0, 0.0), head=(5.0, 3.0, 0.0),
    foot_left=(0.067, 0.26, 0.075), foot_turn_left=-28.0,
    foot_right=(-0.24, 0.32, 0.57), knee_right=(-0.4, 1.0, 0.0), instep=1.0,
    hand_left=(0.32, 0.48, 1.41), hand_right=(-0.17, 0.37, 1.43),
)
KICK_CHAMBER = make(
    hips=(0.085, 0.25, 0.96), turn=-53.0, lean=-12.0, tilt=27.0,
    spine=(5.0, 13.0, 5.0), head=(0.0, 1.0, 6.0),
    foot_left=(-0.02, 0.39, 0.075), foot_turn_left=-85.0,
    foot_right=(-0.38, 0.62, 1.02), knee_right=(0.85, 0.45, 0.65), instep=1.0,
    hand_left=(0.36, 0.36, 1.42), hand_right=(-0.05, 0.42, 1.42),
)
KICK_CONTACT = make(
    hips=(0.055, 0.29, 0.965), turn=-79.0, lean=-8.0, tilt=36.0,
    spine=(8.0, 18.0, 5.0), head=(-5.0, 0.0, 8.0),
    foot_left=(-0.008, 0.475, 0.075), foot_turn_left=-114.0,
    foot_right=(0.0, 1.117, 1.39), knee_right=(1.0, 0.0, 0.38), instep=1.0,
    hand_left=(0.33, 0.18, 1.41), hand_right=(0.04, 0.40, 1.39),
)

COVER = make(
    hips=(0.0, -0.05, 0.835), lean=14.0, spine=(22.0, -6.0, 0.0), head=(24.0, 6.0, 0.0), shrug=18.0,
    hand_left=("head", (0.065, 0.175, -0.01)), elbow_left=(0.05, 0.45, -1.0), point_left=(-0.15, 0.0, 1.0),
    hand_right=("head", (-0.075, 0.165, -0.02)), elbow_right=(0.05, 0.45, -1.0), point_right=(0.15, 0.0, 1.0),
    palm_left=(0.0, -1.0, 0.0), palm_right=(0.0, -1.0, 0.0),
)
BLOCK = make(
    COVER, hips=(0.0, -0.03, 0.86), lean=5.0, spine=(8.0, -10.0, 0.0), head=(12.0, 8.0, 0.0),
    hand_left=(0.02, 0.40, 1.47), elbow_left=(0.2, 0.2, -1.0),
    hand_right=("head", (-0.09, 0.19, 0.04)), elbow_right=(0.45, 0.3, -1.0),
)
BLOCK_JOLT = make(
    BLOCK, hips=(0.0, -0.10, 0.86), lean=-3.0, spine=(2.0, -4.0, 0.0), head=(8.0, 10.0, -5.0),
    hand_left=(0.03, 0.27, 1.48),
)

DODGE = make(
    hips=(0.05, -0.10, 0.70), turn=40.0, lean=18.0, tilt=14.0, spine=(30.0, 6.0, 16.0), head=(18.0, 6.0, 14.0),
    hand_left=("head", (0.07, 0.17, -0.09)), hand_right=("head", (-0.10, 0.11, -0.07)),
    foot_right=(-0.20, -0.29, 0.09), foot_left=(0.16, 0.20, 0.075),
)

# Bent over with the hands on the knees.
RESTING = make(
    hips=(0.0, -0.17, 0.79), turn=12.0, lean=34.0, spine=(34.0, 0.0, 0.0), head=(34.0, 8.0, 0.0), shrug=10.0,
    foot_left=(0.21, 0.08, 0.072), foot_turn_left=12.0, foot_right=(-0.21, -0.03, 0.072), foot_turn_right=26.0,
    foot_pitch_right=0.0,
    hand_left=("knee_left", (0.02, 0.09, 0.07)), elbow_left=(1.0, -0.2, 0.0), fist_left=0.25,
    point_left=(-0.3, 0.3, -1.0), palm_left=(-0.3, -1.0, 0.0),
    hand_right=("knee_right", (-0.02, 0.09, 0.07)), elbow_right=(1.0, -0.2, 0.0), fist_right=0.25,
    point_right=(-0.3, 0.3, -1.0), palm_right=(-0.3, -1.0, 0.0), reach_left=0.0,
)
EXHAUSTED = make(
    STAND, hips=(0.0, -0.05, 0.85), lean=13.0, spine=(24.0, 0.0, 3.0), head=(30.0, 8.0, 7.0), shrug=-5.0,
    foot_left=(0.19, 0.10, 0.072), foot_right=(-0.19, -0.11, 0.072),
    hand_left=(0.23, 0.29, 0.78), fist_left=0.2, hand_right=(-0.24, 0.24, 0.76), fist_right=0.2,
)
# Hunched over sore ribs: the right forearm crosses in front of the stomach to hold the left side, elbow forward of
# the body so that the arm never passes through it, and the other arm hangs.
HURT = make(
    STAND, hips=(0.01, -0.03, 0.885), turn=12.0, lean=8.0, tilt=3.0, spine=(18.0, 0.0, 9.0), head=(14.0, 8.0, -5.0),
    shrug=4.0, foot_left=(0.15, 0.09, 0.072), foot_right=(-0.15, -0.07, 0.072), foot_turn_right=18.0,
    hand_right=("chest", (0.057, 0.273, -0.09)), elbow_right=(0.8, 0.65, -0.7), fist_right=0.15,
    point_right=(1.0, -0.15, -0.1), palm_right=(0.0, -1.0, 0.0),
    hand_left=("arm_left", (0.0, 24.0, 15.0)), elbow_left=(0.4, -1.0, 0.1), fist_left=0.35,
    point_left=None, palm_left=(-0.8, -0.4, 0.0),
)
HOLDING_HEAD = make(
    STAND, hips=(0.0, -0.02, 0.875), lean=8.0, spine=(12.0, 0.0, 0.0), head=(14.0, 6.0, 0.0), shrug=18.0,
    foot_left=(0.20, 0.10, 0.072), foot_right=(-0.20, -0.12, 0.072),
    hand_left=("head", (0.125, 0.06, 0.07)), elbow_left=(1.0, 0.5, -0.5), fist_left=0.15,
    point_left=(-0.2, -0.25, 1.0), palm_left=(-1.0, 0.0, 0.0),
    hand_right=("head", (-0.125, 0.06, 0.07)), elbow_right=(1.0, 0.5, -0.5), fist_right=0.15,
    point_right=(0.2, -0.25, 1.0), palm_right=(-1.0, 0.0, 0.0),
)
ROAR = make(
    hips=(0.0, 0.03, 0.84), turn=10.0, lean=4.0, spine=(-14.0, 0.0, 0.0), head=(-24.0, 6.0, 0.0), shrug=20.0,
    foot_left=(0.24, 0.13, 0.075), foot_right=(-0.25, -0.17, 0.085),
    hand_left=(0.52, 0.12, 1.02), elbow_left=(1.0, -0.6, 0.3), point_left=None, palm_left=(-0.4, 1.0, 0.0),
    hand_right=(-0.52, 0.06, 1.02), elbow_right=(1.0, -0.6, 0.3), point_right=None, palm_right=(-0.4, 1.0, 0.0),
    reach_left=-8.0, reach_right=-8.0,
)
FLINCH = make(
    hips=(-0.02, -0.07, 0.81), turn=36.0, lean=14.0, tilt=-7.0, spine=(24.0, 6.0, -14.0), head=(20.0, 20.0, -16.0),
    shrug=20.0,
    hand_left=("chest", (0.03, 0.255, -0.12)), elbow_left=(1.0, 0.0, -1.0), point_left=(-1.0, 0.2, 0.0),
    hand_right=("chest", (-0.14, 0.26, -0.11)), elbow_right=(1.1, 0.0, -0.8), point_right=(0.3, 0.6, 0.4),
)


# ------------------------------------------------------------------ movement between poses
def ease(kind, t):
    if kind == "snap":  # leaves fast, arrives gently
        return 1 - (1 - t) ** 3
    if kind == "drive":  # gathers speed all the way into the blow
        return t ** 2.2
    if kind == "throw":  # a lighter blow, up to speed sooner
        return t ** 1.7
    if kind == "linear":
        return t
    return t * t * (3 - 2 * t)


def blend(a, b, share):
    result = {}
    for key in set(a) | set(b):
        x, y = a.get(key), b.get(key)
        if key.startswith(("hand_", "foot_left", "foot_right")) and not key.startswith(("foot_turn", "foot_pitch")):
            result[key] = Mix(x, y, share)
        elif key.startswith(("point_", "knee_")):
            if x is None and y is None:
                result[key] = None
            else:
                # An unset direction takes over from the other side halfway.
                if x is None or y is None:
                    result[key] = x if share < 0.5 else y
                else:
                    result[key] = tuple(Vector(x).lerp(Vector(y), share))
        elif isinstance(x, tuple):
            result[key] = tuple(i + (j - i) * share for i, j in zip(x, y))
        else:
            result[key] = x + (y - x) * share
    return result


def keyframed(keys):
    # keys: (seconds, pose, easing into it)
    def at(seconds):
        if seconds <= keys[0][0]:
            return keys[0][1]
        for (start, a, _), (end, b, kind) in zip(keys, keys[1:]):
            if seconds <= end:
                return blend(a, b, ease(kind, (seconds - start) / (end - start)))
        return keys[-1][1]

    return at, keys[-1][0]


def shifted(pose, **offsets):
    result = dict(pose)
    for key, offset in offsets.items():
        value = result[key]
        if isinstance(value, tuple) and value and isinstance(value[0], str):
            result[key] = (value[0], tuple(i + j for i, j in zip(value[1], offset)))
        elif isinstance(value, tuple):
            result[key] = tuple(i + j for i, j in zip(value, offset))
        else:
            result[key] = value + offset
    return result


# The arms of one pose on the body of another, for when they do not move at the same moment.
def with_arms(body, arms):
    return {
        key: (arms if key.startswith(("hand_", "elbow_", "point_", "palm_", "reach_", "fist_")) else body)[key] for key in body
    }


def loop(seconds, shape):
    return (lambda t: shape((t / seconds) % 1.0)), seconds


def breathing(pose, depth, seconds, breaths=1, sway=0.0):
    def shape(phase):
        breath = math.sin(phase * breaths * 2 * math.pi)
        drift = math.sin(phase * 2 * math.pi)
        changed = shifted(
            pose, hips=(sway * drift, 0, -depth * 0.5 * (1 + breath)),
            spine=(depth * 90 * breath, 0, sway * 110 * drift), shrug=depth * 130 * breath,
            head=(depth * 40 * breath, 0, sway * 90 * drift),
        )
        for side, sign in (("left", 1), ("right", -1)):
            hand = changed["hand_" + side]
            if not isinstance(hand[0], str):
                changed["hand_" + side] = (hand[0] + sway * drift * 0.6, hand[1], hand[2] - depth * 0.6 * breath)
        return changed

    return loop(seconds, shape)


# A foot stepping flat: planted and sliding under the body, then lifted and brought back.
def step(phase, stance, travel, lift):
    if phase < stance:
        share = phase / stance
        return travel * (0.5 - share), 0.0
    share = (phase - stance) / (1 - stance)
    eased = share * share * (3 - 2 * share)
    return travel * (eased - 0.5), lift * math.sin(math.pi * share)


# Height of the floor under a planted sole.
FLOOR = 0.009


# ------------------------------------------------------------------ the walk
# Each foot lands on its heel, rolls flat, lifts its heel over the ball with the toes left behind, pushes
# off and swings through. While it is down, the part touching the floor moves back at exactly WALK_SPEED.
# A phase is a share of one whole stride, counted from that foot's own heel landing.
WALK_SECONDS = 1.1
WALK_STRIDE = 1.2
WALK_SPEED = WALK_STRIDE / WALK_SECONDS
WALK_PUSH_OFF = 0.62
WALK_CLEARANCE = 0.07
WALK_REACH = 0.245
# Degrees the sole is pitched: negative has the toes up, positive the heel up.
WALK_FOOT_PITCH = (
    (0.0, -19), (0.05, -9), (0.11, 0), (0.32, 0), (0.41, 4.5), (0.50, 13), (0.56, 27), (0.62, 48),
    (0.67, 56), (0.76, 34), (0.84, 6), (0.92, -14), (0.97, -20),
)
WALK_TOE_PITCH = (
    (0.0, -21), (0.05, -11), (0.12, 0), (0.59, 0), (0.71, 36), (0.77, 24), (0.85, 0), (0.92, -20), (0.97, -24),
)


# A smooth curve through (phase, value) points that repeats every stride and never overshoots them.
def curve(points, phase):
    phase %= 1.0
    before = [(at - 1, value) for at, value in points[-2:]]
    keys = before + list(points) + [(at + 1, value) for at, value in points[:3]]
    slopes = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(keys, keys[1:])]

    def tangent(index):
        left, right = slopes[index - 1], slopes[index]
        return 0.0 if left * right <= 0 else 2 * left * right / (left + right)

    index = next(i for i in range(1, len(keys) - 2) if keys[i][0] <= phase < keys[i + 1][0])
    (start, a), (end, b) = keys[index], keys[index + 1]
    return travelled(a, b, tangent(index), tangent(index + 1), end - start, (phase - start) / (end - start))


# From a to b over a length of time, leaving and arriving at the given speeds.
def travelled(a, b, speed_out, speed_in, length, share):
    squared, cubed = share * share, share ** 3
    return (
        a * (2 * cubed - 3 * squared + 1) + speed_out * (length * (cubed - 2 * squared + share))
        + b * (3 * squared - 2 * cubed) + speed_in * (length * (cubed - squared))
    )


# Where the ankle is while its foot is down: rolling over the heel or the ball, whichever touches the floor.
# The reach is how far in front of the hips the ankle would be at landing, if the foot were flat.
def planted_ankle(side_name, sideways, foot_turn, phase, pitches, reach, stride):
    ankle, ball = heads[side_name + "Foot"], heads[side_name + "ToeBase"]
    heel = Vector((ankle.x, ankle.y + 0.035, 0.0))
    pitch = curve(pitches, phase)
    # The pad under the ball is thick, and rolls as the heel comes up.
    padding = 0.013 * math.sin(math.radians(max(pitch, 0)))
    flat = point(sideways, reach - stride * phase, ankle.z + FLOOR + padding)
    pivot = heel if pitch < 0 else ball
    return flat + turning(foot_turn) @ (pivot - ankle) - turning(foot_turn, pitch) @ (pivot - ankle)


def walking_ankle(side_name, sideways, foot_turn, phase):
    def on_floor(at):
        return planted_ankle(side_name, sideways, foot_turn, at, WALK_FOOT_PITCH, WALK_REACH, WALK_STRIDE)

    if phase < WALK_PUSH_OFF:
        return on_floor(phase)
    # In the air: leave the floor and meet it again at the speeds the rolling foot has there.
    tiny = 0.002
    leaving, landing = on_floor(WALK_PUSH_OFF), on_floor(0.0)
    share = (phase - WALK_PUSH_OFF) / (1 - WALK_PUSH_OFF)
    swung = travelled(
        leaving, landing,
        (leaving - on_floor(WALK_PUSH_OFF - tiny)) / tiny, (on_floor(tiny) - landing) / tiny,
        1 - WALK_PUSH_OFF, share,
    )
    # Lifted early, where the toes still hang down and would catch the floor.
    return swung + Vector((0, 0, WALK_CLEARANCE * 5.9 * share ** 1.5 * (1 - share) ** 3))


def wave(phase, peak, times=1):
    return math.cos(2 * math.pi * times * (phase - peak))


# A fighter closing in: hands up, chin down, weight low over a wide base, and the shoulders rolling behind
# each step. Feet on their own tracks and level hips keep it from reading as a stroll.
def advancing():
    def shape(phase):
        changed = dict(ADVANCING_POSE)
        for side, side_name, sign, at in (("left", "Left", 1, phase), ("right", "Right", -1, (phase + 0.5) % 1)):
            foot_turn = -6.0 if side == "left" else 18.0
            ankle = walking_ankle(side_name, sign * 0.155, foot_turn, at)
            changed["foot_" + side] = (ankle.x, -ankle.y, ankle.z)
            changed["foot_turn_" + side] = foot_turn
            changed["foot_pitch_" + side] = curve(WALK_FOOT_PITCH, at)
            changed["toe_pitch_" + side] = curve(WALK_TOE_PITCH, at)
            # The hands stay up, each pumping a little against its own leg.
            left, forwards, up = ADVANCING_POSE["hand_" + side]
            changed["hand_" + side] = (left, forwards + 0.045 * wave(at, 0.52), up + 0.012 * wave(at, 0.52))
        # The weight drops heavily onto each foot.
        changed["hips"] = (0.012 * wave(phase, 0.29), 0.0, 0.892 - 0.016 * wave(phase, 0.03, 2))
        changed["turn"] = 14 + 5 * wave(phase, 0.0)
        changed["tilt"] = -1.0 * wave(phase, 0.2)
        changed["lean"] = 7 + 1.5 * wave(phase, 0.08, 2)
        changed["spine"] = (12 - 1.5 * wave(phase, 0.12, 2), -4 - 9 * wave(phase, 0.03), 1.5 * wave(phase, 0.22))
        changed["head"] = (8 + 1.0 * wave(phase, 0.12, 2), 6.0, 0.0)
        return changed

    return loop(WALK_SECONDS, shape)


# ------------------------------------------------------------------ the run
# Each foot lands nearly flat just ahead of the hips, the knee gives under the weight, and the ball pushes
# off well behind. Then the heel is folded up behind and the knee driven through. Between one foot's push
# and the other's landing both are off the floor. Phases count from that foot's own landing.
RUN_SECONDS = 0.68
RUN_STRIDE = 1.2
RUN_SPEED = RUN_STRIDE / RUN_SECONDS
RUN_PUSH_OFF = 0.39
RUN_REACH = 0.065
# Height of the hips on average, and of the joints at the top of the legs.
RUN_HIPS = 0.945
RUN_HIP_JOINT = RUN_HIPS + heads["LeftUpLeg"].z - heads["Hips"].z
RUN_FOOT_PITCH = (
    (0.0, -7), (0.045, 0), (0.15, 0), (0.24, 7), (0.32, 19), (0.39, 37), (0.48, 66), (0.58, 88), (0.68, 76),
    (0.77, 40), (0.87, 8), (0.95, -9),
)
RUN_TOE_PITCH = (
    (0.0, -9), (0.05, 0), (0.34, 0), (0.39, 10), (0.49, 55), (0.59, 84), (0.69, 72), (0.78, 34), (0.87, 0), (0.95, -13),
)
# Degrees the thigh is in front of the hip, and the knee is bent, while the leg swings through.
RUN_SWING = ((0.52, -10, 70), (0.62, 14, 98), (0.72, 41, 97), (0.83, 51, 76), (0.93, 34, 43))


# The smoothest path through (moment, place) stops, leaving and arriving at the given speeds.
def glide(stops, speed_out, speed_in, moment):
    times = np.array([at for at, _ in stops])
    places = np.array([tuple(place) for _, place in stops])
    lengths, count = np.diff(times), len(stops)
    steps = np.diff(places, axis=0) / lengths[:, None]
    system, wanted = np.eye(count), np.zeros((count, 3))
    wanted[0], wanted[-1] = speed_out, speed_in
    for i in range(1, count - 1):
        before, after = lengths[i - 1], lengths[i]
        system[i, i - 1:i + 2] = after, 2 * (before + after), before
        wanted[i] = 3 * (after * steps[i - 1] + before * steps[i])
    speeds = np.linalg.solve(system, wanted)
    i = min(int(np.searchsorted(times, moment, "right")) - 1, count - 2)
    share = (moment - times[i]) / lengths[i]
    return Vector(travelled(places[i], places[i + 1], speeds[i], speeds[i + 1], lengths[i], share))


def running_ankle(side_name, sideways, foot_turn, phase):
    def on_floor(at):
        return planted_ankle(side_name, sideways, foot_turn, at, RUN_FOOT_PITCH, RUN_REACH, RUN_STRIDE)

    def swinging(thigh, bend):
        hip, knee, ankle = (heads[side_name + part] for part in ("UpLeg", "Leg", "Foot"))
        thigh, shin = math.radians(thigh), math.radians(thigh - bend)
        upper, lower = (knee - hip).length, (ankle - knee).length
        return point(
            sideways, upper * math.sin(thigh) + lower * math.sin(shin),
            RUN_HIP_JOINT - upper * math.cos(thigh) - lower * math.cos(shin),
        )

    if phase < RUN_PUSH_OFF:
        return on_floor(phase)
    tiny = 0.002
    leaving, landing = on_floor(RUN_PUSH_OFF), on_floor(0.0)
    stops = [(at, swinging(thigh, bend)) for at, thigh, bend in RUN_SWING]
    return glide(
        [(RUN_PUSH_OFF, leaving), *stops, (1.0, landing)],
        (leaving - on_floor(RUN_PUSH_OFF - tiny)) / tiny, (on_floor(tiny) - landing) / tiny, phase,
    )


def running():
    def shape(phase):
        changed = dict(RUN_POSE)
        for side, side_name, sign, at in (("left", "Left", 1, phase), ("right", "Right", -1, (phase + 0.5) % 1)):
            foot_turn = -sign * 5.0
            ankle = running_ankle(side_name, sign * 0.07, foot_turn, at)
            changed["foot_" + side] = (ankle.x, -ankle.y, ankle.z)
            changed["foot_turn_" + side] = foot_turn
            changed["foot_pitch_" + side] = curve(RUN_FOOT_PITCH, at)
            changed["toe_pitch_" + side] = curve(RUN_TOE_PITCH, at)
            # The arms drive against the legs, the elbow closing in front and opening behind.
            changed["hand_" + side] = ("arm_" + side, (-29 + 37 * wave(at, 0.40), 108 + 14 * wave(at, 0.45), 17.0))
            changed["reach_" + side] = 7 * wave(at, 0.40)
        # Lowest over the standing foot and highest in the air, where it falls as fast as anything does.
        changed["hips"] = (0.012 * wave(phase, 0.20), 0.0, RUN_HIPS - 0.028 * wave(phase, 0.15, 2))
        changed["turn"] = 7 * wave(phase, 0.90)
        changed["tilt"] = -3.5 * wave(phase, 0.17)
        changed["lean"] = 12 + 1.5 * wave(phase, 0.32, 2)
        changed["spine"] = (8 + 1.5 * wave(phase, 0.20, 2), -20 * wave(phase, 0.91), 4 * wave(phase, 0.19))
        changed["head"] = (4 + 1.2 * wave(phase, 0.24, 2), -2 * wave(phase, 0.92), 0.8 * wave(phase, 0.22))
        return changed

    return loop(RUN_SECONDS, shape)


# ------------------------------------------------------------------ the hurt walk
# A limp: the good left leg carries him for long, the hurt right one is hurried off the floor. Both planted
# feet move back at the same speed, so neither slides.
HURT_WALK_SECONDS = 1.3
HURT_WALK_STRIDE = 0.8
HURT_WALK_SPEED = HURT_WALK_STRIDE / HURT_WALK_SECONDS
# Which share of a stride each foot is down, and when in the stride it lands.
HURT_WALK_STANCE = {"left": (0.72, 0.0), "right": (0.52, 0.56)}


def limping():
    def shape(phase):
        changed = dict(HURT)
        for side, sign in (("left", 1), ("right", -1)):
            stance, lands = HURT_WALK_STANCE[side]
            at = (phase - lands) % 1.0
            forwards, up = step(at, stance, HURT_WALK_STRIDE * stance, 0.055 if side == "left" else 0.03)
            changed["foot_" + side] = (sign * 0.11, 0.02 + forwards, 0.075 + up)
            changed["foot_turn_" + side] = 6.0 if side == "left" else -14.0
            changed["foot_pitch_" + side] = 0.0 if at < stance else 14 * math.sin(math.pi * (at - stance) / (1 - stance))
        # He drops and lurches over the hurt leg as it takes his weight, and winces.
        loaded = max(0.0, wave(phase, 0.82)) ** 2
        over = wave(phase, 0.36)
        changed["hips"] = (0.02 + 0.028 * over, -0.02, 0.882 - 0.038 * loaded)
        changed["turn"] = 8 + 5 * wave(phase, 0.0)
        changed["lean"] = 9 + 4 * loaded
        changed["tilt"] = 2 + 5 * loaded
        changed["spine"] = (17 + 8 * loaded, -4 * wave(phase, 0.05), 11 + 5 * loaded)
        changed["head"] = (10.0, 9 + 9 * loaded, -5 - 3 * loaded)
        changed["shrug"] = 2 + 10 * loaded
        # The free arm hangs and swings a little for balance; the other stays clamped to his side.
        changed["hand_left"] = ("arm_left", (-3 + 9 * wave(phase, 0.55), 26 + 4 * wave(phase, 0.6), 16.0))
        changed["palm_left"] = (-0.5, -0.8, -0.2)
        changed["point_left"] = None
        return changed

    return loop(HURT_WALK_SECONDS, shape)


def backing_away(seconds):
    def shape(phase):
        changed = dict(GUARD)
        for side, at in (("right", phase), ("left", (phase + 0.5) % 1)):
            # Going backwards, so a planted foot slides forwards under the body.
            forwards, up = step(at, 0.6, -0.26, 0.05)
            home = GUARD["foot_" + side]
            changed["foot_" + side] = (home[0], home[1] + forwards, home[2] + up)
        changed["hips"] = (0.0, -0.03, 0.865 + 0.012 * math.cos(4 * math.pi * phase))
        changed["lean"] = 1.0
        changed["head"] = (10.0, 8.0, 0.0)
        return changed

    return loop(seconds, shape)


# The guard carried forwards, a little more open and squarer than when standing to trade.
ADVANCING_POSE = make(
    GUARD, hips=(0.0, 0.0, 0.892), turn=14.0, lean=7.0, shrug=8.0, neck_back=10.0, reach_left=4.0,
    hand_left=(0.22, 0.33, 1.23), hand_right=(-0.23, 0.265, 1.23),
)
# Upright, with the arms hanging loose: what the run starts from.
WALK_POSE = make(
    STAND, hips=(0.0, 0.0, 0.932), turn=4.0, lean=1.0, spine=(2.0, 0.0, 0.0), head=(2.0, 2.0, 0.0), neck_back=9.0,
    hand_left=(0.25, 0.04, 0.855), hand_right=(-0.25, 0.04, 0.855), fist_left=0.4, fist_right=0.4,
    elbow_left=(0.35, -1.0, 0.0), elbow_right=(0.35, -1.0, 0.0),
)
# Leaning into it, with loose fists and the elbows bent.
RUN_POSE = make(
    WALK_POSE, neck_back=6.0, fist_left=0.92, fist_right=0.92, palm_left=(-1.0, -0.15, -0.25), palm_right=(-1.0, -0.15, -0.25),
    elbow_left=(0.25, -0.7, -0.9), elbow_right=(0.25, -0.7, -0.9),
)

# ------------------------------------------------------------------ getting the breath back
# Propped on the thighs with straight-ish arms, panting: a quick breath in lifts the chest, shoulders and
# head, and a longer one out lets them drop. The hands and feet stay where they are. Two breaths, not quite
# alike, make one loop.
BREATHLESS_SECONDS = 2.6
BREATHLESS = ((0.0, 0.0), (0.19, 1.0), (0.24, 0.96), (0.49, 0.06), (0.67, 0.86), (0.72, 0.82), (0.97, 0.0))
BREATHLESS_POSE = make(
    turn=6.0, neck_back=4.0, foot_left=(0.20, 0.06, 0.072), foot_turn_left=14.0, foot_right=(-0.20, -0.01, 0.072),
    foot_turn_right=20.0, foot_pitch_right=0.0,
    hand_left=("thigh_left", (0.045, 0.155, 0.15)), elbow_left=(1.0, -0.2, -0.5), fist_left=0.27,
    point_left=(-0.27, 0.66, -0.70), palm_left=(0.0, -0.7, -0.7),
    hand_right=("thigh_right", (0.03, 0.14, 0.13)), elbow_right=(1.0, 0.1, -0.5), fist_right=0.27,
    point_right=(0.27, 0.66, -0.70), palm_right=(0.0, -0.7, -0.7),
    reach_left=4.0, reach_right=4.0,
)


def catching_breath():
    def shape(phase):
        chest, shoulders, head = (curve(BREATHLESS, phase - late) for late in (0.0, 0.015, 0.045))
        sway = wave(phase, 0.3)
        changed = dict(BREATHLESS_POSE)
        changed["hips"] = (0.012 * sway, -0.20 - 0.006 * chest, 0.825 + 0.010 * chest)
        changed["lean"] = 39 - 3 * chest
        changed["tilt"] = -1.0 * sway
        changed["spine"] = (38 - 11 * chest, 1.5 * sway, 1.5 * sway)
        changed["shrug"] = 3 + 13 * shoulders
        changed["head"] = (4 + 2 * wave(phase, 0.45), 40 - 17 * head, 2 * wave(phase, 0.4))
        return changed

    return loop(BREATHLESS_SECONDS, shape)


# ------------------------------------------------------------------ the defending stance
# The fists go up to the temples, the forearms shield the sides of the head and the elbows the ribs, with
# the chin down and the eyes looking out between. Once up, the fighter keeps swaying and bobbing behind it:
# everything after SHELL_UP_SECONDS repeats.
SHELL_UP_SECONDS = 0.4
SHELL_SWAY_SECONDS = 1.6
SHELL = make(
    hips=(0.0, -0.035, 0.835), turn=20.0, lean=10.0, spine=(19.0, -8.0, 0.0), head=(6.0, 15.0, 0.0), neck_back=5.0,
    shrug=13.0,
    hand_left=("head", (0.130, 0.145, -0.022)), elbow_left=(0.4, 0.15, -1.0), point_left=(-0.12, -0.08, 1.0),
    hand_right=("head", (-0.130, 0.125, -0.027)), elbow_right=(0.4, 0.15, -1.0), point_right=(0.12, -0.08, 1.0),
    palm_left=(-1.0, -0.6, 0.0), palm_right=(-1.0, -0.6, 0.0), reach_left=12.0, reach_right=12.0,
)


def shelling_up():
    def swaying(seconds):
        phase = seconds / SHELL_SWAY_SECONDS
        side, late = wave(phase, 0.25), wave(phase, 0.31)
        # Dips under each sway, and tightens the arms a little on the way down.
        dip = 0.5 - 0.5 * wave(phase, 0.02, 2)
        return shifted(
            SHELL, hips=(0.032 * side, 0.0, -0.016 * dip), tilt=2.0 * side, turn=3.0 * side,
            spine=(3.0 * dip, -4.0 * late, 5.0 * late), head=(-1.5 * late, 2.0 * dip, -2.0 * late), shrug=3.0 * dip,
            hand_left=(-0.006 * dip, 0.0, 0.008 * late), hand_right=(0.006 * dip, 0.0, -0.008 * late),
        )

    def at(seconds):
        held = swaying(seconds)
        if seconds >= SHELL_UP_SECONDS:
            return held
        # The arms are up before the body has sunk behind them, a little too deep at first.
        arms, body = (blend(GUARD, held, ease("smooth", min(1, seconds / takes))) for takes in (0.22, 0.28))
        rising = with_arms(body, arms)
        share = seconds / SHELL_UP_SECONDS
        sunk = 16 * share ** 2 * (1 - share) ** 2
        return shifted(rising, hips=(0.0, 0.0, -0.022 * sunk), spine=(4.0 * sunk, 0.0, 0.0), shrug=4.0 * sunk)

    return at, SHELL_UP_SECONDS + SHELL_SWAY_SECONDS


guard_loop = breathing(GUARD, 0.011, 1.4)


# ------------------------------------------------------------------ the jab
# The lead hand shoots straight out from the guard and straight back, with hardly any wind-up to give it
# away. The body goes first: the back foot drives, the lead foot steps in and the shoulder follows, so that
# the arm only has to whip out at the end. The fist turns over as it lands, the lead shoulder covers the
# chin and the other hand stays by the jaw. It is timed like every punch: see choose-clips.ts.
JAB_LOAD = make(
    hips=(-0.012, -0.035, 0.872), turn=24.0, lean=5.0, spine=(12.0, -9.0, 0.0), head=(6.0, 6.0, 0.0), shrug=5.0,
    hand_left=(0.185, 0.345, 1.325), reach_left=0.0, hand_right=("head", (-0.125, 0.15, -0.11)), foot_pitch_right=8.0,
)
JAB_CONTACT = make(
    hips=(0.012, 0.115, 0.866), turn=48.0, lean=11.0, spine=(4.0, 18.0, -4.0), head=(8.0, 10.0, -3.0), shrug=19.0,
    hand_left=(0.02, 0.862, 1.455), elbow_left=(0.5, 0.0, -1.0), point_left=(-0.10, 1.0, 0.03),
    palm_left=(-0.15, 0.0, -1.0), reach_left=26.0, lift_left=13.0,
    hand_right=("head", (-0.18, 0.11, -0.11)), elbow_right=(1.3, -0.1, -1.0), point_right=(0.10, 0.16, 1.0),
    foot_left=(0.15, 0.345, 0.075), foot_right=(-0.166, -0.205, 0.085), foot_turn_right=36.0, foot_pitch_right=32.0,
)
JAB_THROUGH = shifted(JAB_CONTACT, hand_left=(-0.004, 0.012, 0.0), turn=2.0, spine=(0.0, 3.0, 0.0), hips=(0.0, 0.008, -0.004))


def passing_through(stops):
    """One unbroken movement through (seconds, pose, speed) stops: nobody comes to rest on the way. The speed is in
    stops per second, and None takes it from the time to the stops on either side."""
    def speed(index):
        if stops[index][2] is not None:
            return stops[index][2]
        before, after = (1 / (stops[i + 1][0] - stops[i][0]) for i in (index - 1, index))
        return 2 * before * after / (before + after)

    def at(seconds):
        for index, ((start, a, _), (end, b, _)) in enumerate(zip(stops, stops[1:])):
            if seconds <= end:
                length = end - start
                share = travelled(0.0, 1.0, speed(index), speed(index + 1), length, max(seconds - start, 0) / length)
                return blend(a, b, share)
        return stops[-1][1]

    return at


# A snap: the knee comes up without a halt, the shin whips out into the blow and straight back.
def kicking():
    out = passing_through([
        (0.0, KICK_GUARD, 0.0), (0.28, KICK_WIND_UP, None), (0.50, KICK_CHAMBER, None), (0.62, KICK_CONTACT, 12.0),
    ])
    back = passing_through([
        (0.62, KICK_CONTACT, 14.0), (0.69, KICK_CHAMBER, None), (0.77, KICK_WIND_UP, None), (0.90, KICK_GUARD, 0.0),
    ])
    return (lambda seconds: out(seconds) if seconds <= 0.62 else back(seconds)), 0.90


def jabbing():
    seconds = 0.6

    def driven(at_seconds, leaves, lands, returns, home, kind):
        """From 0 in the guard to 1 at full reach, and back."""
        def share(start, end):
            return min(max((at_seconds - start) / (end - start), 0.0), 1.0)

        return ease(kind, share(leaves, lands)) - ease("smooth", share(returns, home))

    def stages(at_seconds):
        # One unbroken movement: the small dip that loads it swells and fades while the drive is already under way.
        loading = blend(GUARD, JAB_LOAD, math.sin(math.pi * min(at_seconds / 0.24, 1.0)) ** 2)
        reach = blend(JAB_CONTACT, JAB_THROUGH, ease("smooth", min(max((at_seconds - 0.28) / 0.04, 0.0), 1.0)))
        body = blend(loading, reach, driven(at_seconds, 0.03, 0.29, 0.31, 0.58, "smooth"))
        arms = blend(loading, reach, driven(at_seconds, 0.07, 0.28, 0.31, 0.52, "throw"))
        return body, arms

    def at(seconds):
        pose = with_arms(*stages(seconds))
        # The wrist is in line with the forearm for as long as the arm is out.
        pose["straight_left"] = ease("smooth", min(max((seconds - 0.15) / 0.08, 0), 1, max((0.44 - seconds) / 0.12, 0)))
        # The lead foot skims the floor as it steps in, and again as it comes back.
        ankle = resolve(None, pose["foot_left"])
        stepping = sum(math.sin(math.pi * min(max((seconds - start) / takes, 0), 1)) for start, takes in ((0.14, 0.12), (0.34, 0.2)))
        pose["foot_left"] = (ankle.x, -ankle.y, ankle.z + 0.018 * stepping)
        return pose

    return at, seconds


# ------------------------------------------------------------------ taking a hit
# A hard punch or kick in the face. The head goes first, snapping back and round to the right, the way the
# kick sweeps it, before the rest of the body knows about it. That drags the chest round and bursts the
# guard open, he stumbles back a step with his knees giving, his head lolls forwards, and only then does he
# gather himself, get his hands up and step back in.
HIT_REELING = make(
    hips=(-0.035, -0.115, 0.868), turn=40.0, lean=-13.0, tilt=-4.0, spine=(-22.0, 16.0, -8.0), shrug=6.0,
    foot_pitch_left=-10.0,
)
HIT_STUMBLING = make(
    hips=(-0.045, -0.225, 0.795), turn=42.0, lean=3.0, tilt=-3.0, spine=(9.0, 10.0, -7.0), shrug=0.0,
    foot_left=(0.165, 0.13, 0.075), foot_right=(-0.215, -0.47, 0.085), foot_turn_right=52.0, foot_pitch_right=14.0,
)
HIT_SAGGING = make(
    HIT_STUMBLING, hips=(-0.02, -0.19, 0.785), turn=36.0, lean=9.0, tilt=2.0, spine=(20.0, 2.0, 3.0),
    foot_pitch_right=8.0,
)
HIT_GATHERING = make(
    HIT_STUMBLING, hips=(0.0, -0.15, 0.835), turn=31.0, lean=6.0, tilt=0.0, spine=(14.0, -2.0, 1.0), shrug=4.0,
    foot_pitch_right=8.0,
)
LOOSE_ARMS = {"fist_left": 0.6, "fist_right": 0.6, "point_left": None, "point_right": None, "palm_left": (-1.0, 0.0, 0.0)}
HIT_FLUNG = make(
    GUARD | LOOSE_ARMS, hand_left=(0.43, 0.13, 1.33), elbow_left=(0.8, -0.3, -1.0),
    hand_right=(-0.42, -0.08, 1.30), elbow_right=(0.8, -0.4, -1.0),
)
HIT_DROPPED = make(
    HIT_FLUNG, hand_left=(0.30, 0.01, 0.875), elbow_left=(0.6, -1.0, -0.1), hand_right=(-0.37, -0.22, 0.875),
    elbow_right=(0.6, -1.0, -0.1), fist_left=0.45, fist_right=0.45,
)
HIT_RAISING = make(
    HIT_FLUNG, hand_left=(0.19, 0.22, 1.22), elbow_left=(0.8, -0.2, -0.9), hand_right=(-0.25, 0.08, 1.10),
    elbow_right=(0.8, -0.3, -0.9), fist_left=0.9, fist_right=0.9,
)


def taking_hit():
    body, seconds = keyframed([
        (0.0, GUARD, "smooth"), (0.02, shifted(GUARD, hips=(0.0, -0.008, 0.0)), "linear"), (0.15, HIT_REELING, "snap"), (0.33, HIT_STUMBLING, "smooth"),
        (0.56, HIT_SAGGING, "smooth"), (0.86, HIT_GATHERING, "smooth"), (1.2, GUARD, "smooth"), (1.3, GUARD, "linear"),
    ])
    arms, _ = keyframed([
        (0.0, GUARD, "smooth"), (0.03, GUARD, "linear"), (0.18, HIT_FLUNG, "snap"), (0.44, HIT_DROPPED, "smooth"),
        (0.58, shifted(HIT_DROPPED, hand_left=(-0.01, 0.07, 0.01), hand_right=(0.02, 0.08, 0.01)), "smooth"),
        (0.86, HIT_RAISING, "smooth"), (1.12, GUARD, "smooth"), (1.3, GUARD, "linear"),
    ])
    head, _ = keyframed([
        (0.0, GUARD, "smooth"), (0.07, make(head=(64.0, -40.0, -36.0)), "snap"),
        (0.14, make(head=(70.0, -38.0, -38.0)), "smooth"), (0.36, make(head=(54.0, 12.0, -14.0)), "smooth"),
        (0.56, make(head=(24.0, 30.0, 4.0)), "smooth"), (0.72, make(head=(6.0, 20.0, 5.0)), "smooth"),
        (0.92, make(head=(9.0, 6.0, -2.0)), "smooth"), (1.2, GUARD, "smooth"),
    ])

    def at(seconds):
        pose = with_arms(body(seconds), arms(seconds))
        pose["head"] = head(seconds)["head"]
        pose["foot_right"] = stepping("foot_right", seconds, HIT_STUMBLING, (0.07, 0.29), (0.88, 1.10), 0.055)
        pose["foot_left"] = stepping("foot_left", seconds, HIT_STUMBLING, (0.26, 0.46), (0.98, 1.20), 0.022)
        return pose

    return at, seconds


# Where a foot is that steps out of the guard into another pose, and later back again.
def stepping(foot, seconds, away, leaves, returns, height):
    def progress(start, end):
        return min(max((seconds - start) / (end - start), 0), 1)

    out, back = progress(*leaves), progress(*returns)
    left, forwards, up = Vector(GUARD[foot]).lerp(Vector(away[foot]), ease("smooth", out) - ease("smooth", back))
    return (left, forwards, up + height * (math.sin(math.pi * out) + math.sin(math.pi * back)))


# ------------------------------------------------------------------ knocked out
# The blow snaps his head back and he is gone before his body knows it. Nothing holds him up any more: the
# knees fold, he drops onto his backside behind his own heels, the back slaps down, the head after it, and
# the arms and legs last of all. The head rolls to one side and he does not move again. The game holds the
# last frame for the rest of the fight.


# Which way each knee points, so that it never swaps sides as the leg folds and opens.
def knee_ahead(side_name):
    sign, turn = (1, GUARD["foot_turn_left"]) if side_name == "left" else (-1, GUARD["foot_turn_right"])
    pole = turning(turn) @ point(sign * 0.12, 1, 0)
    return (pole.x, -pole.y, pole.z)


KO_GUARD = make(
    knee_left=knee_ahead("left"), knee_right=knee_ahead("right"), limp_left=0.0, limp_right=0.0,
)
# Hips and trunk, falling faster all the way down, and folding to one side as nothing holds them straight.
KO_STRUCK = make(KO_GUARD, hips=(0.0, -0.045, 0.89), turn=30.0, lean=-5.0, spine=(-4.0, 2.0, -3.0), shrug=2.0)
KO_BUCKLING = make(
    KO_GUARD, hips=(0.03, -0.09, 0.71), turn=20.0, lean=1.0, tilt=-8.0, spine=(14.0, 8.0, -12.0), shrug=-8.0,
    neck_back=4.0,
)
KO_DROPPING = make(
    KO_BUCKLING, hips=(0.055, -0.27, 0.46), turn=10.0, lean=-15.0, tilt=-11.0, spine=(24.0, 8.0, -12.0),
)
KO_SEATED = make(
    KO_BUCKLING, hips=(0.055, -0.44, 0.165), turn=6.0, lean=-35.0, tilt=-9.0, spine=(24.0, 6.0, -7.0),
)
KO_ROLLING = make(
    KO_SEATED, hips=(0.05, -0.47, 0.15), turn=6.0, lean=-66.0, tilt=-4.0, spine=(12.0, 3.0, -3.0),
)
KO_SLAMMED = make(
    KO_SEATED, hips=(0.045, -0.48, 0.14), turn=5.0, lean=-91.0, tilt=0.0, spine=(-1.0, 3.0, 2.0), neck_back=0.0,
)
KO_REBOUND = shifted(KO_SLAMMED, hips=(0.0, 0.0, 0.022), lean=4.0, spine=(3.0, 0.0, 0.0))
KO_STILL = shifted(KO_SLAMMED, lean=2.0, spine=(1.0, 0.0, 0.0))

# Arms with nothing in them: they drop, are left behind above the falling trunk, then slap down where they
# fall, the wrists limp.
KO_LOOSE = {
    "fist_left": 0.3, "fist_right": 0.3, "limp_left": 1.0, "limp_right": 1.0,
    "palm_left": (-1.0, 0.0, 0.1), "palm_right": (-1.0, 0.0, 0.1),
    "reach_left": 0.0, "reach_right": 0.0, "lift_left": 0.0, "lift_right": 0.0,
    "elbow_left": (0.8, -0.8, -0.3), "elbow_right": (0.8, -0.8, -0.3),
}
KO_HANGING = make(KO_GUARD | KO_LOOSE, hand_left=("arm_left", (-4.0, 22.0, 30.0)), hand_right=("arm_right", (-12.0, 16.0, 28.0)))
KO_TRAILING = make(KO_HANGING, hand_left=("arm_left", (6.0, 26.0, 56.0)), hand_right=("arm_right", (-6.0, 30.0, 52.0)))
# The right arm is flung wide as the trunk drops away from under it, and its hand flops over palm down. Which
# way that hand will lie is set while the wrist is still limp, when nothing shows it.
KO_RIGHT_HAND = {"palm_right": (0.0, 0.0, -1.0), "point_right": (-0.9, 0.44, 0.22)}
KO_RIGHT_FLUNG = make(
    KO_HANGING, hand_right=("arm_right", (45.0, 40.0, 78.0)), elbow_right=(1.0, 0.1, -0.2), **KO_RIGHT_HAND,
)
KO_RIGHT_LANDED = make(
    KO_HANGING | KO_RIGHT_HAND, hand_right=(-0.57, -0.70, 0.11), elbow_right=(1.0, 0.3, -0.2), limp_right=0.0,
    fist_right=0.25,
)
# The left arm only drops by his side and rolls a little away from him. Its hand comes to rest palm down.
KO_LEFT_HAND = {"palm_left": (0.0, 0.0, -1.0), "point_left": (0.15, 0.95, 0.22)}
KO_LEFT_FALLING = make(
    KO_HANGING, hand_left=("arm_left", (6.0, 20.0, 42.0)), elbow_left=(1.0, -0.15, 0.0), **KO_LEFT_HAND,
)
KO_LEFT_LANDED = make(
    KO_HANGING | KO_LEFT_HAND, hand_left=(0.54, -0.50, 0.09), elbow_left=(1.0, -0.1, 0.0), limp_left=0.0,
    fist_left=0.05,
)


def being_knocked_out():
    body, seconds = keyframed([
        (0.0, KO_GUARD, "smooth"), (0.04, KO_GUARD, "linear"), (0.13, KO_STRUCK, "snap"), (0.33, KO_BUCKLING, "throw"),
        (0.46, KO_DROPPING, "linear"), (0.58, KO_SEATED, "linear"), (0.67, KO_ROLLING, "linear"),
        (0.76, KO_SLAMMED, "linear"), (0.84, KO_REBOUND, "snap"), (0.95, KO_STILL, "drive"), (1.8, KO_STILL, "linear"),
    ])
    # The head leads the way back, flops onto one shoulder as the knees go, lags behind the trunk and then
    # whips down.
    head, _ = keyframed([
        (0.0, KO_GUARD, "smooth"), (0.02, KO_GUARD, "linear"), (0.09, make(KO_GUARD, head=(36.0, -40.0, -22.0)), "snap"),
        (0.17, make(KO_GUARD, head=(40.0, -32.0, -28.0)), "smooth"), (0.36, make(KO_GUARD, head=(20.0, 34.0, -34.0)), "smooth"),
        (0.52, make(KO_GUARD, head=(10.0, 32.0, -32.0)), "smooth"), (0.66, make(KO_GUARD, head=(4.0, 6.0, -20.0)), "smooth"),
        (0.85, make(KO_GUARD, head=(0.0, -124.0, 0.0)), "drive"), (0.96, make(KO_GUARD, head=(0.0, -97.0, 0.0)), "snap"),
        (1.08, make(KO_GUARD, head=(0.0, -117.0, 0.0)), "drive"),
        (1.55, make(KO_GUARD, head=(0.0, -114.0, 0.0), head_roll=42.0), "smooth"),
        (1.8, make(KO_GUARD, head=(0.0, -114.0, 0.0), head_roll=42.0), "linear"),
    ])
    # Each arm in its own time and by its own way.
    arms = {}
    arms["right"], _ = keyframed([
        (0.0, KO_GUARD, "smooth"), (0.05, KO_GUARD, "linear"), (0.29, KO_HANGING, "smooth"),
        (0.56, KO_TRAILING, "smooth"), (0.73, KO_RIGHT_FLUNG, "smooth"), (0.90, KO_RIGHT_LANDED, "drive"),
        (0.99, shifted(KO_RIGHT_LANDED, hand_right=(0.0, 0.01, 0.07)), "snap"),
        (1.13, KO_RIGHT_LANDED, "drive"), (1.8, KO_RIGHT_LANDED, "linear"),
    ])
    arms["left"], _ = keyframed([
        (0.0, KO_GUARD, "smooth"), (0.10, KO_GUARD, "linear"), (0.38, KO_HANGING, "smooth"),
        (0.66, KO_LEFT_FALLING, "smooth"), (0.98, KO_LEFT_LANDED, "smooth"),
        (1.07, shifted(KO_LEFT_LANDED, hand_left=(0.01, 0.0, 0.035)), "snap"),
        (1.22, KO_LEFT_LANDED, "drive"), (1.8, KO_LEFT_LANDED, "linear"),
    ])

    def at(seconds):
        pose = dict(body(seconds))
        for key in ("head", "head_roll"):
            pose[key] = head(seconds)[key]
        for side, arm in arms.items():
            moved = arm(seconds)
            for part in ("hand_", "elbow_", "point_", "palm_", "reach_", "fist_", "limp_"):
                pose[part + side] = moved[part + side]
        for side in ("left", "right"):
            pose.update(falling_foot(side, seconds))
        return pose

    return at, seconds


# A foot stays where it stood until the backside has landed and taken the weight off it. Then the jolt
# throws it up, and it drops where the leg comes to rest and rolls outwards.
def falling_foot(side, seconds):
    sign = 1 if side == "left" else -1
    rest_at, leaves, lands, kick, pitch, turn, knee, caved, rises = {
        "left": ((0.27, 0.36, 0.045), 0.60, 0.94, 0.12, -52.0, -34.0, (0.45, 0.2, 1.0), (-0.25, 1.0, 0.1), 0.0),
        "right": ((-0.40, 0.16, 0.045), 0.64, 1.04, 0.15, -38.0, 62.0, (-1.0, 0.25, 0.7), (0.15, 1.0, -0.3), 30.0),
    }[side]

    def progress(start, end):
        return ease("smooth", min(max((seconds - start) / (end - start), 0), 1))

    moved, rolled = progress(leaves, lands), progress(lands - 0.1, lands + 0.35)
    lifted = math.sin(math.pi * min(max((seconds - leaves) / (lands - leaves), 0), 1))
    # A small second bounce of the heel.
    bounced = 0.25 * math.sin(math.pi * min(max((seconds - lands) / 0.14, 0), 1))
    home = Vector(GUARD["foot_" + side])
    left, forwards, up = home.lerp(Vector(rest_at), moved)
    # The back heel comes up as that knee gives way under him, and drops again when the weight goes past it.
    heel_up = rises * (progress(0.14, 0.34) - progress(0.42, 0.60))
    # The ankle swings round the ball of the foot, which stays where it is on the floor.
    ankle_to_ball = heads[("Left" if sign > 0 else "Right") + "ToeBase"] - heads[("Left" if sign > 0 else "Right") + "Foot"]
    pitched = GUARD["foot_pitch_" + side] + heel_up
    swing = turning(GUARD["foot_turn_" + side]) @ ankle_to_ball - turning(GUARD["foot_turn_" + side], heel_up) @ ankle_to_ball
    # stand_on_floor raises a pitched ankle too.
    swing.z -= 0.12 * (math.sin(math.radians(pitched)) - math.sin(math.radians(GUARD["foot_pitch_" + side])))
    swing *= 1 - moved
    left, forwards, up = left + swing.x, forwards - swing.y, up + swing.z
    pitch_now = pitched * (1 - moved) + pitch * moved
    turn_now = GUARD["foot_turn_" + side] * (1 - rolled) + turn * rolled
    # The knees knock inwards as they buckle, then fall apart.
    pole = Vector(knee_ahead(side)).lerp(Vector(caved), progress(0.08, 0.30))
    pole = pole.lerp(Vector((sign * 0.55, 0.5, 1.0)), progress(0.36, 0.68))
    return {
        "foot_" + side: (left, forwards, up + kick * (lifted + bounced)),
        "foot_pitch_" + side: pitch_now,
        "foot_turn_" + side: turn_now,
        "knee_" + side: tuple(pole.lerp(Vector(knee), rolled)),
    }


# ------------------------------------------------------------------ being sick
# His stomach turns and he claps a hand to his mouth, then loses the fight with it: he doubles over with his
# hands on his knees, head thrust out, and retches three times, each a little weaker than the one before. He
# wipes his mouth and gets his guard back up. The feet never leave their places. The fight gives this two
# and a half seconds.
SICK_BRACED = make(
    RESTING, hips=(0.0, -0.11, 0.80), turn=16.0, lean=32.0, spine=(32.0, 0.0, 0.0), head=(2.0, 36.0, 0.0),
    neck_back=0.0, shrug=12.0, foot_left=GUARD["foot_left"], foot_turn_left=GUARD["foot_turn_left"],
    foot_right=GUARD["foot_right"], foot_turn_right=GUARD["foot_turn_right"], foot_pitch_right=14.0,
    reach_left=6.0, hand_left=("knee_left", (0.04, 0.115, 0.07)), hand_right=("knee_right", (-0.035, 0.11, 0.07)),
)
# The whole back arches as it comes up, and the chin juts down and out.
SICK_HEAVING = shifted(
    SICK_BRACED, hips=(0.0, 0.015, -0.035), lean=6.0, spine=(14.0, 0.0, 0.0), head=(0.0, 20.0, 0.0), shrug=10.0,
)
# Dragging a breath in between heaves, head still hanging.
SICK_DRAWING_BREATH = shifted(
    SICK_BRACED, hips=(0.0, -0.01, 0.035), lean=-7.0, spine=(-12.0, 0.0, 0.0), head=(0.0, -12.0, 0.0), shrug=-8.0,
)
# Half upright, one hand still on the knee while the other drags across the mouth.
SICK_WIPING = make(
    SICK_BRACED, hips=(0.0, -0.07, 0.84), lean=18.0, spine=(22.0, -3.0, 0.0), head=(0.0, 20.0, 0.0), shrug=5.0,
    hand_left=(0.34, 0.30, 0.86), point_left=None, palm_left=(-1.0, -0.2, 0.0), hand_right=("head", (-0.085, 0.175, -0.035)), elbow_right=(0.9, 0.6, -0.8), fist_right=0.15,
    point_right=(1.0, 0.0, 0.25), palm_right=(0.0, -1.0, 0.0),
)
SICK_WIPED = make(SICK_WIPING, hand_right=("head", (0.015, 0.185, -0.03)), point_right=(1.0, 0.1, 0.0))

# Something is coming up: a hand to the mouth, the other on the stomach, the shoulders hunching.
SICK_QUEASY = make(
    hips=(0.0, -0.03, 0.875), turn=22.0, lean=6.0, spine=(14.0, -3.0, 0.0), head=(8.0, 10.0, 0.0), shrug=13.0,
    hand_right=("head", (-0.07, 0.17, -0.035)), elbow_right=(0.8, 0.7, -0.9), fist_right=0.15,
    point_right=(1.0, -0.05, 0.3), palm_right=(0.0, -1.0, 0.1),
    hand_left=(0.11, 0.255, 1.04), elbow_left=(1.0, -0.2, -0.5), fist_left=0.15,
    point_left=(-1.0, 0.1, -0.1), palm_left=(0.0, -1.0, 0.0),
)
# The stomach turns over once, and they hold the mouth tighter.
SICK_GAGGING = shifted(SICK_QUEASY, hips=(0.0, -0.01, -0.012), lean=4.0, spine=(9.0, 0.0, 0.0), head=(0.0, 6.0, 0.0), shrug=7.0)


def feeling_sick():
    return keyframed([
        (0.0, GUARD, "smooth"), (0.22, SICK_QUEASY, "smooth"), (0.34, SICK_QUEASY, "linear"),
        (0.44, SICK_GAGGING, "snap"), (0.6, SICK_QUEASY, "smooth"),
    ])


def being_sick():
    # The hand comes away from the mouth forwards and round, not down through the chest.
    letting_go = make(
        blend(SICK_GAGGING, SICK_BRACED, 0.5), hand_left=(0.27, 0.40, 0.98), hand_right=(-0.29, 0.43, 1.03),
    )
    second = blend(SICK_BRACED, SICK_HEAVING, 0.85)
    third = blend(SICK_BRACED, SICK_HEAVING, 0.55)
    return keyframed([
        (0.0, SICK_QUEASY, "smooth"), (0.18, SICK_GAGGING, "snap"), (0.31, letting_go, "smooth"),
        (0.48, SICK_BRACED, "smooth"),
        (0.6, SICK_HEAVING, "snap"), (0.86, shifted(SICK_HEAVING, head=(0.0, 4.0, 0.0)), "linear"),
        (1.06, SICK_DRAWING_BREATH, "smooth"), (1.18, second, "snap"), (1.4, second, "linear"),
        (1.58, SICK_DRAWING_BREATH, "smooth"), (1.69, third, "snap"), (1.84, SICK_BRACED, "smooth"),
        (2.04, SICK_WIPING, "smooth"), (2.22, SICK_WIPED, "smooth"), (2.5, GUARD, "smooth"),
    ])


# ------------------------------------------------------------------ driven back by a body kick
# Folded over the side that was kicked, they give ground in small quick steps without looking away.
FLINCH_SECONDS = 0.9


def flinching():
    body, seconds = keyframed([
        (0.0, GUARD, "smooth"), (0.09, FLINCH, "snap"), (0.45, shifted(FLINCH, hips=(0, 0, 0.015), head=(-4, -6, 2)), "smooth"),
        (0.66, FLINCH, "smooth"), (FLINCH_SECONDS, GUARD, "smooth"),
    ])

    def at(seconds):
        pose = dict(body(seconds))
        stepping_back = ease("smooth", min(max((seconds - 0.08) / 0.14, 0), 1)) * ease(
            "smooth", min(max((FLINCH_SECONDS - seconds) / 0.2, 0), 1)
        )
        for side, lands in (("right", 0.0), ("left", 0.5)):
            forwards, up = step(((seconds - 0.1) / 0.4 - lands) % 1.0, 0.6, -0.24, 0.05)
            left, ahead, height = GUARD["foot_" + side]
            pose["foot_" + side] = (left, ahead + forwards * stepping_back, height + up * stepping_back)
        return pose

    return at, seconds


# ------------------------------------------------------------------ portrait stance
# The fighter squared up to whoever is looking, as fitted to the artwork the user chose: a turn of each bone
# from its rest, about the fighter's own axes. Right and left stand apart on purpose.
PORTRAIT_TURNS = {
    "Spine2": (-0.035, 0, 0),
    "Neck": (0.035, 0, 0),
    "Head": (0.052, 0, 0),
    "LeftArm": (0.095, 0.443, 0.089),
    "RightArm": (0.173, -0.421, -0.157),
    "LeftForeArm": (-0.13, 0.136, -0.269),
    "RightForeArm": (-0.374, -0.127, 0.408),
    "LeftHand": (0.396, 0.27, -0.022),
    "RightHand": (0.358, -0.319, 0.063),
    "LeftUpLeg": (-0.11, -0.08, 0.298),
    "RightUpLeg": (-0.101, 0.081, -0.272),
    "LeftLeg": (0.15, 0.027, 0.019),
    "RightLeg": (0.139, -0.025, -0.018),
    "LeftFoot": (-0.028, 0.035, 0.063),
    "RightFoot": (-0.026, -0.042, -0.056),
}
# Where the hips move to from rest, so that the knees are soft and the soles stay on the floor.
PORTRAIT_SHIFT = Vector((0.0016, 0.01, -0.013))


def portrait(seconds):
    def at(moment):
        breath = math.sin(math.tau * moment / seconds)
        pose = Skeleton()
        for name in order:
            if "Hand" in name and name[-1].isdigit():
                continue
            turn = Vector(PORTRAIT_TURNS.get(name, (0, 0, 0)))
            if name == "Spine1":
                turn.x -= 0.012 * breath
            matrix = follow(pose, name)
            if turn.length:
                # The turn is given about the rest axes, so it is carried round with the parent.
                carried = Matrix.Identity(3)
                if parents[name]:
                    carried = pose[parents[name]].to_3x3() @ rest[parents[name]].to_3x3().inverted()
                rotation = carried @ Matrix.Rotation(turn.length, 3, turn.normalized()) @ carried.inverted()
                matrix = rotate_about_head(matrix, rotation)
            if name == "Hips":
                matrix.translation += PORTRAIT_SHIFT + Vector((0, 0, 0.004 * breath))
            pose[name] = matrix
        for side in ("Left", "Right"):
            curl_hand(pose, side, 1.0)
        for name in order:
            if name not in pose:
                pose[name] = follow(pose, name)
        return pose

    return at, seconds


# ------------------------------------------------------------------ having won
# A crouch, a leap with a fist to the sky, then everything from CELEBRATION_REPEATS_FROM goes round for as
# long as they are shown: arms thrown wide, a flex, a roar and a pump of each fist. The elbows stay bent or
# the arms well apart, because an arm raised straight overhead pinches the armpit to a thin strip.
CELEBRATING = make(
    STAND, hips=(0.0, 0.0, 0.90), turn=8.0, lean=-3.0, spine=(-8.0, 0.0, 0.0), head=(0.0, -10.0, 0.0), shrug=6.0,
    foot_left=(0.23, 0.08, 0.072), foot_right=(-0.23, -0.08, 0.072), fist_left=1.0, fist_right=1.0,
    palm_left=(-1.0, -0.3, 0.0), palm_right=(-1.0, -0.3, 0.0),
)
GATHERING = make(
    GUARD, hips=(0.0, -0.01, 0.80), lean=14.0, spine=(16.0, 0.0, 0.0), head=(10.0, 4.0, 0.0),
    hand_left=(0.24, 0.24, 1.00), hand_right=(-0.24, 0.20, 0.98), elbow_left=(0.8, -0.6, -0.4),
    elbow_right=(0.8, -0.6, -0.4), point_left=None, point_right=None,
)
THROWN_WIDE = make(
    CELEBRATING, head=(0.0, -16.0, 0.0), shrug=8.0, hand_left=(0.56, 0.14, 1.86), elbow_left=(0.7, 0.1, -1.0),
    hand_right=(-0.56, 0.14, 1.86), elbow_right=(0.7, 0.1, -1.0),
)
BELLOWING = make(
    CELEBRATING, hips=(0.0, 0.02, 0.84), lean=6.0, spine=(-10.0, 0.0, 0.0), head=(0.0, -20.0, 0.0), shrug=14.0,
    hand_left=(0.50, 0.24, 1.05), elbow_left=(1.0, -0.6, 0.2), hand_right=(-0.50, 0.24, 1.05),
    elbow_right=(1.0, -0.6, 0.2), palm_left=(-0.3, 1.0, 0.0), palm_right=(-0.3, 1.0, 0.0),
)
FLEXING = make(
    CELEBRATING, shrug=4.0, hand_left=(0.38, 0.10, 1.70), elbow_left=(1.0, 0.0, -0.5),
    hand_right=(-0.38, 0.10, 1.70), elbow_right=(1.0, 0.0, -0.5),
)
PUMPING_RIGHT = make(
    CELEBRATING, turn=20.0, shrug=10.0, hand_right=(-0.33, 0.24, 1.91), elbow_right=(1.0, 0.3, -0.4),
    hand_left=(0.30, 0.20, 1.14), elbow_left=(1.0, -0.45, -0.5),
)
PUMPING_LEFT = make(
    CELEBRATING, turn=-6.0, shrug=10.0, hand_left=(0.33, 0.24, 1.91), elbow_left=(1.0, 0.3, -0.4),
    hand_right=(-0.30, 0.20, 1.14), elbow_right=(1.0, -0.45, -0.5),
)
CELEBRATION_REPEATS_FROM = 1.4


def celebrating():
    leaping = shifted(PUMPING_RIGHT, hips=(0.0, 0.0, 0.08), foot_left=(0.0, 0.0, 0.14), foot_right=(0.0, 0.0, 0.18))
    landing = shifted(PUMPING_RIGHT, hips=(0.0, 0.0, -0.09), lean=8.0, hand_right=(0.0, 0.0, -0.32))

    def dipped(pose, depth):
        return shifted(pose, hips=(0.0, 0.0, -depth), shrug=-6.0)

    return keyframed([
        (0.0, GUARD, "smooth"), (0.28, GATHERING, "smooth"), (0.55, leaping, "snap"), (0.8, landing, "drive"),
        (1.15, THROWN_WIDE, "snap"), (CELEBRATION_REPEATS_FROM, THROWN_WIDE, "linear"),
        (1.62, dipped(FLEXING, 0.07), "smooth"), (1.85, BELLOWING, "snap"),
        (2.05, shifted(BELLOWING, head=(5.0, 0.0, 4.0)), "smooth"),
        (2.25, shifted(BELLOWING, head=(-5.0, 0.0, -4.0)), "smooth"),
        (2.55, FLEXING, "snap"), (2.72, dipped(FLEXING, 0.045), "smooth"), (2.9, FLEXING, "smooth"),
        (3.15, PUMPING_RIGHT, "snap"), (3.35, dipped(FLEXING, 0.06), "smooth"), (3.55, PUMPING_LEFT, "snap"),
        (3.8, dipped(FLEXING, 0.07), "smooth"), (4.1, THROWN_WIDE, "snap"), (4.2, THROWN_WIDE, "linear"),
    ])


# name: (motion, loops, moment of contact in seconds or None)
ANIMATIONS = {
    "guard": (guard_loop, True, None),
    "stand": (portrait(2.4), True, None),
    "walk": (advancing(), True, None),
    "run": (running(), True, None),
    "back-away": (backing_away(0.8), True, None),
    "punch": (jabbing(), False, 0.28),
    "kick": (kicking(), False, 0.62),
    "cover-up": (shelling_up(), False, None),
    "block": (keyframed([
        (0.0, GUARD, "smooth"), (0.05, BLOCK, "snap"), (0.11, BLOCK_JOLT, "snap"), (0.34, BLOCK, "smooth"),
        (0.72, BLOCK, "linear"), (1.0, GUARD, "smooth"),
    ]), False, None),
    "dodge": (keyframed([
        (0.0, GUARD, "smooth"), (0.12, DODGE, "snap"), (0.55, shifted(DODGE, hips=(0.01, 0, 0.012)), "linear"),
        (1.0, GUARD, "smooth"),
    ]), False, None),
    "take-hit": (taking_hit(), False, None),
    "knocked-out": (being_knocked_out(), False, None),
    "victory": (celebrating(), False, None),
    "rest": (catching_breath(), True, None),
    "exhausted": (breathing(EXHAUSTED, 0.020, 2.6, breaths=2, sway=0.035), True, None),
    "hurt": (breathing(HURT, 0.013, 2.2, breaths=2, sway=0.012), True, None),
    "hurt-walk": (limping(), True, None),
    "feel-sick": (feeling_sick(), False, None),
    "be-sick": (being_sick(), False, None),
    "hallucinate": (breathing(HOLDING_HEAD, 0.014, 2.4, breaths=2, sway=0.075), True, None),
    "rampage-roar": (keyframed([
        (0.0, GUARD, "smooth"), (0.14, ROAR, "snap"), (0.30, shifted(ROAR, head=(-4, 0, 3), hips=(0, 0, -0.015)), "linear"),
        (0.4, ROAR, "smooth"),
    ]), False, None),
    "flinch": (flinching(), False, None),
}


def apply(pose_matrices, previous):
    for name in order:
        matrix = pose_matrices[name]
        parent = parents[name]
        if parent is None:
            basis = rest[name].inverted() @ matrix
        else:
            basis = (rest[parent].inverted() @ rest[name]).inverted() @ pose_matrices[parent].inverted() @ matrix
        location, rotation, _ = basis.decompose()
        if name in previous:
            rotation.make_compatible(previous[name])
        previous[name] = rotation
        bone = rig.pose.bones["mixamorig:" + name]
        bone.rotation_mode = "QUATERNION"
        bone.rotation_quaternion = rotation
        bone.location = location if parent is None else (0, 0, 0)
        bone.scale = (1, 1, 1)


def make_action(name, at, seconds):
    old = bpy.data.actions.get(name)
    if old:
        bpy.data.actions.remove(old)
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    data = rig.animation_data or rig.animation_data_create()
    data.action = action
    previous = {}
    for frame in range(round(seconds * FRAMES_PER_SECOND) + 1):
        posed = at(frame / FRAMES_PER_SECOND)
        # Most poses say where the limbs should be; one that already has a matrix for each bone is used as it is.
        apply(posed if isinstance(posed, Skeleton) else solve(posed), previous)
        for bone in rig.pose.bones:
            bone.keyframe_insert("rotation_quaternion", frame=frame)
            if bone.parent is None:
                bone.keyframe_insert("location", frame=frame)
    return action


def animate(names=None):
    for name in names or ANIMATIONS:
        (at, seconds), _, _ = ANIMATIONS[name]
        make_action("fighter." + name, at, seconds)
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    return list(ANIMATIONS)

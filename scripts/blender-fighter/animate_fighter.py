# Every fight animation of the game fighter, posed by where hands, feet, hips and head should be, so
# that planted feet stay planted and blows arrive where they are meant to. All in place: the game moves
# the fighter. Run after build_game_fighter.py.
#
# Directions in a pose are (left, forwards, up) in metres from the floor between the feet. The fighter
# faces forwards. "turn" is degrees of turning to their own right, which brings the left side forward.
import math

import bpy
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
    if name == "chest":
        chest = pose["Spine2"]
        turn = chest.to_3x3() @ rest["Spine2"].to_3x3().inverted()
        return chest.translation + turn @ offset
    raise KeyError(name)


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
    place("Head", pose, turning(*p["head"]))

    for side_name, sign, key in (("Left", 1, "left"), ("Right", -1, "right")):
        foot_target = stand_on_floor(resolve(pose, p["foot_" + key]), p["foot_pitch_" + key])
        knee_pole = turning(p["foot_turn_" + key]) @ point(sign * 0.12, 1, 0)
        knee_pole = p.get("knee_" + key) and point(*p["knee_" + key]) or knee_pole
        solve_limb(pose, side_name + "UpLeg", side_name + "Leg", side_name + "Foot", foot_target, knee_pole, LEG_NORMALS)
        place(side_name + "Foot", pose, turning(p["foot_turn_" + key], p["foot_pitch_" + key]))
        place_descendants(pose, [side_name + "ToeBase"])

    for side_name, sign, key in (("Left", 1, "left"), ("Right", -1, "right")):
        shoulder = follow(pose, side_name + "Shoulder")
        chest = pose["Spine2"].to_3x3() @ rest["Spine2"].to_3x3().inverted()
        shrug = Matrix.Rotation(math.radians(-sign * p["shrug"]), 3, chest @ Vector((0, 1, 0)))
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
        palm = p["palm_" + key]
        palm = point(sign * palm[0], palm[1], palm[2])
        rotation = frame_of(along, palm) @ frame_of(along_rest, PALMS[side_name]).inverted()
        matrix = (rotation @ rest[side_name + "Hand"].to_3x3()).to_4x4()
        matrix.translation = current.translation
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
    "spine": (10.0, -5.0, 0.0), "head": (6.0, 3.0, 0.0), "neck_back": 11.0, "shrug": 2.0,
    "foot_left": (0.162, 0.24, 0.075), "foot_turn_left": 4.0, "foot_pitch_left": 0.0,
    "foot_right": (-0.183, -0.24, 0.085), "foot_turn_right": 45.0, "foot_pitch_right": 4.0,
    "hand_left": (0.19, 0.38, 1.32), "elbow_left": (0.85, 0.0, -1.0), "fist_left": 1.0,
    "hand_right": (-0.20, 0.27, 1.31), "elbow_right": (0.85, -0.05, -1.0), "fist_right": 1.0,
    "palm_left": (-1.0, -0.2, 0.0), "palm_right": (-1.0, 0.0, 0.0),
    "point_left": (-0.14, 0.44, 1.0), "point_right": (0.05, 0.42, 1.0),
    "reach_left": 6.0, "reach_right": 0.0,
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

# The rear hand drawn back beside the chin, weight loaded on the back leg.
PUNCH_WIND_UP = make(
    hips=(-0.02, -0.06, 0.855), turn=46.0, spine=(9.0, 8.0, 0.0), head=(7.0, 6.0, 0.0),
    hand_right=(-0.21, 0.02, 1.38), elbow_right=(0.9, -0.5, -0.5), hand_left=(0.07, 0.42, 1.40),
)
# The rear straight: hips and shoulders drive through, the fist arrives at jaw height.
PUNCH_CONTACT = make(
    hips=(0.0, 0.02, 0.85), turn=-34.0, lean=12.0, spine=(11.0, -20.0, 4.0), head=(10.0, -4.0, 0.0),
    hand_right=(-0.01, 0.71, 1.47), elbow_right=(1.0, 0.0, -0.3), point_right=(0.02, 1.0, 0.25),
    palm_right=(0.0, 0.0, -1.0), reach_right=24.0, shrug=14.0,
    hand_left=(0.10, 0.27, 1.40), elbow_left=(0.1, 0.5, -1.0), foot_turn_right=8.0, foot_pitch_right=28.0,
    foot_right=(-0.16, -0.19, 0.125), foot_left=(0.14, 0.30, 0.075),
)

UPPERCUT_WIND_UP = make(
    hips=(-0.03, 0.02, 0.775), turn=40.0, lean=18.0, spine=(20.0, 6.0, -10.0), head=(8.0, 6.0, 0.0),
    hand_right=(-0.23, 0.16, 1.00), elbow_right=(0.6, -1.0, -0.3), point_right=(0.0, 1.0, 0.1),
    palm_right=(0.0, 0.0, 1.0), hand_left=(0.09, 0.34, 1.30),
)
UPPERCUT_CONTACT = make(
    hips=(0.0, 0.18, 0.905), turn=-22.0, lean=2.0, spine=(-2.0, -18.0, 6.0), head=(2.0, 0.0, 0.0),
    hand_right=(-0.02, 0.57, 1.47), elbow_right=(0.25, 0.1, -1.0), point_right=(0.05, 0.15, 1.0),
    palm_right=(0.0, -1.0, 0.0), reach_right=20.0, shrug=16.0,
    hand_left=(0.10, 0.28, 1.41), elbow_left=(0.1, 0.5, -1.0), foot_turn_right=10.0, foot_pitch_right=30.0, foot_right=(-0.16, -0.17, 0.13),
    foot_left=(0.14, 0.28, 0.075),
)

# The rear knee chambers, then the hip turns over and the shin comes round to jaw height.
KICK_WIND_UP = make(
    hips=(0.04, 0.03, 0.89), turn=10.0, lean=-4.0, spine=(4.0, -6.0, 0.0), head=(8.0, 4.0, 0.0),
    foot_left=(0.11, 0.14, 0.075), foot_turn_left=-20.0,
    foot_right=(-0.27, -0.08, 0.48), foot_turn_right=30.0, foot_pitch_right=50.0, knee_right=(-0.5, 0.8, -0.2),
    hand_left=(0.11, 0.33, 1.42), hand_right=(-0.24, 0.20, 1.30),
)
KICK_CONTACT = make(
    hips=(0.04, 0.10, 0.93), turn=-62.0, lean=-6.0, tilt=38.0, spine=(2.0, 18.0, 10.0), head=(8.0, -6.0, 8.0),
    foot_left=(0.07, 0.10, 0.11), foot_turn_left=-100.0, foot_pitch_left=12.0,
    foot_right=(-0.02, 0.76, 1.43), foot_turn_right=-55.0, foot_pitch_right=62.0, knee_right=(0.6, 0.1, 1.0),
    hand_left=(0.19, 0.20, 1.42), elbow_left=(0.6, -0.2, -0.8),
    hand_right=(-0.48, -0.16, 1.03), elbow_right=(0.5, -1.0, 0.0), point_right=None,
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
    hand_right=("head", (-0.09, 0.19, 0.04)), elbow_right=(0.15, 0.3, -1.0),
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

HIT_SNAP = make(
    hips=(-0.02, -0.11, 0.865), turn=40.0, lean=-9.0, spine=(-20.0, 16.0, -8.0), head=(-34.0, 38.0, -14.0), shrug=4.0,
    hand_left=(0.33, 0.22, 1.20), elbow_left=(1.0, -0.3, -0.5), fist_left=0.5,
    hand_right=(-0.40, -0.10, 1.12), elbow_right=(1.0, -0.6, -0.2), fist_right=0.5, point_left=None, point_right=None,
)
HIT_STAGGER = make(
    HIT_SNAP, hips=(-0.03, -0.14, 0.82), lean=2.0, spine=(14.0, 8.0, -4.0), head=(14.0, 20.0, -6.0),
    foot_right=(-0.21, -0.38, 0.085), hand_left=(0.21, 0.24, 1.08), hand_right=(-0.27, 0.05, 1.02),
)

KNEELING = make(
    hips=(0.0, -0.02, 0.50), turn=14.0, lean=4.0, spine=(14.0, 0.0, 6.0), head=(30.0, 14.0, 14.0), shrug=0.0,
    foot_left=(0.17, -0.40, 0.10), foot_pitch_left=145.0, knee_left=(0.15, 1.0, -0.4),
    foot_right=(-0.19, -0.42, 0.10), foot_pitch_right=145.0, knee_right=(-0.15, 1.0, -0.4),
    hand_left=(0.27, 0.10, 0.50), elbow_left=(1.0, -0.5, 0.0), fist_left=0.3, point_left=None,
    hand_right=(-0.29, 0.06, 0.48), elbow_right=(1.0, -0.5, 0.0), fist_right=0.3, point_right=None,
)
FALLING = make(
    KNEELING, hips=(0.0, -0.22, 0.36), lean=-48.0, spine=(-12.0, 6.0, 0.0), head=(-52.0, 14.0, 6.0),
    foot_left=(0.19, 0.02, 0.08), foot_pitch_left=10.0, knee_left=(0.15, 0.6, 1.0),
    foot_right=(-0.22, -0.20, 0.085), foot_pitch_right=40.0, knee_right=(-0.3, 1.0, 0.4),
    hand_left=(0.50, -0.30, 0.55), hand_right=(-0.52, -0.34, 0.50),
)
LYING = make(
    FALLING, hips=(0.0, -0.22, 0.11), turn=6.0, lean=-88.0, spine=(-2.0, 4.0, 3.0), head=(-84.0, 24.0, 8.0),
    foot_left=(0.22, 0.52, 0.085), foot_turn_left=-25.0, foot_pitch_left=-30.0, knee_left=(0.2, 0.2, 1.0),
    foot_right=(-0.28, 0.30, 0.085), foot_turn_right=45.0, foot_pitch_right=-12.0, knee_right=(-0.6, 0.3, 1.0),
    hand_left=(0.62, -0.62, 0.065), elbow_left=(0.6, -0.3, -1.0), palm_left=(0.0, 0.0, 1.0),
    hand_right=(-0.50, -0.38, 0.065), elbow_right=(0.8, 0.2, -1.0), palm_right=(0.0, 0.0, 1.0),
)

VICTORY_CROUCH = make(
    STAND, hips=(0.0, -0.01, 0.83), lean=10.0, spine=(12.0, 0.0, 0.0), head=(6.0, 0.0, 0.0),
    hand_left=(0.25, 0.25, 1.02), hand_right=(-0.25, 0.25, 1.02), fist_left=1.0, fist_right=1.0,
    elbow_left=(0.8, -0.6, -0.4), elbow_right=(0.8, -0.6, -0.4),
)
VICTORY = make(
    STAND, hips=(0.0, 0.0, 0.925), turn=18.0, lean=-4.0, spine=(-10.0, 0.0, 0.0), head=(-16.0, 14.0, 0.0), shrug=34.0,
    hand_left=(0.34, 0.06, 1.99), elbow_left=(1.0, 0.1, -0.2), fist_left=1.0, palm_left=(-0.3, 1.0, 0.0),
    hand_right=(-0.34, 0.02, 1.99), elbow_right=(1.0, 0.1, -0.2), fist_right=1.0, palm_right=(-0.3, 1.0, 0.0),
)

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
HURT = make(
    hips=(0.02, -0.04, 0.845), turn=24.0, lean=10.0, tilt=5.0, spine=(22.0, 0.0, 15.0), head=(14.0, 8.0, -6.0),
    shrug=2.0,
    hand_right=("chest", (0.10, 0.20, -0.17)), elbow_right=(0.6, -0.2, -0.5), fist_right=0.2,
    point_right=(1.0, 0.0, -0.2), palm_right=(0.0, -1.0, 0.0),
    hand_left=("chest", (0.19, 0.13, -0.11)), elbow_left=(0.9, -0.4, -0.3), fist_left=0.2,
    point_left=(-0.4, 0.6, -0.6), palm_left=(-1.0, -0.3, 0.0),
)
SICK = make(
    RESTING, hips=(0.0, -0.20, 0.76), lean=36.0, spine=(30.0, 0.0, 4.0), head=(26.0, 6.0, 0.0),
    hand_right=("head", (-0.01, 0.15, -0.035)), elbow_right=(0.5, 0.2, -1.0), point_right=(0.9, 0.0, 0.45),
    palm_right=(0.0, -1.0, 0.0),
    hand_left=("chest", (0.07, 0.20, -0.30)), point_left=(-1.0, 0.0, 0.0), palm_left=(0.0, -1.0, 0.0),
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
    hand_left=("chest", (-0.02, 0.23, -0.12)), point_left=(-1.0, 0.2, 0.0),
    hand_right=("chest", (-0.17, 0.11, -0.14)), elbow_right=(0.6, -0.4, -0.8), point_right=(0.3, 0.6, 0.4),
)


# ------------------------------------------------------------------ movement between poses
def ease(kind, t):
    if kind == "snap":  # leaves fast, arrives gently
        return 1 - (1 - t) ** 3
    if kind == "drive":  # gathers speed all the way into the blow
        return t ** 2.2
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


# A foot in a walk: planted and sliding back under the body, then lifted and swung forward.
def step(phase, stance, travel, lift):
    if phase < stance:
        share = phase / stance
        return travel * (0.5 - share), 0.0, 0.0
    share = (phase - stance) / (1 - stance)
    eased = share * share * (3 - 2 * share)
    return travel * (eased - 0.5), lift * math.sin(math.pi * share), math.sin(2 * math.pi * share)


def walking(seconds, stance, travel, lift, pose, bounce, arm_swing):
    def shape(phase):
        changed = dict(pose)
        for side, sign, at in (("left", 1, phase), ("right", -1, (phase + 0.5) % 1)):
            forwards, up, roll = step(at, stance, travel, lift)
            changed["foot_" + side] = (sign * 0.11, forwards, 0.072 + up)
            changed["foot_turn_" + side] = -sign * 4.0
            changed["foot_pitch_" + side] = 32 * roll if at >= stance else 0.0
            swing = -sign * math.cos(2 * math.pi * phase) * arm_swing
            hand = pose["hand_" + side]
            changed["hand_" + side] = (hand[0], hand[1] + swing, hand[2] + abs(swing) * 0.25)
        twist = math.cos(2 * math.pi * phase)
        hips = pose["hips"]
        changed["hips"] = (hips[0] + 0.02 * math.sin(2 * math.pi * phase), hips[1],
                           hips[2] + bounce * -math.cos(4 * math.pi * phase))
        changed["turn"] = pose["turn"] + 7 * twist
        changed["spine"] = (pose["spine"][0], -9 * twist, 0.0)
        return changed

    return loop(seconds, shape)


def backing_away(seconds):
    def shape(phase):
        changed = dict(GUARD)
        for side, at in (("right", phase), ("left", (phase + 0.5) % 1)):
            # Going backwards, so a planted foot slides forwards under the body.
            forwards, up, _ = step(at, 0.6, -0.26, 0.05)
            home = GUARD["foot_" + side]
            changed["foot_" + side] = (home[0], home[1] + forwards, home[2] + up)
        changed["hips"] = (0.0, -0.03, 0.865 + 0.012 * math.cos(4 * math.pi * phase))
        changed["lean"] = 1.0
        changed["head"] = (10.0, 8.0, 0.0)
        return changed

    return loop(seconds, shape)


# An ordinary walk: upright, with the arms hanging loose and swinging.
WALK_POSE = make(
    STAND, hips=(0.0, 0.0, 0.932), turn=4.0, lean=1.0, spine=(2.0, 0.0, 0.0), head=(2.0, 2.0, 0.0), neck_back=9.0,
    hand_left=(0.25, 0.04, 0.855), hand_right=(-0.25, 0.04, 0.855), fist_left=0.4, fist_right=0.4,
    elbow_left=(0.35, -1.0, 0.0), elbow_right=(0.35, -1.0, 0.0),
)
RUN_POSE = make(
    WALK_POSE, hips=(0.0, 0.03, 0.87), lean=14.0, spine=(14.0, 0.0, 0.0), head=(4.0, 3.0, 0.0),
    hand_left=(0.21, 0.19, 1.13), hand_right=(-0.21, 0.19, 1.13), fist_left=1.0, fist_right=1.0,
    elbow_left=(0.5, -1.0, 0.0), elbow_right=(0.5, -1.0, 0.0),
)

guard_loop = breathing(GUARD, 0.011, 1.4)


def strike(wind_up, contact, wind_up_at, contact_at, hold_until, ends_at):
    before = blend(GUARD, wind_up, 1.0)
    return keyframed([
        (0.0, before if False else GUARD, "smooth"),
        (wind_up_at, wind_up, "smooth"),
        (contact_at, contact, "drive"),
        (hold_until, shifted(contact, hips=(0, 0.008, 0)), "linear"),
        (ends_at, GUARD, "smooth"),
    ])


knock_out = keyframed([
    (0.0, GUARD, "smooth"), (0.08, HIT_SNAP, "snap"), (0.24, KNEELING, "drive"), (0.40, FALLING, "linear"),
    (0.62, LYING, "drive"), (0.72, shifted(LYING, hips=(0, 0, 0.035)), "snap"), (0.86, LYING, "smooth"),
    (1.4, LYING, "linear"),
])

# name: (motion, loops, moment of contact in seconds or None)
ANIMATIONS = {
    "guard": (guard_loop, True, None),
    "stand": (breathing(STAND, 0.008, 2.4), True, None),
    "walk": (walking(1.1, 0.6, 0.56, 0.07, WALK_POSE, 0.014, 0.22), True, None),
    "run": (walking(0.68, 0.36, 0.72, 0.24, RUN_POSE, 0.035, 0.24), True, None),
    "back-away": (backing_away(0.8), True, None),
    "punch": (strike(PUNCH_WIND_UP, PUNCH_CONTACT, 0.14, 0.28, 0.38, 0.6), False, 0.28),
    "uppercut": (strike(UPPERCUT_WIND_UP, UPPERCUT_CONTACT, 0.14, 0.28, 0.38, 0.6), False, 0.28),
    "kick": (keyframed([
        (0.0, GUARD, "smooth"), (0.28, KICK_WIND_UP, "smooth"), (0.62, KICK_CONTACT, "drive"),
        (0.70, KICK_CONTACT, "linear"), (0.80, KICK_WIND_UP, "smooth"), (0.90, GUARD, "smooth"),
    ]), False, 0.62),
    "cover-up": (keyframed([(0.0, GUARD, "smooth"), (0.22, COVER, "snap"), (0.6, COVER, "linear")]), False, None),
    "block": (keyframed([
        (0.0, GUARD, "smooth"), (0.05, BLOCK, "snap"), (0.11, BLOCK_JOLT, "snap"), (0.34, BLOCK, "smooth"),
        (0.72, BLOCK, "linear"), (1.0, GUARD, "smooth"),
    ]), False, None),
    "dodge": (keyframed([
        (0.0, GUARD, "smooth"), (0.12, DODGE, "snap"), (0.55, shifted(DODGE, hips=(0.01, 0, 0.012)), "linear"),
        (1.0, GUARD, "smooth"),
    ]), False, None),
    "take-hit": (keyframed([
        (0.0, GUARD, "smooth"), (0.07, HIT_SNAP, "snap"), (0.42, HIT_STAGGER, "smooth"),
        (0.75, shifted(HIT_STAGGER, hips=(0.03, 0.02, 0.01)), "smooth"), (1.3, GUARD, "smooth"),
    ]), False, None),
    "knocked-out": (knock_out, False, None),
    "victory": (keyframed([
        (0.0, GUARD, "smooth"), (0.3, STAND, "smooth"), (0.55, VICTORY_CROUCH, "smooth"), (0.9, VICTORY, "snap"),
        (1.05, shifted(VICTORY, shrug=-10, hips=(0, 0, -0.012)), "smooth"), (1.2, VICTORY, "smooth"),
    ]), False, None),
    "rest": (breathing(RESTING, 0.022, 2.0), True, None),
    "exhausted": (breathing(EXHAUSTED, 0.020, 2.6, breaths=2, sway=0.035), True, None),
    "hurt": (breathing(HURT, 0.013, 2.2, breaths=2, sway=0.012), True, None),
    "be-sick": (keyframed([
        (0.0, SICK, "smooth"),
        (0.45, shifted(SICK, spine=(12, 0, 0), head=(10, 0, 0), hips=(0, 0, -0.035)), "snap"),
        (0.8, SICK, "smooth"),
        (1.15, shifted(SICK, spine=(9, 0, 0), head=(8, 0, 0), hips=(0, 0, -0.025)), "snap"),
        (2.0, SICK, "smooth"),
    ]), True, None),
    "hallucinate": (breathing(HOLDING_HEAD, 0.014, 2.4, breaths=2, sway=0.075), True, None),
    "rampage-roar": (keyframed([
        (0.0, GUARD, "smooth"), (0.14, ROAR, "snap"), (0.30, shifted(ROAR, head=(-4, 0, 3), hips=(0, 0, -0.015)), "linear"),
        (0.4, ROAR, "smooth"),
    ]), False, None),
    "flinch": (keyframed([
        (0.0, GUARD, "smooth"), (0.09, FLINCH, "snap"), (0.42, shifted(FLINCH, hips=(0, 0, 0.015)), "smooth"),
        (0.7, GUARD, "smooth"),
    ]), False, None),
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
        apply(solve(at(frame / FRAMES_PER_SECOND)), previous)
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

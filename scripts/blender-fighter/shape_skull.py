# The form of every fighter's head, fitted to the front picture reference/hyena/head-front.png in the art
# repository: a longer lower face, ears lower and closer, rounder eyes, a straighter nose and a fuller upper
# lip over a thinner lower one. It adds a "Skull shape" key to the body and to whatever is worn on the head.
# Run inside Blender with the art file open, then run shape_faces.py, which measures the faces from this
# head. Running it again replaces the key.
import bpy
import numpy as np

KEY = "Skull shape"
# Where a point of the face is now, seen from the front (x from the middle, height), and how far it goes
# (outward, up, back). All in millimetres. A point off the middle stands for both sides.
MOVES = {
    "chin": ((0, 1537), (0, -9.0, 0)),
    "chin side": ((18, 1539), (0, -8.0, 0)),
    "jaw": ((41, 1544), (0, -5.0, 0)),
    "jaw angle": ((54, 1549), (0, -1.6, 0)),
    "chin crease": ((0, 1556), (0, -3.2, 0)),
    "lower lip bottom": ((0, 1563), (0, -3.0, 0.8)),
    "lower lip": ((0, 1570), (0, -5.0, 0.8)),
    "lip line": ((0, 1576), (0, -6.3, 0)),
    "upper lip top": ((0, 1581), (0, -4.2, -0.6)),
    "mouth corner": ((25, 1574), (0, -5.4, 0)),
    "under nose": ((0, 1592), (0, -2.0, 0)),
    "nostril": ((10, 1595), (0.4, -2.8, 0)),
    "nose wing": ((17, 1599), (1.6, -0.6, 0)),
    "nose tip": ((0, 1602), (0, -1.6, 0)),
    "nose hump": ((0, 1622), (0, 0, 1.4)),
    "inner eye corner": ((17, 1634), (0, -0.3, 0)),
    "upper lid": ((32, 1638), (-0.8, 2.6, 0)),
    "lower lid": ((32, 1633), (-0.3, -2.2, 0)),
    "outer eye corner": ((45, 1637), (2.0, -2.8, 0)),
    "brow": ((43, 1656), (0, 0, 0)),
}
# points that stay: the outline of the face and skull from the front, which already matched
STAYS = [(72, 1666), (68, 1690), (50, 1710), (0, 1722), (67, 1626), (64, 1600), (0, 1690), (0, 1663), (28, 1680)]
EAR_DROP, EAR_IN = 0.0068, 0.0028
EYE_REACH = 0.022
# the teeth and tongue go down with the lips, all of a piece
MOUTH_DROP = 0.0058


def coordinates(key):
    values = np.empty(len(key.data) * 3, np.float32)
    key.data.foreach_get("co", values)
    return values.reshape(-1, 3).astype(float)


def worn_shape(obj):
    """The object as it stands, without this key, a face, another head or another body."""
    if not obj.data.shape_keys:
        values = np.empty(len(obj.data.vertices) * 3, np.float32)
        obj.data.vertices.foreach_get("co", values)
        return values.reshape(-1, 3).astype(float)
    keys = obj.data.shape_keys.key_blocks
    shape = coordinates(keys[0])
    for key in keys[1:]:
        if key.name != KEY and key.value and not key.name.startswith(("face_", "head_", "physique_")):
            shape += key.value * (coordinates(key) - coordinates(key.relative_key))
    return shape


def smooth_step(values):
    values = np.clip(values, 0, 1)
    return values * values * (3 - 2 * values)


def fit_field(head):
    """A smooth displacement of space that takes each point of MOVES where it goes."""
    anchors, moves = [], []

    def add(x, height, move):
        near = np.hypot(head[:, 0] - x, head[:, 2] - height)
        found = np.where(near < 0.004)[0]
        index = found[np.argmin(head[found, 1])] if len(found) else np.argmin(near)
        anchors.append(head[index])
        moves.append(move)

    for (x, height), (outward, up, back) in MOVES.values():
        for side in (1, -1) if x else (1,):
            add(side * x / 1000, height / 1000, np.array((side * outward, back, up)) / 1000)
    for x, height in STAYS:
        for side in (1, -1) if x else (1,):
            add(side * x / 1000, height / 1000, np.zeros(3))
    # the back of the head, the neck and everything under it stay
    behind = head[((head[:, 1] > -0.045) & (np.abs(head[:, 0]) < 0.06)) | ((head[:, 2] < 1.50) & (head[:, 2] > 1.40))]
    for point in behind[:: max(1, len(behind) // 220)]:
        anchors.append(point)
        moves.append(np.zeros(3))
    anchors, moves = np.array(anchors), np.array(moves)

    def kernel(points):
        return np.linalg.norm(points[:, None] - anchors[None], axis=2)

    count = len(anchors)
    linear = np.c_[np.ones(count), anchors]
    system = np.zeros((count + 4, count + 4))
    system[:count, :count] = kernel(anchors) - 0.0006 * np.eye(count)
    system[:count, count:] = linear
    system[count:, :count] = linear.T
    solved = np.linalg.solve(system, np.r_[moves, np.zeros((4, 3))])

    def field(points):
        out = np.concatenate([kernel(part) @ solved[:count] + np.c_[np.ones(len(part)), part] @ solved[count:]
                              for part in np.array_split(points, len(points) // 4000 + 1)])
        # nothing below the neck moves
        return out * smooth_step((points[:, 2] - 1.49) / 0.035)[:, None]

    return field


def ears(points):
    """Lowers the ears and lays them closer to the head."""
    sticking_out = smooth_step((np.abs(points[:, 0]) - 0.064) / 0.012)
    level = smooth_step((points[:, 2] - 1.575) / 0.02) * smooth_step((1.685 - points[:, 2]) / 0.02)
    weight = sticking_out * level * ((points[:, 1] > -0.085) & (points[:, 1] < 0.01))
    move = np.zeros_like(points)
    move[:, 0] = -np.sign(points[:, 0]) * EAR_IN * weight
    move[:, 2] = -EAR_DROP * weight
    return move


def round_ear_tops(obj, shape, moved):
    """Takes the point off the top of each ear."""
    top = (np.abs(shape[:, 0]) > 0.070) & (shape[:, 2] > 1.647) & (shape[:, 2] < 1.685) & (shape[:, 1] > -0.085) \
        & (shape[:, 1] < 0.01)
    edges = np.array([edge.vertices for edge in obj.data.edges])
    points = shape + moved
    for _ in range(5):
        total, count = np.zeros_like(points), np.zeros(len(points))
        for a, b in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, a], points[edges[:, b]])
            np.add.at(count, edges[:, a], 1)
        points[top] += 0.5 * (total[top] / count[top, None] - points[top])
    moved[:] = points - shape


def round_eyeballs(shape, moved):
    """Keeps each lid lying on its eyeball as the eye opening changes."""
    eyes = worn_shape(bpy.data.objects["Eyes"])
    for side in (1, -1):
        ball = eyes[eyes[:, 0] * side > 0]
        centre = (ball.max(0) + ball.min(0)) / 2
        was = np.linalg.norm(shape - centre, axis=1)
        lid = np.where((was < EYE_REACH) & (shape[:, 1] < centre[1]))[0]
        away = shape[lid] + moved[lid] - centre
        now = np.linalg.norm(away, axis=1)
        fade = smooth_step((EYE_REACH - was[lid]) / 0.009)
        moved[lid] += away * (((was[lid] - now) / now) * fade)[:, None]


def give_key(obj, move):
    if not obj.data.shape_keys:
        obj.shape_key_add(name="Basis", from_mix=False)
    keys = obj.data.shape_keys.key_blocks
    key = keys.get(KEY) or obj.shape_key_add(name=KEY, from_mix=False)
    key.relative_key = keys[0]
    key.data.foreach_set("co", (coordinates(keys[0]) + move).astype(np.float32).ravel())
    key.value = 1
    obj.data.update()


def shape_skull():
    body = bpy.data.objects["Body"]
    head = worn_shape(body)
    field = fit_field(head)
    worn = {o for name in ("Fighter looks", "Fighter") if (c := bpy.data.collections.get(name)) for o in c.all_objects}
    worn |= {o for o in bpy.data.objects if o.name == "Mouth" or o.name.split(".")[0] in ("Fighter", "Hair", "FacialHair")}
    for obj in [body] + sorted((o for o in worn if o.type == "MESH" and o != body), key=lambda o: o.name):
        if obj.name.startswith("Eyes"):
            continue
        shape = worn_shape(obj)
        move = field(shape) + ears(shape)
        if obj.name == "Mouth":
            move = np.zeros_like(shape) + (0, 0, -MOUTH_DROP)
        if obj == body:
            round_ear_tops(obj, shape, move)
            round_eyeballs(shape, move)
        if np.abs(move).max() > 0.0003:
            give_key(obj, move)


shape_skull()

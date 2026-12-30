# Shapes every facial expression: the face_* shapes of the body, the teeth and the beards, and the resting
# face under them all. Run inside Blender with the art file open, after build_mouth.py; running it again
# remakes them. Lids and the split between the lips come from MakeHuman's expression targets. Everything else
# is moved here, measured in millimetres on this head, because those targets no longer fit it.
import math
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

from bl_ext.blender_org.mpfb.services.targetservice import TargetService

TARGETS = os.path.join(bpy.utils.user_resource("EXTENSIONS"), "blender_org", "mpfb", "data", "targets",
                       "expression", "units", "caucasian")
LID_UNITS = tuple(f"eye-{side}-{move}" for side in ("left", "right") for move in ("closure", "opened-up", "slit"))

# Landmarks on the head, in metres. The fighter faces -Y and their left is +X.
BROWS = {"inner": (0.012, 1.656), "middle": (0.030, 1.662), "outer": (0.048, 1.657)}
MOUTH_CORNER = (0.026, 1.5697)
MOUTH_HEIGHT = 1.5695
CHEEK = (0.038, 1.612)
NOSTRIL = (0.017, 1.5955)
JAW_HINGE = (-0.045, 1.608)  # y, z
IRISES = ((723, 304), (298, 727))  # in fighter_eye, their left first
IRIS_RADIUS = 0.0072
# the middle and half width of the iris in the picture of the "Eyes.Hyena" disc, as shares of that picture
DISC_IRIS = ((0.502, 0.332), 0.258)
CLOSED_AT = 0.8  # the share of MakeHuman's closure that shuts these eyes; all of it overshoots
OUTWARD = math.radians(5)  # how far each eye is turned out; dead ahead looks a little cross-eyed

# What a face does when nobody has asked anything of it: the corners of the mouth and the inner brows are
# raised a little, or the fighter looks cross while doing nothing.
RESTING = {"corner": (2.8, 2.8), "brow_inner": (3.0, 3.0), "brow_middle": (1.4, 1.4), "lower_lip": 0.4}

# Each value is (their left, their right) unless it is one number. Millimetres, degrees of jaw, and shares of
# the lid targets from 0 to 1. Brow "pinch" draws the brows together; corner "wide" stretches the mouth;
# "slack" lets the lower teeth drop out of sight.
FACES = {
    # Spirit, from none of it to all of it.
    "scared": {"opened": (0.8, 0.8), "brow_inner": (9.5, 9.5), "brow_middle": (6.5, 6.5), "brow_outer": (1.0, 1.0),
               "pinch": 2.5, "jaw": 7.5, "corner": (-2.5, -2.5), "wide": 4.0, "upper_lip": 0.6, "lower_lip": -1.5},
    "worried": {"brow_inner": (10.5, 10.5), "brow_middle": (3.0, 3.0), "brow_outer": (-3.5, -3.5), "pinch": 3.5,
                "opened": (0.5, 0.5), "corner": (-4.5, -3.0), "wide": 1.0, "lower_lip": 2.4, "upper_lip": -1.4,
                "jaw": 1.0},
    "confident": {"brow_middle": (3.0, -0.5), "brow_outer": (3.0, -0.5), "brow_inner": (1.0, 0.0),
                  "slit": (0.2, 0.2), "corner": (4.5, 0.8), "wide": 1.0, "cheek": (2.0, 0.5)},
    "amped": {"brow_inner": (-3.5, -3.5), "brow_middle": (-1.0, -1.0), "brow_outer": (1.5, 1.5), "pinch": 1.5,
              "opened": (0.55, 0.55), "jaw": 4.0, "corner": (3.0, 3.0), "wide": 3.5, "upper_lip": 2.2,
              "lower_lip": -1.5, "nostril": 1.5, "cheek": (2.0, 2.0)},
    # In the fight.
    "focus": {"brow_inner": (-3.0, -3.0), "brow_middle": (-1.5, -1.5), "pinch": 1.8, "slit": (0.3, 0.3),
              "upper_lip": -0.3, "lower_lip": 0.5, "corner": (0.3, 0.3)},
    "exertion": {"brow_inner": (-4.0, -4.0), "brow_middle": (-2.0, -2.0), "pinch": 2.5, "slit": (0.45, 0.45),
                 "cheek": (2.5, 2.5), "nostril": 2.0, "jaw": 1.5, "upper_lip": 2.6, "lower_lip": -2.8,
                 "corner": (0.0, 0.0), "wide": 3.5},
    "pain": {"closed": (0.95, 0.8), "brow_inner": (2.5, 2.5), "brow_middle": (-1.0, -1.0),
             "brow_outer": (-2.0, -2.0), "pinch": 3.0, "cheek": (3.5, 2.5), "nostril": 2.5, "jaw": 4.0,
             "corner": (-2.0, -3.0), "wide": 3.0, "upper_lip": 2.5, "lower_lip": -1.5},
    "exhausted": {"closed": (0.42, 0.42), "brow_inner": (2.5, 2.5), "brow_outer": (-1.5, -1.5),
                  "jaw": 9.0, "corner": (-1.0, -1.0), "upper_lip": 0.6, "lower_lip": 0.4,
                  "slack": True},
    "stunned": {"closed": (0.0, 0.3), "opened": (0.65, 0.0), "brow_inner": (2.0, 2.5), "brow_middle": (3.5, 0.0),
                "brow_outer": (2.5, -1.0), "jaw": 7.0, "corner": (-0.5, -2.0), "upper_lip": 0.5,
                "slack": True},
    "victory": {"brow_inner": (6.5, 6.5), "brow_middle": (7.0, 7.0), "brow_outer": (5.0, 5.0),
                "slit": (0.3, 0.3), "cheek": (6.0, 6.0), "jaw": 11.0, "corner": (11.0, 11.0), "wide": 4.5,
                "upper_lip": 1.0, "lower_lip": 0.0},
    "knocked_out": {"closed": (1.0, 1.0), "brow_inner": (2.0, 1.0), "brow_outer": (-0.5, -1.5), "jaw": 6.0,
                    "corner": (-0.3, -1.5), "slack": True},
    # Taken over.
    "sick": {"closed": (0.35, 0.35), "brow_inner": (3.5, 3.5), "brow_middle": (-0.5, -0.5), "pinch": 2.5,
             "nostril": 1.8, "cheek": (1.0, 1.0), "corner": (-3.0, -3.0), "lower_lip": 1.6, "upper_lip": 0.6},
    "hallucinating": {"opened": (1.0, 0.8), "brow_inner": (2.0, 1.0), "brow_middle": (5.0, 0.0),
                      "brow_outer": (4.0, -1.0), "jaw": 5.5, "corner": (8.0, 2.0), "wide": 3.0,
                      "upper_lip": 1.0},
    "rampage": {"brow_inner": (-5.0, -5.0), "brow_middle": (-2.0, -2.0), "brow_outer": (1.5, 1.5), "pinch": 3.0,
                "opened": (0.6, 0.6), "cheek": (2.5, 2.5), "nostril": 3.0, "jaw": 13.0, "corner": (0.0, 0.0),
                "wide": 3.5, "upper_lip": 3.5, "lower_lip": -2.0},
}


def coordinates(key):
    values = np.empty(len(key.data) * 3, np.float32)
    key.data.foreach_get("co", values)
    return values.reshape(-1, 3).astype(float)


def set_shape(obj, name, points, value=0):
    keys = obj.data.shape_keys.key_blocks
    key = keys.get(name) or obj.shape_key_add(name=name, from_mix=False)
    key.relative_key = keys[0]
    key.data.foreach_set("co", np.asarray(points, np.float32).ravel())
    key.value = value


def normals(mesh, points):
    """The way the surface faces at each point of a mesh laid out as given."""
    total = np.zeros_like(points)
    for polygon in mesh.polygons:
        corners = points[list(polygon.vertices)]
        normal = np.cross(corners, np.roll(corners, -1, axis=0)).sum(0)
        total[list(polygon.vertices)] += normal
    return total / (np.linalg.norm(total, axis=1, keepdims=True) + 1e-12)


def read_units(body_basis):
    """How far each MakeHuman target moves each point of the game head, taken across from the master."""
    master = bpy.data.objects["Human"]
    keys = master.data.shape_keys.key_blocks
    rest = coordinates(keys[0])
    for key in keys[1:]:
        if key.value:
            rest += key.value * (coordinates(key) - coordinates(key.relative_key))
    # the game body stands on the floor and the master does not
    rest += (0, 0, -0.0107191)
    tree = KDTree(len(rest))
    for index, point in enumerate(rest):
        tree.insert(point, index)
    tree.balance()
    # The two lips touch, so a point is matched only to skin that faces the same way it does.
    facing, body_facing = normals(master.data, rest), normals(bpy.data.objects["Body"].data, body_basis)
    indices, shares = np.zeros((len(body_basis), 4), int), np.zeros((len(body_basis), 4))
    for vertex, point in enumerate(body_basis):
        found = tree.find_n(point, 24)
        alike = [f for f in found if facing[f[1]] @ body_facing[vertex] > 0.4] or found
        for place, (_, index, distance) in enumerate(alike[:4]):
            indices[vertex, place], shares[vertex, place] = index, 1 / (distance * distance + 1e-8)
    shares /= shares.sum(1, keepdims=True)

    probe = master.copy()
    probe.data = master.data.copy()
    probe.shape_key_clear()
    probe.shape_key_add(name="Basis")
    bpy.context.scene.collection.objects.link(probe)
    units = {}
    for name in (*LID_UNITS, "mouth-open"):
        TargetService.load_target(probe, os.path.join(TARGETS, name + ".target.gz"), weight=0.0, name=name)
        blocks = probe.data.shape_keys.key_blocks
        delta = coordinates(blocks[-1]) - coordinates(blocks[0])
        units[name] = (delta[indices] * shares[..., None]).sum(1)
    bpy.data.objects.remove(probe, do_unlink=True)
    return units


def iris_middles():
    """Where the middle of each iris is on its eyeball, their left first."""
    eyes = bpy.data.objects["Eyes"]
    uv = eyes.data.uv_layers.active.data
    atlas = np.zeros((len(eyes.data.vertices), 2))
    for loop in eyes.data.loops:
        atlas[loop.vertex_index] = uv[loop.index].uv
    points = np.array([vertex.co for vertex in eyes.data.vertices], float)
    middles = []
    for side, iris in zip((points[:, 0] > 0, points[:, 0] < 0), IRISES):
        place = (0.5 + iris[0] / 2048, (1024 - iris[1]) / 2048)
        nearest = np.argsort(np.linalg.norm(atlas - place, axis=1) + ~side * 10)[:4]
        middles.append(points[nearest].mean(0))
    return middles


def aim_eyes():
    """Turns each eyeball so that its iris looks straight ahead. Both had been left looking to one side."""
    eyes = bpy.data.objects["Eyes"]
    centres = [centre for centre, _ in fit_eyeballs()]
    points = np.array([vertex.co for vertex in eyes.data.vertices], float)
    turns = []
    # where the middle of each iris is in the eye picture, their left first
    for centre, iris in zip(centres, iris_middles()):
        gaze = iris - centre
        outward = math.copysign(OUTWARD, centre[0])
        turns.append(math.atan2(gaze[0], -gaze[1]) - outward)
    keys = eyes.data.shape_keys.key_blocks if eyes.data.shape_keys else []
    for block in [key.data for key in keys] or [eyes.data.vertices]:
        values = np.array([item.co for item in block], float)
        for turn, side in zip(turns, (values[:, 0] > 0, values[:, 0] < 0)):
            middle = (values[side].min(0) + values[side].max(0)) / 2
            x, y = (values[side] - middle)[:, 0], (values[side] - middle)[:, 1]
            values[side, 0] = middle[0] + x * math.cos(turn) + y * math.sin(turn)
            values[side, 1] = middle[1] - x * math.sin(turn) + y * math.cos(turn)
        for item, value in zip(block, values):
            item.co = value
    if keys:
        for vertex, item in zip(eyes.data.vertices, keys[0].data):
            vertex.co = item.co
    eyes.data.update()
    seat_discs(eyes)


def seat_discs(eyes):
    """Lays the coloured discs of Fighter looks back on the turned eyeballs, or the eyes show through them."""
    surface = BVHTree.FromPolygons([v.co.copy() for v in eyes.data.vertices],
                                   [list(p.vertices) for p in eyes.data.polygons])
    looks = bpy.data.collections.get("Fighter looks")
    for disc in (o for o in looks.objects if o.name.startswith("Eyes.")) if looks else ():
        points = np.array([v.co for v in disc.data.vertices], float)
        shift = np.zeros((len(points), 3))
        # the disc that takes a picked eye colour covers the iris exactly and shows nothing but iris
        is_colour = disc.name == "Eyes.Hyena"
        for (centre, radius), iris, side in zip(fit_eyeballs(), iris_middles(), (points[:, 0] > 0, points[:, 0] < 0)):
            middle = (points[side].min(0) + points[side].max(0)) / 2
            shift[side, 0] = centre[0] + math.copysign(radius * math.sin(OUTWARD), centre[0]) - middle[0]
            if is_colour:
                across = (points[side] - middle) / (np.ptp(points[side, 0]) / 2)
                shift[side, 0] += across[:, 0] * IRIS_RADIUS - (points[side, 0] - middle[0])
                shift[side, 2] = iris[2] + across[:, 2] * IRIS_RADIUS - points[side, 2]
        if is_colour:
            # worked out from where each point lies, so that running this again changes nothing
            for side in (points[:, 0] > 0, points[:, 0] < 0):
                placed = points[side] + shift[side]
                middle = (placed.min(0) + placed.max(0)) / 2
                for index, point in zip(np.where(side)[0], placed):
                    share = (point - middle)[[0, 2]] / IRIS_RADIUS
                    for loop in (l for l in disc.data.loops if l.vertex_index == index):
                        disc.data.uv_layers.active.data[loop.index].uv = np.array(DISC_IRIS[0]) + share * DISC_IRIS[1]
        for index, (x, y, z) in enumerate(points + shift):
            hit = surface.ray_cast(Vector((x, -0.3, z)), Vector((0, 1, 0)))[0]
            if hit:
                shift[index, 1] = hit.y - 0.0002 - y  # under a shut lid, not through it
        keys = disc.data.shape_keys.key_blocks if disc.data.shape_keys else []
        for block in [key.data for key in keys] or [disc.data.vertices]:
            for item, move in zip(block, shift):
                item.co += Vector(move)
        if keys:
            for vertex, item in zip(disc.data.vertices, keys[0].data):
                vertex.co = item.co
        disc.data.update()


def fit_eyeballs():
    """Centre and radius of each eyeball, their left first."""
    eyes = bpy.data.objects["Eyes"]
    points = np.array([vertex.co for vertex in eyes.data.vertices], float)
    balls = []
    for side in (points[:, 0] > 0, points[:, 0] < 0):
        ball = points[side]
        solved = np.linalg.lstsq(np.c_[2 * ball, np.ones(len(ball))], (ball ** 2).sum(1), rcond=None)[0]
        centre = solved[:3]
        balls.append((centre, math.sqrt(solved[3] + centre @ centre)))
    return balls


def evened(mesh, values, passes):
    """Each point's value drawn towards its neighbours'. The two lips are not joined, so stay apart."""
    edges = np.array([edge.vertices for edge in mesh.edges])
    ends = np.concatenate((edges, edges[:, ::-1]))
    count = np.maximum(np.bincount(ends[:, 0], minlength=len(values)), 1)
    for _ in range(passes):
        values = (values + np.bincount(ends[:, 0], values[ends[:, 1]], len(values)) / count) / 2
    return values


class Head:
    """The worn head as it rests, and the ways a face can move it."""

    def __init__(self, shape, units, mesh):
        self.shape, self.units = shape, units
        x, y, z = shape.T
        self.front = np.clip((-0.075 - y) / 0.03, 0, 1)
        drop = np.maximum(-units["mouth-open"][:, 2], 0)
        lip = (np.abs(x) < 0.01) & (z > MOUTH_HEIGHT - 0.0107) & (z < MOUTH_HEIGHT - 0.0017) & (y < -0.15)
        # 1 on what hangs from the jaw, 0 on the rest of the head, shading off across the cheeks
        # (evened out, or the inside of the lower lip breaks through its outside)
        self.jaw = evened(mesh, np.clip(drop / np.percentile(drop[lip], 60), 0, 1) * (z < MOUTH_HEIGHT + 0.0143), 8)
        self.balls = fit_eyeballs()

    def spot(self, centre, width, height, below=None):
        x, _, z = self.shape.T
        heights = np.where(z < centre[1], below or height, height)
        return np.exp(-((x - centre[0]) / width) ** 2 - ((z - centre[1]) / heights) ** 2) * self.front

    def move(self, face):
        """The displacement of every vertex of the head for one face."""
        delta = np.zeros_like(self.shape)
        x, _, z = self.shape.T

        for index, (side, sign) in enumerate((("left", 1), ("right", -1))):
            def each(name):
                return face.get(name, (0, 0))[index] * 0.001

            weights = {place: self.spot((across * sign, height), 0.0125, 0.009, below=0.0065)
                       for place, (across, height) in BROWS.items()}
            total = np.maximum(sum(weights.values()), 1)
            for place, weight in weights.items():
                delta[:, 2] += weight / total * each("brow_" + place) * 1.15
                # brows that come together or go down also bunch forwards
                delta[:, 1] -= weight / total * max(-each("brow_" + place), 0) * 0.35
            pinched = self.spot((0.016 * sign, 1.657), 0.014, 0.010)
            delta[:, 0] -= sign * pinched * face.get("pinch", 0) * 0.001

            corner = self.spot((MOUTH_CORNER[0] * sign, MOUTH_CORNER[1]), 0.011, 0.010)
            delta[:, 2] += corner * each("corner")
            delta[:, 0] += sign * corner * face.get("wide", 0) * 0.001
            delta[:, 1] += corner * face.get("wide", 0) * 0.0007

            cheek = self.spot((CHEEK[0] * sign, CHEEK[1]), 0.015, 0.012)
            delta[:, 2] += cheek * each("cheek")
            delta[:, 1] -= cheek * each("cheek") * 0.3

            nostril = self.spot((NOSTRIL[0] * sign, NOSTRIL[1]), 0.009, 0.008)
            delta[:, 2] += nostril * face.get("nostril", 0) * 0.001

        # lips part most in the middle and meet at the corners
        across = np.clip(1 - (x / 0.028) ** 2, 0, 1)
        for name, hangs in (("upper_lip", 1 - self.jaw), ("lower_lip", self.jaw)):
            height = MOUTH_HEIGHT + (0.004 if name == "upper_lip" else -0.005)
            weight = np.exp(-((z - height) / 0.0085) ** 2) * across ** 0.6 * self.front * hangs
            delta[:, 2] += weight * face.get(name, 0) * 0.001

        angle = math.radians(face.get("jaw", 0)) * self.jaw
        ahead, up = self.shape[:, 1] + delta[:, 1] - JAW_HINGE[0], self.shape[:, 2] + delta[:, 2] - JAW_HINGE[1]
        delta[:, 1] += ahead * np.cos(angle) - up * np.sin(angle) - ahead
        delta[:, 2] += ahead * np.sin(angle) + up * np.cos(angle) - up

        for index, side in enumerate(("left", "right")):
            moved = np.zeros_like(delta)
            for name, unit in (("closed", "closure"), ("opened", "opened-up"), ("slit", "slit")):
                share = face.get(name, (0, 0))[index] * (CLOSED_AT if name == "closed" else 1)
                moved += share * self.units[f"eye-{side}-{unit}"]
            delta += moved
            self.clear_eyeball(delta, moved, self.balls[index])
        return delta

    def clear_eyeball(self, delta, moved, ball):
        """Keeps a lid that has moved on the outside of its eyeball."""
        centre, radius = ball
        lid = (np.linalg.norm(moved, axis=1) > 0.0004) & (self.shape[:, 1] < centre[1])
        away = self.shape[lid] + delta[lid] - centre
        distance = np.linalg.norm(away, axis=1, keepdims=True)
        # only what was outside to begin with; the inside of the lid stays where it is
        was_outside = np.linalg.norm(self.shape[lid] - centre, axis=1, keepdims=True) > radius * 0.98
        pushed = np.where(was_outside & (distance < radius + 0.0003), radius + 0.0003, distance)
        delta[lid] += away * (pushed / distance - 1)


def mouth_parts():
    """Which vertices of the Mouth are the lower jaw and which the upper, as build_mouth.py made them."""
    script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build_mouth.py")
    with open(script, encoding="utf-8") as file:
        source = file.read().replace("open_cavity()\nbuild_mouth()", "")
    built = {"__file__": script}
    exec(compile(source, script, "exec"), built)
    mesh, lower, upper = built["build_parts"]()
    opened = np.array([vertex.co for vertex in mesh.verts], float)
    mesh.free()
    return opened, np.array(lower), np.array(upper)


def shape_mouth(faces):
    mouth = bpy.data.objects["Mouth"]
    opened, lower, upper = mouth_parts()
    shut = coordinates(mouth.data.shape_keys.key_blocks[0])
    # build_mouth.py adds the tongue to the lower jaw last: a ball of 16 by 10 segments
    teeth_below, tongue = np.split(lower, [-(16 * 9 + 2)])
    for name, face in faces.items():
        parting = face.get("upper_lip", 0) - face.get("lower_lip", 0)
        if face.get("jaw", 0) < 2 and parting < 3:
            set_shape(mouth, "face_" + name, shut)
            continue
        points = opened.copy()
        behind = np.setdiff1d(np.arange(len(points)), np.concatenate((upper, lower)))
        points[behind] += (0, 0.009, 0)  # the bag at the back would otherwise show at the corners
        points[behind, 0] *= 1.3
        points[upper] += (0, 0.0015, -0.0012)
        points[lower] += (0, 0.0045, -0.0022)
        if face.get("slack"):
            # a slack mouth shows no lower teeth, but the tongue stays up, or the opening is a flat black hole
            points[teeth_below] += (0, 0.0045, -0.005)
            points[tongue] += (0, -0.001, 0.0025)
        angle = math.radians(face.get("jaw", 0))
        ahead, up = points[lower, 1] - JAW_HINGE[0], points[lower, 2] - JAW_HINGE[1]
        points[lower, 1] = JAW_HINGE[0] + ahead * math.cos(angle) - up * math.sin(angle)
        points[lower, 2] = JAW_HINGE[1] + ahead * math.sin(angle) + up * math.cos(angle)
        set_shape(mouth, "face_" + name, points)


def shape_beards(body_basis, deltas):
    tree = KDTree(len(body_basis))
    for index, point in enumerate(body_basis):
        tree.insert(point, index)
    tree.balance()
    looks = bpy.data.collections.get("Fighter looks")
    for beard in (o for o in looks.objects if o.name.startswith("FacialHair.") and o.data.shape_keys):
        basis = coordinates(beard.data.shape_keys.key_blocks[0])
        follows = [tree.find(point)[1] for point in basis]
        for name, delta in deltas.items():
            set_shape(beard, "face_" + name, basis + delta[follows])


def pixels(image):
    values = np.empty(image.size[0] * image.size[1] * 4, np.float32)
    image.pixels.foreach_get(values)
    return values.reshape(image.size[1], image.size[0], 4)


def repaint(image, values):
    """Keeps new pixels in the .blend. The picture file is left alone."""
    image.pixels.foreach_set(values.ravel())
    image.pack()
    image["gambit_faces_painted"] = True


def brighten_eyes():
    """The eyes were painted so dark that their whites, and with them a wide or narrowed eye, did not show."""
    image = bpy.data.images["gear_colour"]
    if not image.get("gambit_faces_painted"):
        values = pixels(image)
        half = image.size[0] // 2
        eyes = values[:half, half:, :3]
        lifted = eyes ** 0.55
        is_iris = (eyes @ (0.3, 0.6, 0.1) < 0.2)[..., None]
        grey = (lifted @ (0.3, 0.6, 0.1))[..., None]
        values[:half, half:, :3] = np.where(is_iris, (lifted * 0.65 + grey * 0.35) * 0.8, lifted)
        repaint(image, values)


def on_picture(body, values, is_wanted, size):
    """A value of each vertex spread over the skin picture, on the faces that have a wanted vertex."""
    height, width = size
    layer = body.data.uv_layers.active.data
    picture = np.zeros(size)
    for polygon in body.data.polygons:
        corners = list(polygon.vertices)
        if not is_wanted[corners].any():
            continue
        uvs = np.array([layer[loop].uv for loop in polygon.loop_indices]) * (width, height)
        for second in range(1, len(corners) - 1):
            triangle = uvs[[0, second, second + 1]]
            edges = np.array((triangle[1] - triangle[0], triangle[2] - triangle[0])).T
            if abs(np.linalg.det(edges)) < 1e-9:
                continue
            low, high = np.floor(triangle.min(0)).astype(int), np.ceil(triangle.max(0)).astype(int) + 1
            across, up = np.meshgrid(np.arange(low[0], high[0]) + 0.5, np.arange(low[1], high[1]) + 0.5)
            weights = np.linalg.solve(edges, np.stack((across - triangle[0, 0], up - triangle[0, 1])).reshape(2, -1))
            weights = np.vstack((1 - weights.sum(0), weights))
            inside = (weights > -0.04).all(0)
            place = ((up.ravel()[inside] - 0.5).astype(int), (across.ravel()[inside] - 0.5).astype(int))
            np.maximum.at(picture, place, values[[corners[0], corners[second], corners[second + 1]]]
                          @ weights[:, inside])
    return picture


def blurred(mask, passes):
    for _ in range(passes):
        mask = (mask + np.roll(mask, 1, 0) + np.roll(mask, -1, 0) + np.roll(mask, 1, 1) + np.roll(mask, -1, 1)) / 5
    return mask


def soften_frown(body, worn, image):
    """Fades the two creases between the brows, which made every face a cross one."""
    x, y, z = worn.T
    values = pixels(image)
    near = np.exp(-(x / 0.010) ** 4 - ((z - 1.660) / 0.014) ** 4) * (y < -0.12)
    share = on_picture(body, near, near > 0.02, values.shape[:2])
    rows, columns = np.nonzero(share > 0.01)
    area = (slice(rows.min() - 40, rows.max() + 40), slice(columns.min() - 40, columns.max() + 40))
    colours = values[area][..., :3]
    smooth = np.stack([blurred(colours[..., c], 250) for c in range(3)], -1)
    blend = (blurred(share[area], 8) * 0.85)[..., None]
    values[area][..., :3] = colours * (1 - blend) + smooth * blend
    repaint(image, values)


def paint_eyelids(body, worn, closure):
    """The skin a shut eye shows was painted as the dark inside of the socket. Paints it as eyelid, with the
    lashes where the lids meet."""
    image = bpy.data.images["skin_colour"]
    if image.get("gambit_faces_painted"):
        return
    for name in ("skin_normal_soft", "skin_normal_toned", "skin_muscle_relief"):
        if name in bpy.data.images:
            soften_frown(body, worn, bpy.data.images[name])
    soften_frown(body, worn, image)
    values = pixels(image)
    height, width = values.shape[:2]
    moved = np.linalg.norm(closure, axis=1)
    layer = body.data.uv_layers.active.data
    # how near each part of a lid comes to the line where the lids meet, once shut
    shut = worn + closure
    near_line = np.zeros(len(worn))
    for side in (worn[:, 0] > 0, worn[:, 0] < 0):
        upper = np.where(side & (closure[:, 2] < -0.004))[0]
        bins = np.round(shut[upper, 0] / 0.0025).astype(int)
        lowest = {b: shut[upper[bins == b], 2].min() for b in np.unique(bins)}
        line = np.array(sorted((b * 0.0025, z) for b, z in lowest.items()))
        lid = np.where(side & (moved > 0.0004))[0]
        height_of_line = np.interp(shut[lid, 0], line[:, 0], line[:, 1])
        is_along = (shut[lid, 0] > line[0, 0] - 0.001) & (shut[lid, 0] < line[-1, 0] + 0.001)
        near_line[lid] = np.exp(-((shut[lid, 2] - height_of_line) / 0.0009) ** 2) * is_along
    share = on_picture(body, moved, moved > 0.0004, (height, width))
    lashes = on_picture(body, near_line, moved > 0.0004, (height, width))

    for side in (slice(0, width // 2), slice(width // 2, width)):
        for rows in (slice(0, height // 2), slice(height // 2, height)):
            part = share[rows, side]
            if part.max() < 0.002:
                continue
            colours = values[rows, side, :3]
            # the eyelid's own colour is that of the lit skin just beyond what the lid uncovers
            ring = colours[(part > 0.0004) & (part < 0.0025)]
            light = ring @ (0.3, 0.6, 0.1)
            skin = np.median(ring[light > np.percentile(light, 70)], axis=0)
            blend = blurred(np.clip((part - 0.0006) / 0.0025, 0, 1), 12)[..., None]
            grain = colours - np.stack([blurred(colours[..., c], 6) for c in range(3)], -1)
            lid = skin * 1.2 * (1 - 0.12 * np.clip(part / 0.009, 0, 1))[..., None] + grain * 0.6
            painted = colours * (1 - blend) + lid * blend
            dark = blurred(np.clip(lashes[rows, side], 0, 1), 3)[..., None] * 0.75
            values[rows, side, :3] = np.clip(painted * (1 - dark) + np.array((0.09, 0.055, 0.045)) * dark, 0, 1)
    repaint(image, values)


def shape_faces():
    body = bpy.data.objects["Body"]
    keys = body.data.shape_keys.key_blocks
    basis = coordinates(keys["Basis"])
    worn = basis.copy()
    for key in keys[1:]:
        if not key.name.startswith(("physique_", "face_", "head_")) and key.name not in ("Resting face", "Mouth cavity"):
            worn += coordinates(key) - basis
    units = read_units(basis)
    rest = Head(worn, units, body.data).move(RESTING)
    aim_eyes()
    set_shape(body, "Resting face", basis + rest, value=1)
    head = Head(worn + rest, units, body.data)
    deltas = {name: head.move(face) for name, face in FACES.items()}
    for name, delta in deltas.items():
        set_shape(body, "face_" + name, basis + delta)
    shape_mouth(FACES)
    shape_beards(basis, deltas)
    brighten_eyes()
    paint_eyelids(body, worn + rest, (units["eye-left-closure"] + units["eye-right-closure"]) * CLOSED_AT)


shape_faces()

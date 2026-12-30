# Lifts the strands of a hairstyle out of the head wherever they have sunk into it, as happens when the head
# is reshaped under a style built earlier. Stubble painted on the scalp is left lying where it is. Run inside
# Blender with the art file open, after shape_skull.py; running it again changes nothing that is already clear.
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HAIRSTYLES = ("Hair.Long side sweep",)
CLEARANCE = 0.004  # how far off the skin a strand lies, in metres
PASSES = 8


def coordinates(key):
    values = np.empty(len(key.data) * 3, np.float32)
    key.data.foreach_get("co", values)
    return values.reshape(-1, 3).astype(float)


def worn_shape(obj):
    """The object as it stands, without a face, another head or another body."""
    if not obj.data.shape_keys:
        values = np.empty(len(obj.data.vertices) * 3, np.float32)
        obj.data.vertices.foreach_get("co", values)
        return values.reshape(-1, 3).astype(float)
    keys = obj.data.shape_keys.key_blocks
    shape = coordinates(keys[0])
    for key in keys[1:]:
        if key.value and not key.name.startswith(("face_", "head_", "physique_")):
            shape += key.value * (coordinates(key) - coordinates(key.relative_key))
    return shape


def lift_hair(name):
    body = bpy.data.objects["Body"]
    skin = BVHTree.FromPolygons([Vector(point) for point in worn_shape(body)],
                                [list(face.vertices) for face in body.data.polygons])
    obj = bpy.data.objects[name]
    mesh = obj.data
    was = worn_shape(obj)
    points = was.copy()
    mesh.calc_loop_triangles()
    stubble = {i for i, material in enumerate(mesh.materials) if material.name.lower().endswith(("stubble", "roots"))}
    strands = np.array([tri.vertices for tri in mesh.loop_triangles if tri.material_index not in stubble])

    def short_of(point, wanted):
        """The way out for a point nearer the skin than wanted, or under it."""
        place, normal, _, distance = skin.find_nearest(Vector(point))
        height = (Vector(point) - place).dot(normal)
        if distance > 0.025 or height >= wanted:
            return None
        return np.array(normal) * (wanted - height)

    for _ in range(PASSES):
        for index in np.unique(strands):
            if points[index, 2] > 1.52 and (push := short_of(points[index], CLEARANCE)) is not None:
                points[index] += push
        # a card is wide enough to cut into the head between its corners
        for corners in strands:
            first, second, third = points[corners]
            for middle in ((first + second + third) / 3, (first + second) / 2, (second + third) / 2,
                           (third + first) / 2):
                if middle[2] > 1.52 and (push := short_of(middle, CLEARANCE / 2)) is not None:
                    points[corners] += push
    move = points - was
    if mesh.shape_keys:
        for key in mesh.shape_keys.key_blocks:
            key.data.foreach_set("co", (coordinates(key) + move).astype(np.float32).ravel())
    else:
        mesh.vertices.foreach_set("co", points.astype(np.float32).ravel())
    mesh.update()
    return int((np.abs(move).max(axis=1) > 0.0001).sum())


result = {name: lift_hair(name) for name in HAIRSTYLES}
print("LIFTED", result)

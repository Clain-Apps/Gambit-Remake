# What the scripts that make wearable looks share: reading shape keys, hanging a part on the skeleton
# and hiding the skin a part covers.
import bpy
import numpy as np
from mathutils import Matrix
from mathutils.kdtree import KDTree


def coordinates(key_block):
    points = np.empty(len(key_block.data) * 3, np.float32)
    key_block.data.foreach_get("co", points)
    return points.reshape(-1, 3).astype(np.float64)


def shaped_points(obj):
    """Where the points really lie: with the standing shapes on, but no physique, expression or other face."""
    keys = obj.data.shape_keys
    if keys is None:
        return np.array([vertex.co for vertex in obj.data.vertices])
    basis = coordinates(keys.key_blocks[0])
    points = basis.copy()
    for key in keys.key_blocks[1:]:
        if key.value and not key.name.startswith(("physique_", "face_", "head_")):
            points += (coordinates(key) - coordinates(key.relative_key)) * key.value
    return points


def wear(obj, rig):
    """Hangs a finished part on the skeleton."""
    obj.parent = rig
    obj.matrix_parent_inverse = Matrix()
    modifier = obj.modifiers.new("Armature", "ARMATURE")
    modifier.object = rig
    obj.hide_set(True)
    obj.hide_render = True


def hides(body, name, unseen):
    """Takes the skin a part covers out of sight while it is worn, so that none can show through it."""
    group_name = "under " + name
    old = body.vertex_groups.get(group_name)
    if old:
        body.vertex_groups.remove(old)
    body.vertex_groups.new(name=group_name).add([int(i) for i in np.flatnonzero(unseen)], 1.0, "REPLACE")
    modifier_name = "Gambit hides " + name
    modifier = body.modifiers.get(modifier_name) or body.modifiers.new(modifier_name, "MASK")
    modifier.vertex_group = group_name
    modifier.invert_vertex_group = True
    modifier.show_viewport = modifier.show_render = False


def follow(worn, shape_names, points, moved):
    """Takes clothes and whatever else out or in with the skin under them."""
    tree = KDTree(len(points))
    for index, point in enumerate(points):
        tree.insert(point, index)
    tree.balance()
    for obj in worn:
        keys = obj.data.shape_keys.key_blocks
        places = coordinates(keys[shape_names[0]]) if shape_names[0] in keys else None
        if places is None:
            continue
        shift = np.zeros_like(places)
        for index, place in enumerate(places):
            near = tree.find_n(place, 6)
            closeness = np.array([1 / (distance + 0.004) ** 2 for _, _, distance in near])
            shift[index] = closeness @ moved[[i for _, i, _ in near]] / closeness.sum()
        add(obj, shape_names, shift)


def add(obj, shape_names, shift):
    keys = obj.data.shape_keys.key_blocks
    for name in shape_names:
        if name in keys:
            keys[name].data.foreach_set("co", np.asarray(coordinates(keys[name]) + shift, np.float32).ravel())
    if "Basis" in shape_names:
        obj.data.vertices.foreach_set("co", np.asarray(coordinates(keys["Basis"]), np.float32).ravel())
    obj.data.update()

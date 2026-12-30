# What publish_fighter.py writes into the game: the animations, which every fighter shares, and one model
# for each saved fighter, dressed as the Gambit panel shows them. It changes the open file as it goes and
# never saves it, so it is only run in a Blender started for the purpose.
import json
import os

import bmesh
import bpy
import numpy as np

# The largest a picture goes into the game, in pixels along its longer side.
SKIN_PIXELS = 1024
CLOTH_PIXELS = 512
# The most triangles a part keeps, by the start of its name. Parts not listed go in as they are.
TRIANGLE_LIMITS = (
    ("Mouth", 1500), ("Hair", 6000), ("FacialHair", 3000), ("Legs.", 5000), ("Feet.", 3000), ("Hands.", 3000),
    ("Gloves", 3000), ("Piercings.", 800),
)
# Soft-edged hair, which a cut-out would lose.
SEE_THROUGH = ("Stubble", "Side stubble")


# ---------- the pictures, with the colours, tattoos and scars worked into them

loaded_pictures = {}


def to_linear(values):
    return np.where(values <= 0.04045, values / 12.92, ((values + 0.055) / 1.055) ** 2.4)


def to_srgb(values):
    values = np.clip(values, 0, 1)
    return np.where(values <= 0.0031308, values * 12.92, 1.055 * values ** (1 / 2.4) - 0.055)


def read_picture(image, width, height):
    """A picture's pixels at another size, as they are stored."""
    key = (image.name, width, height)
    if key not in loaded_pictures:
        across, up = image.size
        pixels = np.empty(across * up * 4, np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(up, across, 4)
        step_up, step_across = up // height, across // width
        if step_up > 1 and step_across > 1 and up % height == 0 and across % width == 0:
            # see-through pixels must not darken the edges of what is not
            weight = pixels[..., 3:] + 1e-5
            blocks = (height, step_up, width, step_across, -1)
            colour = (pixels[..., :3] * weight).reshape(blocks).sum((1, 3)) / weight.reshape(blocks).sum((1, 3))
            alpha = pixels[..., 3:].reshape(blocks).mean((1, 3))
            pixels = np.concatenate((colour, alpha), axis=2)
        else:
            rows = ((np.arange(height) + 0.5) * up / height).astype(int)
            columns = ((np.arange(width) + 0.5) * across / width).astype(int)
            pixels = pixels[rows][:, columns]
        loaded_pictures[key] = pixels.astype(np.float32)
    return loaded_pictures[key]


def as_amount(value):
    """A colour fed to where a number goes counts by its brightness."""
    return value @ np.array((0.2126, 0.7152, 0.0722), np.float32)[:, None] if value.shape[-1] == 3 else value


def evaluate(socket, width, height):
    """What a material's nodes put into one socket, for every pixel, as Blender lights it."""
    if not socket.is_linked:
        value = socket.default_value
        value = list(value)[:3] if hasattr(value, "__len__") else [value]
        return np.broadcast_to(np.array(value, np.float32), (height, width, len(value)))
    link = socket.links[0]
    node, output = link.from_node, link.from_socket

    def read(which):
        return evaluate(node.inputs[which], width, height)

    if node.type == "TEX_IMAGE":
        pixels = read_picture(node.image, width, height)
        if output.name == "Alpha":
            return pixels[..., 3:]
        colour = pixels[..., :3]
        return to_linear(colour) if node.image.colorspace_settings.name == "sRGB" else colour
    if node.type == "RGBTOBW":
        return as_amount(read("Color"))
    if node.type == "MAP_RANGE":
        from_low, from_high = node.inputs["From Min"].default_value, node.inputs["From Max"].default_value
        to_low, to_high = node.inputs["To Min"].default_value, node.inputs["To Max"].default_value
        mapped = to_low + (as_amount(read("Value")) - from_low) / (from_high - from_low) * (to_high - to_low)
        return np.clip(mapped, min(to_low, to_high), max(to_low, to_high)) if node.clamp else mapped
    if node.type == "MIX" and node.data_type == "RGBA" and node.blend_type in ("MIX", "MULTIPLY"):
        amount = np.clip(as_amount(read(0)), 0, 1)
        under, over = read(6), read(7)
        if node.blend_type == "MULTIPLY":
            return under * (1 - amount + amount * over)
        return under * (1 - amount) + over * amount
    if node.type == "MIX_RGB" and node.blend_type in ("MIX", "MULTIPLY"):
        amount = np.clip(as_amount(read("Fac")), 0, 1)
        under, over = read("Color1"), read("Color2")
        if node.blend_type == "MULTIPLY":
            return under * (1 - amount + amount * over)
        return under * (1 - amount) + over * amount
    if node.type == "ATTRIBUTE":
        return np.zeros((height, width, 1), np.float32)
    if node.type == "SEPARATE_COLOR":
        colour = read("Color")
        channel = list(node.outputs).index(output)
        if node.mode == "HSV" and channel == 1:
            most, least = colour.max(-1, keepdims=True), colour.min(-1, keepdims=True)
            return (most - least) / np.maximum(most, 1e-6)
        if node.mode == "RGB":
            return colour[..., channel:channel + 1]
    if node.type == "MATH" and node.operation in ("MULTIPLY", "GREATER_THAN"):
        first, second = as_amount(read(0)), as_amount(read(1))
        return first * second if node.operation == "MULTIPLY" else (first > second).astype(np.float32)
    raise ValueError(f"The export does not know the node {node.type} in {socket.node.id_data.name}")


def pictures_feeding(socket, seen):
    for link in socket.links:
        if link.from_node.type == "TEX_IMAGE":
            seen.append(link.from_node.image)
        for further in link.from_node.inputs:
            pictures_feeding(further, seen)
    return seen


def make_picture(name, pixels, is_data=False):
    height, width = pixels.shape[:2]
    image = bpy.data.images.new(name, width, height, alpha=True)
    if is_data:
        image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(np.ascontiguousarray(pixels, np.float32).ravel())
    image.pack()
    return image


def fit_size(pictures, most):
    # a colour that comes from no picture at all needs only a swatch
    width = max((picture.size[0] for picture in pictures), default=4)
    height = max((picture.size[1] for picture in pictures), default=4)
    share = min(1, most / max(width, height))
    return max(1, round(width * share)), max(1, round(height * share))


def plain_material(material, made):
    """A material the model file can hold, whose one picture is what the Blender material shows."""
    shader = next((node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"), None)
    if shader is None or not shader.inputs["Base Color"].is_linked:
        return material
    colour_in, alpha_in = shader.inputs["Base Color"], shader.inputs["Alpha"]
    name = material.name.removeprefix("Gambit ")
    is_skin = name == "Skin"
    pictures = pictures_feeding(colour_in, [])
    width, height = fit_size(pictures, SKIN_PIXELS if is_skin else CLOTH_PIXELS)

    cut, alpha_from = None, alpha_in
    if alpha_in.is_linked:
        source = alpha_in.links[0].from_node
        if source.type == "MATH" and source.operation == "GREATER_THAN":
            cut, alpha_from = source.inputs[1].default_value, source.inputs[0]
        elif material.surface_render_method != "BLENDED" and name not in SEE_THROUGH:
            cut = 0.5

    # Parts that show a picture unchanged share one copy of it.
    plain_link = colour_in.links[0].from_node.type == "TEX_IMAGE"
    key = (pictures[0].name, width, height, alpha_in.is_linked) if plain_link and pictures else material.name
    if key not in made:
        colour = to_srgb(evaluate(colour_in, width, height))
        alpha = evaluate(alpha_from, width, height) if alpha_in.is_linked else np.ones((height, width, 1))
        made[key] = make_picture(f"{name} colour", np.concatenate((colour, alpha), axis=2))

    roughness = 0.5 if is_skin else shader.inputs["Roughness"].default_value
    metallic = shader.inputs["Metallic"].default_value
    cull = material.use_backface_culling
    material.name = "Blender " + material.name
    plain = bpy.data.materials.new(name)
    plain.use_nodes = True
    plain.use_backface_culling = cull
    tree = plain.node_tree
    surface = tree.nodes["Principled BSDF"]
    surface.inputs["Roughness"].default_value = roughness
    surface.inputs["Metallic"].default_value = metallic
    picture = tree.nodes.new("ShaderNodeTexImage")
    picture.image = made[key]
    tree.links.new(picture.outputs["Color"], surface.inputs["Base Color"])
    if alpha_in.is_linked and cut is None:
        plain.surface_render_method = "BLENDED"
        tree.links.new(picture.outputs["Alpha"], surface.inputs["Alpha"])
    elif alpha_in.is_linked:
        test = tree.nodes.new("ShaderNodeMath")
        test.operation = "GREATER_THAN"
        test.inputs[1].default_value = cut
        tree.links.new(picture.outputs["Alpha"], test.inputs[0])
        tree.links.new(test.outputs["Value"], surface.inputs["Alpha"])
    if is_skin:
        relief = tree.nodes.new("ShaderNodeTexImage")
        toned = bpy.data.images["skin_normal_toned"]
        relief.image = make_picture("skin relief", read_picture(toned, SKIN_PIXELS, SKIN_PIXELS), is_data=True)
        bump = tree.nodes.new("ShaderNodeNormalMap")
        tree.links.new(relief.outputs["Color"], bump.inputs["Color"])
        tree.links.new(bump.outputs["Normal"], surface.inputs["Normal"])
    return plain


# ---------- the meshes


def keep_hand_shaping(obj):
    """Shaping done by hand is in shape keys of its own, which the game would turn off, so it is made part of
    every shape."""
    mesh = obj.data
    if not mesh.shape_keys:
        return
    keys = mesh.shape_keys.key_blocks

    def read(key):
        values = np.empty(len(key.data) * 3, np.float32)
        key.data.foreach_get("co", values)
        return values

    by_hand = [key for key in keys[1:] if not key.name.startswith(("physique_", "face_"))]
    added = sum((key.value * (read(key) - read(key.relative_key)) for key in by_hand), 0)
    for key in by_hand:
        obj.shape_key_remove(key)
    for key in mesh.shape_keys.key_blocks:
        key.data.foreach_set("co", read(key) + added)
        key.value = 0
    mesh.vertices.foreach_set("co", read(mesh.shape_keys.key_blocks[0]))


def cut_covered_skin(obj):
    """Leaves out what the worn clothes hide, which the game never shows."""
    masks = [modifier for modifier in obj.modifiers if modifier.type == "MASK"]
    hidden = {
        obj.vertex_groups[mask.vertex_group].index: mask.threshold
        for mask in masks
        if mask.show_viewport and mask.invert_vertex_group and mask.vertex_group in obj.vertex_groups
    }
    for mask in masks:
        obj.modifiers.remove(mask)
    if not hidden:
        return
    bm = bmesh.new()
    bm.from_mesh(obj.data, use_shape_key=bool(obj.data.shape_keys), shape_key_index=0)
    weights = bm.verts.layers.deform.active
    covered = [v for v in bm.verts if any(v[weights].get(group, 0) > limit for group, limit in hidden.items())]
    bmesh.ops.delete(bm, geom=covered, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()


def count_triangles(obj):
    return sum(len(polygon.vertices) - 2 for polygon in obj.data.polygons)


def slim(obj, name):
    limit = next((most for start, most in TRIANGLE_LIMITS if name.startswith(start)), None)
    triangles = count_triangles(obj)
    if limit is None or triangles <= limit:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    obj.active_shape_key_index = 0
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.reveal()
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.decimate(ratio=limit / triangles)
    bpy.ops.object.mode_set(mode="OBJECT")


def keep_face_flush(obj, is_body):
    """Only attributes whose names start with "_" go in the file, and the game reads one: where the face is,
    which some expressions colour."""
    attributes = obj.data.attributes
    for private in [a.name for a in attributes if a.name.startswith("_")]:
        attributes.remove(attributes[private])
    if is_body:
        flush = attributes["Face flush"]
        values = np.empty(len(flush.data), np.float32)
        flush.data.foreach_get("value", values)
        attributes.new("_FACEFLUSH", "FLOAT", "POINT").data.foreach_set("value", values)


# ---------- the files


def write_model(path, objects, **options):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.hide_set(False)
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_image_format="WEBP",
        export_image_quality=85,
        export_def_bones=False,
        export_skins=True,
        export_influence_nb=4,
        **options,
    )
    return os.path.getsize(path)


def rest(rig):
    data = rig.animation_data_create()
    data.action = None
    for track in list(data.nla_tracks):
        data.nla_tracks.remove(track)
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    return data


def export_fighter(panel, fighter, path):
    """One saved fighter, dressed as the panel shows them, in the neutral face and the middle physique."""
    scene = bpy.context.scene
    scene.gambit_expression = "neutral"
    scene.gambit_strength = scene.gambit_fitness = 3
    bpy.ops.gambit.fighter(name=fighter["name"])
    collection = bpy.data.collections["Game fighter"]
    looks = bpy.data.collections["Fighter looks"]
    rig = collection.objects["FighterRig"]
    rest(rig)
    # Laid over the eyes by some expressions. The game shows them only with those.
    overlays = [looks.objects[name] for name in ("Eyes.Spiral", "Eyes.Red")]
    worn = [o for o in (*collection.objects, *looks.objects) if o.type == "MESH" and not o.hide_get()]
    made = {}
    plain = {}
    loaded_pictures.clear()
    for obj in (*worn, *overlays):
        obj.hide_set(False)
        obj.data = obj.data.copy()
        is_body = obj == collection.objects["Body"]
        keep_hand_shaping(obj)
        keep_face_flush(obj, is_body)
        cut_covered_skin(obj)
        slim(obj, obj.name)
        for slot, material in enumerate(obj.data.materials):
            if material not in plain:
                plain[material] = plain_material(material, made)
            obj.data.materials[slot] = plain[material]
    triangles = sum(count_triangles(obj) for obj in worn)
    size = write_model(
        path,
        (rig, *worn, *overlays),
        export_animations=False,
        export_morph=True,
        export_morph_normal=True,
        export_try_sparse_sk=True,
        export_attributes=True,
    )
    return {"triangles": triangles, "bytes": size}


def export_animations(animate, folder):
    """The movements, on the bare skeleton, and the facts the game needs to play them."""
    scene = bpy.context.scene
    frames_per_second = animate["FRAMES_PER_SECOND"]
    scene.render.fps = frames_per_second
    collection = bpy.data.collections["Game fighter"]
    rig = collection.objects["FighterRig"]
    body = collection.objects["Body"]
    data = rest(rig)
    # Only the fighter's own actions belong in the file. Each goes on a muted track of its own.
    for name in animate["ANIMATIONS"]:
        action = bpy.data.actions["fighter." + name]
        track = data.nla_tracks.new()
        track.name = action.name
        strip = track.strips.new(action.name, 0, action)
        strip.action_slot = action.slots[0]
        track.mute = True
    size = write_model(
        os.path.join(folder, "fighter.glb"),
        (rig,),
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        # Keeps channels that stay still through a clip, such as clenched fingers, which are not the rest pose.
        export_optimize_animation_keep_anim_armature=True,
        export_meshopt_compression_enable=True,
    )
    rest(rig)

    def pose_at(name, seconds):
        action = bpy.data.actions["fighter." + name]
        data.action = action
        data.action_slot = action.slots[0]
        scene.frame_set(round(seconds * frames_per_second))
        bpy.context.view_layer.update()

    # Positions are [left, up, forwards] in metres, which is x, y, z once the model is loaded by the game.
    def joint(name):
        spot = rig.pose.bones["mixamorig:" + name].head
        return [round(spot.x, 3), round(spot.z, 3), round(-spot.y, 3)]

    contacts = {}
    for name, bone in (("punch", "LeftHandMiddle1"), ("kick", "RightToeBase")):
        seconds = animate["ANIMATIONS"][name][2]
        pose_at(name, seconds)
        contacts[name] = {"atSeconds": seconds, "point": joint(bone)}
    pose_at("guard", 0)
    head = joint("Head")
    animations = {
        name: {"seconds": motion[1], "loops": loops, "contactSeconds": contact}
        for name, (motion, loops, contact) in animate["ANIMATIONS"].items()
    }
    # Metres of floor passing under a planted foot in each second, to match playing speed to movement.
    animations["walk"]["metresPerSecond"] = round(animate["WALK_SPEED"], 2)
    animations["hurt-walk"]["metresPerSecond"] = round(animate["HURT_WALK_SPEED"], 2)
    animations["run"]["metresPerSecond"] = round(animate["RUN_SPEED"], 2)
    animations["back-away"]["metresPerSecond"] = round(0.26 / (0.6 * 0.8), 2)
    manifest = {
        "model": "fighter.glb",
        "heightMetres": round(max(vertex.co.z for vertex in body.data.vertices), 3),
        "clipPrefix": "fighter.",
        "animations": animations,
        "contacts": contacts,
        "jawInGuard": [head[0], round(head[1] + 0.02, 3), round(head[2] + 0.07, 3)],
        "physiqueMorphs": "physique_s{1,3,5}_f{1,3,5}; physique_s3_f3 is the base shape",
        "faceMorphs": [key.name for key in body.data.shape_keys.key_blocks if key.name.startswith("face_")],
        "extraTextures": {
            "softNormal": "skin-normal-soft.webp",
            "bruises": "skin-bruises.webp",
            "assault": "skin-assault.webp",
            "sweat": "skin-sweat.webp",
        },
    }
    rest(rig)
    with open(os.path.join(folder, "fighter-manifest.json"), "w", newline="\n") as file:
        json.dump(manifest, file, indent=2)
        file.write("\n")
    return size


def export_soft_relief(folder):
    """The relief of an unfit body, which the game swaps in for the one inside each model."""
    image = bpy.data.images.load(bpy.path.abspath("//textures/game/skin_normal_soft.png"))
    image.colorspace_settings.name = "Non-Color"
    image.scale(SKIN_PIXELS, SKIN_PIXELS)
    image.file_format = "WEBP"
    image.save(filepath=os.path.join(folder, "skin-normal-soft.webp"), quality=92)

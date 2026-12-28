# Lets the Gambit panel fade the painted muscles off a soft fighter. One skin picture serves every
# build, and it is painted with a six-pack. make_fighter.py runs this after the export, because the
# export cannot read the extra shading: the game does not have it yet.
import bpy
import numpy as np


def shade_skin_by_fitness():
    def ramp(value, start, end):
        share = np.clip((value - start) / (end - start), 0, 1)
        return share * share * (3 - 2 * share)

    def store(name, values):
        attribute = body.data.attributes.get(name) or body.data.attributes.new(name, "FLOAT", "POINT")
        attribute.data.foreach_set("value", values.astype("f"))

    # How much of the painting a soft body hides: most of the trunk and limbs, little of the face,
    # hands, feet, nipples and navel.
    def softness():
        points = np.empty(len(body.data.vertices) * 3, "f")
        body.data.shape_keys.key_blocks[0].data.foreach_get("co", points)
        x, y, z = points.reshape(-1, 3).T
        mask = ramp(z, 1.54, 1.445) * ramp(z, 0.1, 0.22) * ramp(abs(x), 0.486, 0.413)
        mask *= 0.545 + 0.436 * ramp(z, 1.339, 1.256) * ramp(z, 0.95, 1.05)
        for across, height, width, tall in ((0.10, 1.412, 0.055, 0.043), (0.10, 1.304, 0.03, 0.022),
                                            (0.0, 1.111, 0.026, 0.022)):
            spot = np.exp(-((z - height) / tall) ** 2 - ((abs(x) - across) / width) ** 2)
            mask *= 1 - 0.82 * spot * ramp(y, -0.04, -0.105)
        return mask

    # The lighter and darker parts of the plain skin, so that the faded areas are not one flat colour.
    def skin_tone():
        picture = bpy.data.images["young_lightskinned_male_diffuse.png"]
        width, height = picture.size
        pixels = np.empty(width * height * 4, "f")
        picture.pixels.foreach_get(pixels)
        places = np.array([corner.uv[:] for corner in body.data.uv_layers.active.data])
        columns = (places[:, 0] * width).astype(int) % width
        rows = (places[:, 1] * height).astype(int) % height
        green = pixels.reshape(height, width, 4)[rows, columns, 1]
        vertices = np.array([loop.vertex_index for loop in body.data.loops])
        average = np.bincount(vertices, green) / np.maximum(1, np.bincount(vertices))
        return np.clip((average / 0.675) ** 2.2, 0.72, 1.18)

    body = bpy.data.collections["Game fighter"].objects["Body"]
    store("_SOFTNESS", softness())
    store("_SKINTONE", skin_tone())
    body.data.update()

    tree = bpy.data.materials["Skin"].node_tree
    if tree.nodes.get("Physique skin colour"):
        return
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    painted = shader.inputs["Base Color"].links[0].from_socket

    def node(kind, location):
        made = tree.nodes.new(kind)
        made.location = location
        return made

    soft_areas = node("ShaderNodeAttribute", (-1160, 600))
    soft_areas.attribute_name = "_SOFTNESS"
    tone = node("ShaderNodeAttribute", (-1160, 220))
    tone.attribute_name = "_SKINTONE"
    plain = node("ShaderNodeMixRGB", (-910, 220))
    plain.blend_type = "MULTIPLY"
    plain.inputs[0].default_value = 1
    plain.inputs[1].default_value = (0.34, 0.182, 0.128, 1)
    strength = node("ShaderNodeMath", (-920, 600))
    strength.name = "Physique softness"
    strength.operation = "MULTIPLY"
    strength.inputs[1].default_value = 0
    faded = node("ShaderNodeMixRGB", (-350, 400))
    faded.name = "Physique skin colour"
    tree.links.new(tone.outputs["Fac"], plain.inputs[2])
    tree.links.new(soft_areas.outputs["Fac"], strength.inputs[0])
    tree.links.new(strength.outputs[0], faded.inputs[0])
    tree.links.new(painted, faded.inputs[1])
    tree.links.new(plain.outputs[0], faded.inputs[2])
    # A lean body is a little darker in the furrows between its muscles.
    furrows = node("ShaderNodeAttribute", (-1160, 900))
    furrows.attribute_name = "_FURROW"
    depth = node("ShaderNodeMath", (-920, 900))
    depth.name = "Physique furrows"
    depth.operation = "MULTIPLY"
    depth.inputs[1].default_value = 0
    tree.links.new(furrows.outputs["Fac"], depth.inputs[0])
    shaded = node("ShaderNodeMixRGB", (-120, 400))
    shaded.blend_type = "MULTIPLY"
    shaded.inputs[2].default_value = (0.5, 0.4, 0.36, 1)
    tree.links.new(depth.outputs[0], shaded.inputs[0])
    tree.links.new(faded.outputs[0], shaded.inputs[1])
    tree.links.new(shaded.outputs[0], shader.inputs["Base Color"])


shade_skin_by_fitness()

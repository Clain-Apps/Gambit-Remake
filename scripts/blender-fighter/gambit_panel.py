# The "Gambit" panel in Blender: pick a saved fighter, change their look, and see them in any
# physique and animation. Saved fighters are listed in fighters.json, beside the .blend file.
#
# Everything here is a layer over the game fighter that can be taken off again (undress), so that
# the export is the same whoever was on screen.
import json
import math
import os

import bpy
from mathutils import Euler, Vector

bl_info = {"name": "Gambit fighters", "blender": (5, 0, 0), "category": "3D View"}

COLLECTION = "Game fighter"
FPS = 50
STEPS = (1, 3, 5)

# Label and animation, in the order of the fighter model lab. Idle is where everybody starts.
ACTIONS = (
    ("Idle", "guard"), ("Walking", "walk"), ("Running", "run"), ("Defensive retreat", "back-away"),
    ("Hurt walking", "hurt-walk"), ("Punch", "punch"), ("Kick", "kick"), ("Defending", "cover-up"), ("Block", "block"),
    ("Dodge", "dodge"), ("Recovering", "rest"), ("Taking a hit", "take-hit"), ("Dazed", "hallucinate"),
    ("Knocked out", "knocked-out"), ("Celebrating", "victory"),
    ("Flinching retreat", "flinch"), ("Pre-sick", "feel-sick"), ("Being sick", "be-sick"), ("Exhausted", "exhausted"), ("Hurt", "hurt"),
    ("Rampage roar", "rampage-roar"), ("Portrait stance", "stand"),
)

# Facial expressions, under the heading they are listed by. Each is a face shape of the body's, except the ordinary one.
EXPRESSIONS = (
    ("By spirit, lowest first", (("0 Scared", "scared"), ("1 Worried", "worried"), ("2-3 Neutral", "neutral"),
                                 ("4 Confident", "confident"), ("5 Amped", "amped"))),
    ("In the fight", (("Focus", "focus"), ("Exertion", "exertion"), ("Pain", "pain"), ("Exhausted", "exhausted"),
                      ("Stunned", "stunned"), ("Victory", "victory"))),
    ("Taken over", (("Sick", "sick"), ("Hallucinating", "hallucinating"), ("Rampage", "rampage"))),
)
# What an expression does besides moving: the colour its skin takes, and what is laid over the eyes.
EXPRESSION_TINTS = {"sick": (0.8, 1.02, 0.62), "rampage": (1.3, 0.56, 0.5)}
EXPRESSION_EYES = {"hallucinating": "Eyes.Spiral", "rampage": "Eyes.Red"}

# Colours are None for the colour as painted. Hair and clothes are turned grey first and then
# coloured; skin is only made darker.
SKIN_TONES = {
    "Light": None, "Tan": (0.78, 0.66, 0.55), "Brown": (0.5, 0.36, 0.27), "Dark": (0.27, 0.18, 0.13),
    "Bronze": (0.79, 0.64, 0.54),
}
# Hair with a dye of its own: the tips of the two-coloured styles, the yellow of the leopard crop, and the
# whole of the braided mohawk, the shaggy mullet and the beards.
TIP_COLOURS = {
    "Yellow": (0.56, 0.5, 0.025), "Red": (0.36, 0.008, 0.012), "Blue": (0.02, 0.09, 0.5), "Green": (0.03, 0.32, 0.05),
    "Purple": (0.18, 0.015, 0.33),
    "Auburn": (0.24, 0.048, 0.012), "Dirty blond": (0.32, 0.155, 0.048),
    "Orange": (0.6, 0.13, 0.005), "Blond": (0.65, 0.42, 0.1), "White": (0.7, 0.7, 0.72), "Black": (0.016, 0.011, 0.012),
}
HAIR_COLOURS = {
    "Wine red": None, "Black": (0.12, 0.11, 0.11), "Brown": (1.4, 0.75, 0.35),
    "Blond": (9.0, 6.5, 2.6), "Grey": (4.0, 4.0, 4.2), "Ginger": (5.0, 1.5, 0.3),
}
CLOTH_COLOURS = {
    "As painted": None, "Black": (0.25, 0.25, 0.27), "Red": (3.0, 0.3, 0.25),
    "Blue": (0.35, 0.8, 2.8), "Green": (0.45, 1.8, 0.6), "Sand": (2.8, 2.1, 1.1),
}

# The torn shorts, the mohawk and the hand wraps are the game fighter's own. The rest are built by
# build_looks.py into a collection the export leaves alone.
LOOKS = "Fighter looks"
DYED = ("Spiked mohawk", "Leopard crop", "Side sweep", "Braided mohawk", "Shaggy mullet")
HAIRSTYLES = ("Mohawk", *DYED, "Slicked back", "Top knot", "Dreadlocks", "Shaved")
OWN_SHORTS = "Torn denim"
LEGWEAR = (OWN_SHORTS, "Boxing trunks", "Fight shorts", "Camo shorts", "Gi trousers", "Jeans", "Stitched denim",
           "Nylon cargos", "Slit shorts and tights", "Torn cargos",
           "Ripped jeans", "Cargo joggers", "Stitched joggers")
BEARDS = ("None", "Pointed beard", "Goatee")
# Piercings by what is worn of them.
PIERCINGS = {
    "None": (), "Ear hoops": ("Ear hoops",), "Septum ring": ("Septum ring",),
    "Hoops and septum": ("Ear hoops", "Septum ring"),
}

# What a fighter is made of. Tattoos and scars are the pictures found in their folders.
PARTS = {
    "hair": ("Hair", HAIRSTYLES),
    "hairColour": ("Hair colour", tuple(HAIR_COLOURS)),
    "tipColour": ("Dye colour", tuple(TIP_COLOURS)),
    "facialHair": ("Facial hair", BEARDS),
    "bodyHair": ("Body hair", None),
    "skinTone": ("Skin tone", tuple(SKIN_TONES)),
    "legs": ("Shorts or pants", LEGWEAR),
    "shortsColour": ("Their colour", tuple(CLOTH_COLOURS)),
    "wraps": ("Hands", ("Wrapped", "Maroon wraps", "Tied wraps", "Gloves", "Bandage and rings", "Bare hands")),
    "wrapColour": ("Wrap or glove colour", tuple(CLOTH_COLOURS)),
    "feet": ("Feet", ("Bare", "Ankle wraps", "Sneakers", "Boots", "Work boots", "Low sneakers")),
    "eyes": ("Eyes", ("Dark", "Amber")),
    "tattoo": ("Tattoo", None),
    "scar": ("Scar", None),
    "paint": ("Face paint", None),
    "piercing": ("Piercings", tuple(PIERCINGS)),
}

# Blender keeps only a borrowed reference to the words of a list that changes.
pictures_listed = {}


def beside_file(*parts):
    return os.path.join(bpy.path.abspath("//"), *parts)


def read_fighters():
    path = beside_file("fighters.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def write_fighters(fighters):
    with open(beside_file("fighters.json"), "w", encoding="utf-8", newline="\n") as file:
        json.dump(fighters, file, indent=2)
        file.write("\n")


def list_pictures(folder):
    path = beside_file(folder)
    names = sorted(os.listdir(path)) if os.path.isdir(path) else []
    return ["None"] + [name[:-4] for name in names if name.lower().endswith(".png")]


def part_items(part):
    def items(_scene, _context):
        choices = PARTS[part][1] or list_pictures(part + "s")
        pictures_listed[part] = [(name, name, "") for name in choices]
        return pictures_listed[part]

    return items


def fighter_objects():
    collection = bpy.data.collections.get(COLLECTION)
    return collection.objects if collection else None


def image_named(name):
    return bpy.data.images.get(name) or bpy.data.images.load(
        beside_file("textures", "game", name + ".png"), check_existing=True
    )


# ---------- the removable layer of colours, tattoos and scars


def find_node(material, kind):
    return next(node for node in material.node_tree.nodes if node.type == kind)


def plain_texture(material):
    """Takes our nodes out again and returns the texture that gives the material its colour."""
    tree = material.node_tree
    shader = find_node(material, "BSDF_PRINCIPLED")
    for node in [n for n in tree.nodes if n.name.startswith("Gambit")]:
        tree.nodes.remove(node)
    normals = {
        link.from_node for node in tree.nodes if node.type == "NORMAL_MAP" for link in node.inputs["Color"].links
    }
    texture = tree.nodes.get("Physique skin colour") or next(
        n for n in tree.nodes if n.type == "TEX_IMAGE" and n not in normals
    )
    tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    return texture


def paint(material, colour, grey=False, pictures=(), flush=None):
    tree = material.node_tree
    result = plain_texture(material).outputs["Color"]

    def node(kind, name):
        made = tree.nodes.new(kind)
        made.name = "Gambit " + name
        return made

    def mix(under, over, amount, blend, name):
        made = node("ShaderNodeMix", name)
        made.data_type, made.blend_type, made.clamp_result = "RGBA", blend, False
        tree.links.new(under, made.inputs[6])
        if isinstance(over, tuple):
            made.inputs[7].default_value = (*over, 1)
        else:
            tree.links.new(over, made.inputs[7])
        if amount is None:
            made.inputs[0].default_value = 1
        else:
            tree.links.new(amount, made.inputs[0])
        return made.outputs[2]

    for label, path in pictures:
        picture = node("ShaderNodeTexImage", label)
        picture.image = bpy.data.images.load(path, check_existing=True)
        result = mix(result, picture.outputs["Color"], picture.outputs["Alpha"], "MIX", label + " mix")
    if flush:
        where = node("ShaderNodeAttribute", "face")
        where.attribute_name = "Face flush"
        result = mix(result, flush, where.outputs["Fac"], "MULTIPLY", "flush")
    if colour:
        if grey:
            to_grey = node("ShaderNodeRGBToBW", "grey")
            tree.links.new(result, to_grey.inputs["Color"])
            result = to_grey.outputs["Val"]
        result = mix(result, colour, None, "MULTIPLY", "colour")
    tree.links.new(result, find_node(material, "BSDF_PRINCIPLED").inputs["Base Color"])


def own_material(obj):
    """Hair and wraps share one material in the game file, so each gets a copy to be coloured."""
    name = "Gambit " + obj.name
    material = bpy.data.materials.get(name)
    if material is None:
        material = bpy.data.materials["Gear"].copy()
        material.name = name
    obj.data.materials[0] = material
    return material


def set_relief(fitness):
    material = bpy.data.materials["Skin"]
    texture = find_node(material, "NORMAL_MAP").inputs["Color"].links[0].from_node
    if texture.name == "Physique tone":
        texture.inputs[0].default_value = (fitness - 1) / 4
        return
    is_soft = fitness < 3
    texture.image = image_named("skin_normal_soft" if is_soft else "skin_normal_toned")
    if is_soft:
        texture.image.colorspace_settings.name = "Non-Color"


def set_physique(strength, fitness):
    wanted = f"physique_s{strength}_f{fitness}"
    looks = bpy.data.collections.get(LOOKS)
    for obj in [*fighter_objects(), *(looks.objects if looks else ())]:
        if obj.type == "MESH" and obj.data.shape_keys:
            for key in obj.data.shape_keys.key_blocks[1:]:
                if key.name.startswith("physique_"):
                    key.value = 1 if key.name == wanted else 0
    set_relief(fitness)
    nodes = bpy.data.materials["Skin"].node_tree.nodes
    definition = nodes.get("Physique softness")
    if definition:
        mass = (strength - 1) / 4
        tone = (fitness - 1) / 4

        def interpolate(soft_lean, soft_heavy, toned_lean, toned_heavy):
            soft = soft_lean * (1 - mass) + soft_heavy * mass
            toned = toned_lean * (1 - mass) + toned_heavy * mass
            return soft * (1 - tone) + toned * tone

        # Only a fitter than middling body shows its veins and the sharp edges of its muscles.
        definition_weight = max(0.0, tone - 0.5) * 2 * (0.55 + 0.45 * mass)
        nodes["Physique relief"].inputs["Strength"].default_value = definition_weight
        nodes["Physique furrows"].inputs[1].default_value = 0.8 * definition_weight
        if nodes.get("Physique mask blend"):
            nodes["Physique mask blend"].inputs[0].default_value = definition_weight
        else:
            nodes["Physique soft areas"].attribute_name = "_MISPLACED_PAINT" if definition_weight == 1 else "_SOFTNESS"
        def by_fitness(low, middle, high):
            if fitness < 3:
                return low + (middle - low) * (fitness - 1) / 2
            return middle + (high - middle) * (fitness - 3) / 2

        # How much of the painted muscle is faded out, and how deep the relief stands. The strongest and fittest
        # fades only the paint that does not lie on his own muscles.
        softness = by_fitness(0.86 + 0.14 * mass, 0.8, 0.6 if definition_weight == 1 else 0.15)
        relief = by_fitness(0.14 - 0.065 * mass, 0.22, 0.6)
        roughness = interpolate(0.64, 0.5, 0.58, 0.54)
        find_node(bpy.data.materials["Skin"], "BSDF_PRINCIPLED").inputs["Roughness"].default_value = roughness
        definition.inputs[1].default_value = softness
        find_node(bpy.data.materials["Skin"], "NORMAL_MAP").inputs["Strength"].default_value = relief


def look(name):
    collection = bpy.data.collections.get(LOOKS)
    return collection.objects.get(name) if collection else None


def show(obj, is_shown):
    """Shows or hides a part, and with it the hiding of the skin that the part covers."""
    obj.hide_set(not is_shown)
    obj.hide_render = not is_shown


def hide_skin_under(name, is_worn):
    modifier = fighter_objects()["Body"].modifiers.get("Gambit hides " + name)
    if modifier:
        modifier.show_viewport = modifier.show_render = is_worn


def show_expression(expression):
    """Moves the face into one expression and lays on the eyes that go with it."""
    # the teeth, tongue and beard move with the face they are in
    beards = [look("FacialHair." + name) for name in BEARDS[1:]]
    for worn in (fighter_objects().get("Body"), fighter_objects().get("Mouth"), *beards):
        for key in worn.data.shape_keys.key_blocks if worn else ():
            if key.name.startswith("face_"):
                key.value = 1 if key.name == "face_" + expression else 0
    for name in EXPRESSION_EYES.values():
        eyes = look(name)
        if eyes:
            show(eyes, EXPRESSION_EYES.get(expression) == name)


def paint_skin(scene):
    pictures = []
    for part in ("bodyHair", "tattoo", "scar", "paint"):
        chosen = getattr(scene, "gambit_" + part)
        if chosen not in ("", "None"):
            pictures.append((part, beside_file(part + "s", chosen + ".png")))
    paint(
        bpy.data.materials["Skin"], SKIN_TONES[scene.gambit_skinTone], pictures=pictures,
        flush=EXPRESSION_TINTS.get(scene.gambit_expression),
    )


def dress(scene):
    objects = fighter_objects()
    if objects is None:
        return
    paint_skin(scene)

    for name in HAIRSTYLES:
        obj = objects["Hair"] if name == "Mohawk" else look("Hair." + name)
        if obj:
            if name in DYED:
                tip = obj.data.materials[0].node_tree.nodes["Hair tip"]
                tip.outputs[0].default_value = (*TIP_COLOURS[scene.gambit_tipColour], 1)
            else:
                paint(own_material(obj), HAIR_COLOURS[scene.gambit_hairColour], grey=True)
            show(obj, scene.gambit_hair == name)

    for name in LEGWEAR:
        is_own = name == OWN_SHORTS
        obj = objects["Shorts"] if is_own else look("Legs." + name)
        if obj:
            is_worn = scene.gambit_legs == name
            paint(obj.data.materials[0], CLOTH_COLOURS[scene.gambit_shortsColour], grey=True)
            show(obj, is_worn)
            hide_skin_under("Shorts" if is_own else name, is_worn)

    hands = scene.gambit_wraps
    paint(own_material(objects["Wraps"]), CLOTH_COLOURS[scene.gambit_wrapColour], grey=True)
    show(objects["Wraps"], hands == "Wrapped")
    hide_skin_under("Wraps", hands in ("Wrapped", "Maroon wraps"))
    maroon = look("Hands.Maroon wraps")
    if maroon:
        show(maroon, hands == "Maroon wraps")
    gloves = look("Gloves")
    if gloves:
        paint(gloves.data.materials[0], CLOTH_COLOURS[scene.gambit_wrapColour], grey=True)
        show(gloves, hands == "Gloves")
        hide_skin_under("Gloves", hands == "Gloves")
    for part, is_worn in (("Tied wraps", hands == "Tied wraps"), ("Ankle wraps", scene.gambit_feet == "Ankle wraps")):
        kind = "Hands." if part == "Tied wraps" else "Feet."
        for name in (kind + part, kind + part + " tails"):
            obj = look(name)
            if obj:
                if obj.data.uv_layers:
                    paint(obj.data.materials[0], CLOTH_COLOURS[scene.gambit_wrapColour], grey=True)
                show(obj, is_worn)
        hide_skin_under(part, is_worn)
    for name in ("Sneakers", "Boots", "Work boots", "Low sneakers"):
        obj = look("Feet." + name)
        if obj:
            show(obj, scene.gambit_feet == name)
            hide_skin_under(name, scene.gambit_feet == name)
    for name in BEARDS[1:]:
        beard = look("FacialHair." + name)
        if beard:
            # painted stubble has no dye: it keeps the colours it was painted in
            tip = beard.data.materials[0].node_tree.nodes.get("Hair tip")
            if tip:
                tip.outputs[0].default_value = (*TIP_COLOURS[scene.gambit_tipColour], 1)
            show(beard, scene.gambit_facialHair == name)
    for name in ("Hands.Bandage", "Hands.Rings"):
        obj = look(name)
        if obj:
            show(obj, hands == "Bandage and rings")
    for name in PIERCINGS["Hoops and septum"]:
        obj = look("Piercings." + name)
        if obj:
            show(obj, name in PIERCINGS[scene.gambit_piercing])
    amber = look("Eyes.Hyena")
    if amber:
        show(amber, scene.gambit_eyes == "Amber" and scene.gambit_expression not in EXPRESSION_EYES)
    show_expression(scene.gambit_expression)
    set_physique(scene.gambit_strength, scene.gambit_fitness)


def undress():
    """Puts the game fighter back exactly as the build made them. Run before building or exporting."""
    objects = fighter_objects()
    if objects is None or bpy.data.materials.get("Skin") is None:
        return
    for name in ("Skin", "Shorts"):
        plain_texture(bpy.data.materials[name])
    for name in ("Hair", "Wraps"):
        objects[name].data.materials[0] = bpy.data.materials["Gear"]
    for name in ("Hair", "Wraps", "Shorts"):
        show(objects[name], True)
    show_expression("neutral")
    body = objects["Body"]
    for modifier in body.modifiers:
        if modifier.name.startswith("Gambit hides "):
            modifier.show_viewport = modifier.show_render = False
    looks = bpy.data.collections.get(LOOKS)
    for obj in looks.objects if looks else ():
        show(obj, False)
    for material in [m for m in bpy.data.materials if m.name.startswith("Gambit ")]:
        bpy.data.materials.remove(material)
    set_physique(3, 3)
    rig = objects["FighterRig"]
    if rig.animation_data:
        rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()


# ---------- animations


def show_action(scene, clip):
    rig = fighter_objects()["FighterRig"]
    action = bpy.data.actions["fighter." + clip]
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    data = rig.animation_data_create()
    data.action = action
    data.action_slot = action.slots[0]
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = max(1, round(action.frame_range[1]))
    scene.frame_set(0)
    scene.gambit_action = clip


class GAMBIT_OT_fighter(bpy.types.Operator):
    bl_idname = "gambit.fighter"
    bl_label = "Show fighter"
    bl_description = "Show this saved fighter"
    name: bpy.props.StringProperty()

    def execute(self, context):
        fighter = next(f for f in read_fighters() if f["name"] == self.name)
        scene = context.scene
        for part in PARTS:
            chosen = fighter.get(part) or (PARTS[part][1] or ("None",))[0]
            try:
                setattr(scene, "gambit_" + part, chosen)
            except TypeError:
                self.report({"WARNING"}, f"{self.name}: no {PARTS[part][0].lower()} called {fighter.get(part)}")
        scene.gambit_name = self.name
        dress(scene)
        return {"FINISHED"}


class GAMBIT_OT_save(bpy.types.Operator):
    bl_idname = "gambit.save"
    bl_label = "Save fighter"
    bl_description = "Save the look on screen under this name, replacing a fighter of the same name"

    def execute(self, context):
        scene = context.scene
        name = scene.gambit_name.strip()
        if not name:
            self.report({"ERROR"}, "Type a name first")
            return {"CANCELLED"}
        fighter = {"name": name, **{part: getattr(scene, "gambit_" + part) for part in PARTS}}
        fighters = read_fighters()
        names = [f["name"] for f in fighters]
        if name in names:
            fighters[names.index(name)] = fighter
        else:
            fighters.append(fighter)
        write_fighters(fighters)
        self.report({"INFO"}, f"Saved {name}")
        return {"FINISHED"}


class GAMBIT_OT_physique(bpy.types.Operator):
    bl_idname = "gambit.physique"
    bl_label = "Show physique"
    bl_description = "Show this strength and fitness"
    strength: bpy.props.IntProperty()
    fitness: bpy.props.IntProperty()

    def execute(self, context):
        context.scene.gambit_strength = self.strength
        context.scene.gambit_fitness = self.fitness
        set_physique(self.strength, self.fitness)
        return {"FINISHED"}


class GAMBIT_OT_action(bpy.types.Operator):
    bl_idname = "gambit.action"
    bl_label = "Show animation"
    bl_description = "Play this animation"
    clip: bpy.props.StringProperty()

    def execute(self, context):
        show_action(context.scene, self.clip)
        if not context.screen.is_animation_playing:
            bpy.ops.screen.animation_play()
        return {"FINISHED"}


class GAMBIT_OT_expression(bpy.types.Operator):
    bl_idname = "gambit.expression"
    bl_label = "Show expression"
    bl_description = "Put this expression on the face"
    expression: bpy.props.StringProperty()

    def execute(self, context):
        context.scene.gambit_expression = self.expression
        dress(context.scene)
        return {"FINISHED"}


class GAMBIT_OT_close_up(bpy.types.Operator):
    bl_idname = "gambit.close_up"
    bl_label = "Look at the face"
    bl_description = "Bring this view up close to the face, from the front"

    def execute(self, context):
        rig = fighter_objects()["FighterRig"]
        view = context.space_data.region_3d
        view.view_perspective = "PERSP"
        view.view_location = rig.matrix_world @ rig.pose.bones["mixamorig:Head"].head + Vector((0, 0, 0.08))
        view.view_rotation = Euler((math.radians(90), 0, 0)).to_quaternion()
        view.view_distance = 0.7
        return {"FINISHED"}


class GambitPanel:
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Gambit"

    @classmethod
    def poll(cls, _context):
        return fighter_objects() is not None


class GAMBIT_PT_fighters(GambitPanel, bpy.types.Panel):
    bl_label = "1. Fighter"

    def draw(self, context):
        column = self.layout.column(align=True)
        for fighter in read_fighters():
            name = fighter["name"]
            column.operator("gambit.fighter", text=name, depress=name == context.scene.gambit_name).name = name


class GAMBIT_PT_look(GambitPanel, bpy.types.Panel):
    bl_label = "2. Look"

    def draw(self, context):
        layout = self.layout
        layout.use_property_split = True
        layout.use_property_decorate = False
        for part in PARTS:
            layout.prop(context.scene, "gambit_" + part, text=PARTS[part][0])
        layout.prop(context.scene, "gambit_name", text="Name")
        layout.operator("gambit.save", icon="FILE_TICK")


class GAMBIT_PT_physique(GambitPanel, bpy.types.Panel):
    bl_label = "3. Physique"

    def draw(self, context):
        scene = context.scene
        grid = self.layout.grid_flow(row_major=True, columns=3, even_columns=True, align=True)
        for strength in STEPS:
            for fitness in STEPS:
                chosen = (strength, fitness) == (scene.gambit_strength, scene.gambit_fitness)
                button = grid.operator("gambit.physique", text=f"S{strength} F{fitness}", depress=chosen)
                button.strength, button.fitness = strength, fitness
        self.layout.label(text="S is strength, F is fitness")


class GAMBIT_PT_expressions(GambitPanel, bpy.types.Panel):
    bl_label = "4. Facial expressions"

    def draw(self, context):
        self.layout.operator("gambit.close_up", icon="ZOOM_IN")
        for heading, expressions in EXPRESSIONS:
            self.layout.label(text=heading)
            grid = self.layout.grid_flow(row_major=True, columns=2, even_columns=True, align=True)
            for label, expression in expressions:
                chosen = expression == context.scene.gambit_expression
                grid.operator("gambit.expression", text=label, depress=chosen).expression = expression


class GAMBIT_PT_animation(GambitPanel, bpy.types.Panel):
    bl_label = "5. Animation"

    def draw(self, context):
        is_playing = context.screen.is_animation_playing
        self.layout.operator(
            "screen.animation_play", text="Pause" if is_playing else "Play", icon="PAUSE" if is_playing else "PLAY"
        )
        grid = self.layout.grid_flow(row_major=True, columns=2, even_columns=True, align=True)
        for label, clip in ACTIONS:
            chosen = clip == context.scene.gambit_action
            grid.operator("gambit.action", text=label, depress=chosen).clip = clip


CLASSES = (
    GAMBIT_OT_fighter, GAMBIT_OT_save, GAMBIT_OT_physique, GAMBIT_OT_action,
    GAMBIT_OT_expression, GAMBIT_OT_close_up,
    GAMBIT_PT_fighters, GAMBIT_PT_look, GAMBIT_PT_physique, GAMBIT_PT_expressions, GAMBIT_PT_animation,
)


def redress(scene, _context):
    dress(scene)


def register():
    for part in PARTS:
        setattr(bpy.types.Scene, "gambit_" + part, bpy.props.EnumProperty(items=part_items(part), update=redress))
    bpy.types.Scene.gambit_name = bpy.props.StringProperty()
    bpy.types.Scene.gambit_expression = bpy.props.StringProperty(default="neutral")
    bpy.types.Scene.gambit_strength = bpy.props.IntProperty(default=3)
    bpy.types.Scene.gambit_fitness = bpy.props.IntProperty(default=3)
    bpy.types.Scene.gambit_action = bpy.props.StringProperty(default="guard")
    for cls in CLASSES:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(CLASSES):
        bpy.utils.unregister_class(cls)
    for name in [*PARTS, "name", "expression", "strength", "fitness", "action"]:
        delattr(bpy.types.Scene, "gambit_" + name)

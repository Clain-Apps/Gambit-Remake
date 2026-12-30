# A fingerless glove is the hand's own surface, cut off short of the finger tips and up the wrist, so that it
# moves and grows exactly as the hand under it does. build_looks.py and build_fighting_gloves.py share this.
import types

import bmesh
import numpy as np
from mathutils import Vector

from part_building import BONE, body, head_of, weight_of


def hand_layout(side, finger_cuts, cuff):
    """One hand's wrist, which way its palm faces, and where each finger of the glove is cut. finger_cuts says
    on which bone of each finger and how far along it; cuff is how far up the arm the glove reaches, in metres."""
    wrist = head_of(side + "Hand")
    elbow = head_of(side + "ForeArm")
    up_arm = (elbow - wrist) / np.linalg.norm(elbow - wrist)
    cuts = {}
    for finger, (bone, share) in finger_cuts.items():
        joints = [head_of(f"{side}Hand{finger}{n}") for n in (1, 2, 3)]
        start, end = joints[bone - 1], joints[bone]
        cuts[finger] = (start + (end - start) * share, (end - start) / np.linalg.norm(end - start))
    index, pinky = head_of(side + "HandIndex1"), head_of(side + "HandPinky1")
    palm = np.cross(index - pinky, head_of(side + "HandMiddle1") - wrist)
    palm /= np.linalg.norm(palm)
    if (head_of(side + "HandThumb2") - wrist) @ palm < 0:
        palm = -palm
    return types.SimpleNamespace(side=side, wrist=wrist, up_arm=up_arm, palm=palm, cuts=cuts, cuff=cuff)


def hand_points(hand, basis):
    """Which body points belong to this hand and as much of its wrist as the glove covers."""
    bones = [group.name.removeprefix(BONE) for group in body.vertex_groups]
    mine = weight_of(*[name for name in bones if name.startswith(hand.side + "Hand")], hand.side + "ForeArm")
    return (mine > 0.5) & ((basis - hand.wrist) @ hand.up_arm < hand.cuff + 0.03)


def cut_to_shape(mesh, obj, hands, basis):
    """Keeps the hands and wrists, with a clean edge round each finger and round each wrist."""
    names = {group.index: group.name.removeprefix(BONE) for group in obj.vertex_groups}
    trunk = hand_points(hands[0], basis) | hand_points(hands[1], basis)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[int(i)] for i in np.flatnonzero(~trunk)], context="VERTS")
    weights = bm.verts.layers.deform.active

    def cut(chosen, spot, direction):
        faces = [f for f in bm.faces if any(chosen(v) for v in f.verts)]
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        bmesh.ops.bisect_plane(
            bm, geom=geom, plane_co=Vector(spot), plane_no=Vector(direction), clear_outer=True, dist=1e-5,
        )

    for hand in hands:
        sign = 1 if hand.side == "Left" else -1
        for finger, (spot, direction) in hand.cuts.items():
            prefix = f"{hand.side}Hand{finger}"
            cut(lambda v: sum(w for g, w in v[weights].items() if names.get(g, "").startswith(prefix)) > 0.5,
                spot, direction)
        cut(lambda v: v.co.x * sign > 0, hand.wrist + hand.up_arm * hand.cuff, hand.up_arm)
    # A cut can leave the far end of a finger behind, joined to nothing.
    loose = set(bm.verts)
    islands = []
    while loose:
        island, edge = [], [loose.pop()]
        while edge:
            vert = edge.pop()
            island.append(vert)
            for other in (e.other_vert(vert) for e in vert.link_edges):
                if other in loose:
                    loose.remove(other)
                    edge.append(other)
        islands.append(island)
    islands.sort(key=len, reverse=True)
    bmesh.ops.delete(bm, geom=[v for island in islands[2:] for v in island], context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def skin_inside(hands, basis, margin=0.012):
    """The skin a glove covers, well enough inside its edges that no gap shows. margin is how far below the top
    of the cuff the skin is kept: a face of skin goes with any one of its points, and reaches well past it."""
    hidden = np.zeros(len(basis), bool)
    for hand in hands:
        mine = hand_points(hand, basis) & ((basis - hand.wrist) @ hand.up_arm < hand.cuff - margin)
        for finger, (spot, direction) in hand.cuts.items():
            past = (basis - spot) @ direction
            mine &= (weight_of(*[f"{hand.side}Hand{finger}{n}" for n in (1, 2, 3)]) <= 0.45) | (past < -0.01)
        hidden |= mine
    return hidden

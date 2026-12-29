# Draws in the waist and stomach and gives the chest a man's flat, deep muscles instead of a soft point. make_fighter.py runs this
# after sculpt_muscle.py. It moves the skin it finds, so running it twice on one build shapes it twice.
import numpy as np

# How much narrower the waist is made: this much for the middle fighter, and more or less with each stat.
MIDDLE_WAIST_NARROWING = 0.12
NARROWING_FROM_FITNESS = 0.03  # added at the fittest, taken off at the least fit
NARROWING_FROM_WEAKNESS = 0.03  # added at the weakest, taken off at the strongest
# (height in metres, share of the narrowing there): full at the waist, fading into the ribs and hips.
WAIST_BY_HEIGHT = ((0.80, 0.0), (0.90, 0.25), (0.98, 0.75), (1.06, 1.0), (1.12, 1.0), (1.18, 0.65), (1.25, 0.2), (1.32, 0.0))
# (height, how far forward the chest moves): fullness goes up off the nipple into the upper chest.
CHEST_PROFILE = ((1.22, 0.0), (1.255, -0.001), (1.285, -0.008), (1.31, -0.013), (1.335, -0.007), (1.37, 0.006),
                 (1.40, 0.009), (1.43, 0.006), (1.47, 0.0))
# The bottom edge of each chest muscle, as (distance from the middle, height).
CHEST_EDGE = ((0.012, 1.270), (0.055, 1.262), (0.115, 1.268), (0.165, 1.325))

# Seen from the side the chest leads and the stomach sits behind it: (height, metres the front moves).
STOMACH_DRAWN_IN = ((0.90, 0.0), (0.98, 0.015), (1.04, 0.025), (1.14, 0.025), (1.20, 0.015), (1.27, 0.0))
CHEST_BUILT_OUT = ((1.21, 0.0), (1.27, 0.008), (1.31, 0.013), (1.36, 0.019), (1.42, 0.014), (1.49, 0.0))


def ramp(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def narrow_waist(points, strength, fitness):
    amount = (MIDDLE_WAIST_NARROWING + NARROWING_FROM_FITNESS * (fitness - 3) / 2
              + NARROWING_FROM_WEAKNESS * (3 - strength) / 2)
    x, y, z = points.T
    share = amount * np.interp(z, *zip(*WAIST_BY_HEIGHT)) * ramp(np.abs(x), 0.26, 0.20)
    shaped = points.copy()
    shaped[:, 0] -= x * share
    # From front to back it gives far less, or the man turns thin when seen from the side.
    shaped[:, 1] -= (y + 0.02) * share * 0.35
    return shaped


# The nipples stand on small mounds of their own, which keep a chest looking soft however it is shaped.
def smooth_nipples(mesh, points, amount):
    x, y, z = points.T
    share = amount * ramp(y, -0.03, -0.08) * np.exp(-(((np.abs(x) - 0.092) / 0.035) ** 4) - ((z - 1.298) / 0.028) ** 4)
    edges = np.array([edge.vertices for edge in mesh.edges])
    both_ways = np.concatenate((edges, edges[:, ::-1]))
    neighbours = np.maximum(np.bincount(both_ways[:, 0], minlength=len(points)), 1)[:, None]
    smoothed = points.copy()
    for _ in range(12):
        total = np.zeros_like(smoothed)
        np.add.at(total, both_ways[:, 0], smoothed[both_ways[:, 1]])
        smoothed += share[:, None] * (total / neighbours - smoothed)
    return smoothed


def flatten_chest(points, amount):
    x, y, z = points.T
    across = np.abs(x)
    front = ramp(y, -0.03, -0.08) * ramp(across, 0.20, 0.16)
    forward = np.interp(z, *zip(*CHEST_PROFILE)) * np.exp(-((across - 0.08) / 0.08) ** 4)
    # A squarer outer corner, and the nipple laid flat.
    forward += 0.006 * np.exp(-((across - 0.135) / 0.03) ** 2 - ((z - 1.355) / 0.032) ** 2)
    forward -= 0.005 * np.exp(-((across - 0.094) ** 2 + (z - 1.298) ** 2) / 0.017 ** 2)
    places = np.stack((across, z), axis=1)
    nearest = np.full(len(points), np.inf)
    for first, last in zip(CHEST_EDGE, CHEST_EDGE[1:]):
        first, step = np.array(first), np.array(last) - np.array(first)
        along = np.clip((places - first) @ step / (step @ step), 0, 1)
        nearest = np.minimum(nearest, np.linalg.norm(places - first - along[:, None] * step, axis=1))
    forward -= 0.006 * np.exp(-(nearest / 0.010) ** 2)
    shaped = points.copy()
    shaped[:, 1] -= amount * front * forward
    return shaped


def balance_depth(points, strength, fitness):
    x, y, z = points.T
    across = np.abs(x)
    # An unfit man keeps most of his gut, and the biggest man already has all the chest he needs.
    stomach = 0.4 if fitness == 1 else 1.0
    chest = 0.0 if (strength, fitness) == (5, 5) else 1.0
    shaped = points.copy()
    shaped[:, 1] += stomach * np.interp(z, *zip(*STOMACH_DRAWN_IN)) * ramp(y, 0.0, -0.06) * ramp(across, 0.22, 0.14)
    shaped[:, 1] -= chest * np.interp(z, *zip(*CHEST_BUILT_OUT)) * ramp(y, -0.02, -0.07) * ramp(across, 0.21, 0.13)
    return shaped


def shape_torso(collection):
    builds = {f"physique_s{s}_f{f}": (s, f) for s in (1, 3, 5) for f in (1, 3, 5)}
    for name in ("Body", "Shorts"):
        obj = collection.objects[name]
        for key in obj.data.shape_keys.key_blocks:
            # Faces and other extra shapes sit on the middle fighter's trunk.
            strength, fitness = builds.get(key.name, (3, 3))
            points = np.empty(len(obj.data.vertices) * 3, np.float32)
            key.data.foreach_get("co", points)
            points = narrow_waist(points.reshape(-1, 3).astype(np.float64), strength, fitness)
            if name == "Body" and (strength, fitness) != (5, 5):
                # The biggest man's chest is already shaped by hand, and an unfit one stays softer.
                points = smooth_nipples(obj.data, points, 0.5 if fitness == 1 else 1.0)
                points = flatten_chest(points, 0.5 if fitness == 1 else 1.0)
            points = balance_depth(points, strength, fitness)
            key.data.foreach_set("co", np.asarray(points, np.float32).ravel())
            if key == obj.data.shape_keys.key_blocks[0]:
                obj.data.vertices.foreach_set("co", np.asarray(points, np.float32).ravel())
        obj.data.update()

# Where the black jeans are ripped: what the picture of the cloth cuts away, and where the skin under it has
# to stay.
import math

from part_building import round_leg

# Each rip: which leg, degrees round it (0 in front), height, and half its width and height in metres.
RIPS = (
    ("Left", 4, 0.545, 0.064, 0.034), ("Left", 18, 0.475, 0.030, 0.006), ("Left", -6, 0.700, 0.042, 0.008),
    ("Right", -2, 0.500, 0.058, 0.040), ("Right", 10, 0.590, 0.040, 0.009), ("Right", 30, 0.330, 0.026, 0.005),
)
# Metres round the leg for one degree.
ARC = 0.52 / 360


def torn_open(point):
    """More than nothing inside a rip."""
    side = "Left" if point[0] >= 0 else "Right"
    degrees = math.degrees(round_leg(point))
    return max(
        1 - math.hypot((degrees - middle) * ARC / wide, (point[2] - height) / tall)
        for leg, middle, height, wide, tall in RIPS if leg == side
    )

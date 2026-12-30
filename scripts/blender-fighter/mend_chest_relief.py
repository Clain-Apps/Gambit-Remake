# Mends the two relief pictures of the skin. Where a bake's rays missed the chest they were left flat, and
# the outline of that blank patch showed on the skin as a line across the pecs. The patch is filled in
# smoothly from the relief round it. Run in "Gambit fighters.blend" after bake_textures.py; a second run
# finds nothing left to mend.
import bpy
import numpy as np

# The part of the skin picture the chest is on: from and to, up the picture and across it.
UP, ACROSS = (0.66, 0.90), (0.20, 0.57)
FLAT = np.array((128, 128, 255)) / 255


def grown(chosen, steps):
    for _ in range(steps):
        chosen = chosen | np.roll(chosen, 1, 0) | np.roll(chosen, -1, 0) | np.roll(chosen, 1, 1) | np.roll(chosen, -1, 1)
    return chosen


def mend(name):
    image = bpy.data.images[name]
    width, height = image.size
    pixels = np.empty(width * height * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(height, width, 4)
    chest = pixels[int(height * UP[0]):int(height * UP[1]), int(width * ACROSS[0]):int(width * ACROSS[1]), :3]

    flat = (np.abs(chest - FLAT) < 0.003).all(-1)
    # only broad patches: a single flat pixel is a fair answer of the bake
    broad = flat.copy()
    for _ in range(3):
        broad &= np.roll(broad, 1, 0) & np.roll(broad, -1, 0) & np.roll(broad, 1, 1) & np.roll(broad, -1, 1)
    hole = grown(broad, 6)
    if hole.sum() < 2000:
        return 0

    # start from a straight run between the two rims above and below, then even it out
    rows = np.arange(chest.shape[0])
    for column in np.flatnonzero(hole.any(0)):
        missing = hole[:, column]
        for channel in range(3):
            chest[missing, column, channel] = np.interp(rows[missing], rows[~missing], chest[~missing, column, channel])
    for _ in range(1500):
        even = (np.roll(chest, 1, 0) + np.roll(chest, -1, 0) + np.roll(chest, 1, 1) + np.roll(chest, -1, 1)) / 4
        chest[hole] = even[hole]

    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw = bpy.path.abspath(f"//textures/game/{name}.png")
    image.file_format = "PNG"
    image.save()
    image.pack()
    return int(hole.sum())


result = {name: mend(name) for name in ("skin_normal_toned", "skin_normal_soft")}

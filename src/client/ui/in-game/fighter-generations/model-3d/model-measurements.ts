import type { Strike } from "../../fight-arena/read-fight-at";

// Where things are on the 3D fighter, in standing heights.

// How far apart two fighters stand when the fist or foot meets the jaw, from fighter-manifest.json.
export const modelContactDistances: Record<Strike["move"], number> = {
  punch: 0.63,
  uppercut: 0.44,
  kick: 0.83,
};

// The face of somebody standing, forwards from the feet and up.
export const modelFace = { across: 0.08, up: 0.85 };

// What a picture of them covers, with y growing downwards. It has to hold a kick, raised arms and a
// body lying down, facing either way.
export const modelPictureArea = { left: -1.1, top: -1.45, width: 2.2, height: 1.6 };

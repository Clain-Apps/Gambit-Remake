import type { FighterLook } from "@/shared-types/game/fighter-look";

// For trying things out on the dev pages: bodies from one end to the other, and every piece at least once.
export const sampleLooks: Record<string, FighterLook> = {
  Weak: {
    generation: "layered",
    body: "strength-1-fitness-1",
    face: "veteran",
    hair: "shaved",
    shorts: "muay-thai",
    wraps: "mismatched",
    character: "jessy",
  },
  Wiry: {
    generation: "layered",
    body: "strength-1-fitness-5",
    face: "young",
    hair: "pink-mohawk",
    shorts: "cargo",
    wraps: "black",
    character: "brawler",
  },
  Average: {
    generation: "layered",
    body: "strength-3-fitness-3",
    face: "young",
    hair: "shaved",
    shorts: "fitted",
    wraps: "none",
    character: "moth",
  },
  Heavy: {
    generation: "layered",
    body: "strength-5-fitness-1",
    face: "veteran",
    hair: "pink-mohawk",
    shorts: "sports",
    wraps: "mismatched",
    character: "hyena",
  },
  Strong: {
    generation: "layered",
    body: "strength-5-fitness-5",
    face: "young",
    hair: "pink-mohawk",
    shorts: "muay-thai",
    wraps: "black",
    character: "andre",
  },
};

// What a fighter looks like, in pieces that go together in any combination. The server deals them, and
// the client has pictures for each name.
export const fighterFaces = ["young", "veteran"] as const;
export const hairstyles = ["shaved", "pink-mohawk"] as const;
export const shortsStyles = ["fitted", "sports", "cargo", "muay-thai"] as const;
export const handWraps = ["none", "mismatched", "black"] as const;

// Every way fighters have been drawn from the original Gambit onwards, oldest first. A new one goes at the
// end, which makes it the latest. A fighter keeps theirs for the whole game.
export const fighterGenerations = [
  "original-game",
  "stick-figure",
  "painted-men",
  "ash",
  "rook",
  "bald-man",
  "layered",
  // The 3D fighter as it first was. Each rework of the 3D model keeps the one before it here.
  "blender-model-1",
  "blender-model-2",
  "blender-model-3",
  "blender-model",
] as const;
export type FighterGeneration = (typeof fighterGenerations)[number];

// The fighters saved in the Blender file, each with a model of their own in public/fighter-model/fighters.
export const blenderFighters = [
  "jessy",
  "bruce",
  "sunny",
  "hyena",
  "moth",
  "scum",
  "brawler",
  "feral",
  "jayshon",
  "feng",
  "hwey",
  "steve",
  "centipede",
  "jace",
  "andre",
  // Not dressed by the Gambit panel: a finished model with a skeleton of their own, made by build_finished_model.py.
  "blaze",
] as const;
export type BlenderFighter = (typeof blenderFighters)[number];

// What the host chooses for a game: only the latest way of drawing fighters, or all of them at once.
export const fighterModelChoices = ["latest", "legacy"] as const;
export type FighterModelChoice = (typeof fighterModelChoices)[number];

// From the least to the most.
export type PhysiqueStep = 1 | 2 | 3 | 4 | 5;
export type FighterBody = `strength-${PhysiqueStep}-fitness-${PhysiqueStep}`;

export type FighterLook = {
  // The other pieces below only dress the layered generation. Every generation follows the body.
  generation: FighterGeneration;
  // Follows from strength and fitness, so training or an injury for good can change it. The rest stays
  // the same for the whole game, so that everybody recognises the fighter.
  body: FighterBody;
  face: (typeof fighterFaces)[number];
  hair: (typeof hairstyles)[number];
  shorts: (typeof shortsStyles)[number];
  wraps: (typeof handWraps)[number];
  // Which Blender fighter they are when drawn by the latest generation.
  character: BlenderFighter;
};

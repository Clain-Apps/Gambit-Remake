// What a fighter looks like, in pieces that go together in any combination. The server deals them, and
// the client has pictures for each name.
export const fighterFaces = ["young", "veteran"] as const;
export const hairstyles = ["shaved", "pink-mohawk"] as const;
export const shortsStyles = ["fitted", "sports", "cargo", "muay-thai"] as const;
export const handWraps = ["none", "mismatched", "black"] as const;

// From the least to the most.
export type PhysiqueStep = 1 | 2 | 3 | 4 | 5;
export type FighterBody = `strength-${PhysiqueStep}-fitness-${PhysiqueStep}`;

export type FighterLook = {
  // Follows from strength and fitness, so training or an injury for good can change it. The rest stays
  // the same for the whole game, so that everybody recognises the fighter.
  body: FighterBody;
  face: (typeof fighterFaces)[number];
  hair: (typeof hairstyles)[number];
  shorts: (typeof shortsStyles)[number];
  wraps: (typeof handWraps)[number];
};

// The faces in the game, one pool for each kind of person. The server hands them out, and the client
// has a picture for each name.
//
// A fighter's is also their body in the arena, so there are only as many as have been painted.
// Ash is an experiment: only the labs show him, because no physique has his body yet.
export const fighterPortraits = [
  "fighter-teal",
  "fighter-topknot",
  "fighter-curls",
  "fighter-copper",
  "fighter-violet",
  "fighter-ash",
] as const;

export const professionalPortraits = [
  "bodyguard",
  "coach",
  "detective",
  "enforcer",
  "lawyer",
  "medic",
  "pharmacist",
  "promoter",
  "scout",
  "trainer",
] as const;

export const managerPortraits = [
  "manager-01",
  "manager-02",
  "manager-03",
  "manager-04",
  "manager-05",
  "manager-06",
  "manager-07",
  "manager-08",
] as const;

export type FighterPortrait = (typeof fighterPortraits)[number];
export type ProfessionalPortrait = (typeof professionalPortraits)[number];
export type ManagerPortrait = (typeof managerPortraits)[number];
export type PortraitName = FighterPortrait | ProfessionalPortrait | ManagerPortrait;

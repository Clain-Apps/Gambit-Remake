// The faces in the game, one pool for each kind of person. The server hands them out, and the client
// has a picture for each name.
//
// Each of these fighters was painted with one body, which is part of who they are.
export const oneBodyPortraits = [
  "fighter-teal",
  "fighter-topknot",
  "fighter-curls",
  "fighter-copper",
  "fighter-violet",
  "fighter-ash",
] as const;

// These are only a head. It goes on any of the 25 bodies, whichever suits their strength and fitness.
export const anyBodyPortraits = ["fighter-rook"] as const;

export const fighterPortraits = [...oneBodyPortraits, ...anyBodyPortraits] as const;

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

export type OneBodyPortrait = (typeof oneBodyPortraits)[number];
export type AnyBodyPortrait = (typeof anyBodyPortraits)[number];
export type FighterPortrait = (typeof fighterPortraits)[number];
export type ProfessionalPortrait = (typeof professionalPortraits)[number];
export type ManagerPortrait = (typeof managerPortraits)[number];
export type PortraitName = FighterPortrait | ProfessionalPortrait | ManagerPortrait;

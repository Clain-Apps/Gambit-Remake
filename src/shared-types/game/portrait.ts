// The faces in the game, one pool for each kind of person. The server deals them out, and the client
// has a picture for each name.
export const fighterPortraits = [
  "fighter-01",
  "fighter-02",
  "fighter-03",
  "fighter-04",
  "fighter-05",
  "fighter-06",
  "fighter-07",
  "fighter-08",
  "fighter-09",
  "fighter-10",
  "fighter-11",
  "fighter-12",
  "fighter-13",
  "fighter-14",
  "fighter-15",
  "fighter-16",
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

export const managerPortraits = ["manager-01", "manager-02", "manager-03", "manager-04"] as const;

export type FighterPortrait = (typeof fighterPortraits)[number];
export type ProfessionalPortrait = (typeof professionalPortraits)[number];
export type ManagerPortrait = (typeof managerPortraits)[number];
export type PortraitName = FighterPortrait | ProfessionalPortrait | ManagerPortrait;

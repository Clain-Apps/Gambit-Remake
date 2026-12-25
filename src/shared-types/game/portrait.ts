// The faces in the game, one pool for each kind of person. The server hands them out, and the client
// has a picture for each name.
//
// A fighter's is also their body in the arena. For now they are all the same man, and each of these is
// one physique he has been painted with.
export const fighterPortraits = [
  "fighter-thin-and-soft",
  "fighter-thin-and-lean",
  "fighter-average",
  "fighter-big-and-soft",
  "fighter-big-and-lean",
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

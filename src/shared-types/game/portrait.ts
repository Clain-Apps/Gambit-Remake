import type { FighterLook } from "./fighter-look";

// The faces in the game, one pool for each kind of person. The server hands them out, and the client
// has a picture for each name. Fighters are put together from pieces instead: see fighter-look.ts.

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

export type ProfessionalPortrait = (typeof professionalPortraits)[number];
export type ManagerPortrait = (typeof managerPortraits)[number];
export type PortraitName = ProfessionalPortrait | ManagerPortrait;

// How to show anybody at all.
export type AnyPortrait = PortraitName | FighterLook;

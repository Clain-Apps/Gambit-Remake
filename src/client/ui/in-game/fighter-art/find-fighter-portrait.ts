import { fighterPortraits, type FighterPortrait } from "@/shared-types/game/portrait";

// Never change this order: it decides who somebody without a dealt portrait looks like.
const portraitsByNumber: readonly FighterPortrait[] = [
  "fighter-teal",
  "fighter-topknot",
  "fighter-curls",
  "fighter-copper",
  "fighter-violet",
];

// Which painted man a fighter is, in the office and in the arena alike. The server deals everybody a
// portrait. Where there is none, as in the fight lab, the id decides, so it is always the same man.
export function findFighterPortrait(
  fighterId: string,
  dealtPortrait: string | null | undefined,
): FighterPortrait {
  if (isFighterPortrait(dealtPortrait)) return dealtPortrait;
  let number = 0;
  for (const character of fighterId) number = (number * 31 + character.charCodeAt(0)) >>> 0;
  return portraitsByNumber[number % portraitsByNumber.length];
}

export function isFighterPortrait(
  portrait: string | null | undefined,
): portrait is FighterPortrait {
  return fighterPortraits.some((fighterPortrait) => fighterPortrait === portrait);
}

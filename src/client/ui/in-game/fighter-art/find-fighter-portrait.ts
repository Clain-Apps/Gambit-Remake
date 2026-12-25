import { fighterPortraits, type FighterPortrait } from "@/shared-types/game/portrait";

// Which painted physique a fighter has, in the office and in the arena alike. The server gives everybody
// a portrait. Where there is none, the id decides, so it is always the same one.
export function findFighterPortrait(
  fighterId: string,
  dealtPortrait: string | null | undefined,
): FighterPortrait {
  if (isFighterPortrait(dealtPortrait)) return dealtPortrait;
  let number = 0;
  for (const character of fighterId) number = (number * 31 + character.charCodeAt(0)) >>> 0;
  return fighterPortraits[number % fighterPortraits.length];
}

export function isFighterPortrait(
  portrait: string | null | undefined,
): portrait is FighterPortrait {
  return fighterPortraits.some((fighterPortrait) => fighterPortrait === portrait);
}

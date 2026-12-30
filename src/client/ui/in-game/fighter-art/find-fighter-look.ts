import {
  blenderFighters,
  fighterFaces,
  hairstyles,
  handWraps,
  shortsStyles,
  type FighterLook,
} from "@/shared-types/game/fighter-look";

// The server gives every fighter a look. Where there is none, the id decides, so it is always the same.
export function findFighterLook(
  fighterId: string,
  dealtLook: FighterLook | null | undefined,
): FighterLook {
  if (dealtLook) return dealtLook;
  let number = 0;
  for (const character of fighterId) number = (number * 31 + character.charCodeAt(0)) >>> 0;

  function pick<Item>(items: readonly Item[]): Item {
    // Shuffles the digits, so that ids that are nearly the same do not give looks that are.
    number = Math.imul(number ^ (number >>> 15), 2654435761) >>> 0;
    return items[(number >>> 8) % items.length];
  }

  return {
    generation: "layered",
    body: "strength-3-fitness-3",
    face: pick(fighterFaces),
    hair: pick(hairstyles),
    shorts: pick(shortsStyles),
    wraps: pick(handWraps),
    character: pick(blenderFighters),
  };
}

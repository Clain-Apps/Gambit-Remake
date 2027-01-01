import type { Fighter } from "../game-state";
import { namesByFighterLook } from "./names";

// A fighter drawn as a saved Blender fighter is called after that look. The other ways of drawing them
// show men of no particular look, so those keep the name they were given.
export function nameFightersForTheirLooks(fighters: Fighter[], takenNames: string[]): void {
  const usedNames = new Set(takenNames);
  for (const fighter of fighters) {
    if (fighter.portrait.generation !== "blender-model") continue;
    const name = namesByFighterLook[fighter.portrait.character].find(
      (lookName) => !usedNames.has(lookName),
    );
    if (name === undefined) continue;
    fighter.name = name;
    usedNames.add(name);
  }
}

import {
  chooseTemperExpression,
  type ShownExpression,
} from "@/client/ui/in-game/fighter-art/fighter-expressions";
import type { VisibleCondition } from "@/client/ui/in-game/fighter-art/picture-fighter";
import { lowEnergy, type FighterAtTime } from "./read-fight-at";

// Sweat starts to show here, and is all there once energy is low.
const firstSweatEnergy = 0.5;
const painfulStamina = 0.25;

// How a fighter looks at one moment, apart from their pose.
export function readVisibleCondition(fighterAtTime: FighterAtTime): VisibleCondition {
  const { energy, isBruised, fighter } = fighterAtTime;
  const sweatFromFighting = (firstSweatEnergy - energy) / (firstSweatEnergy - lowEnergy);
  return {
    ...chooseExpression(fighterAtTime),
    sweat: Math.min(1, Math.max(fighter.sweatFromTraining, sweatFromFighting)),
    isBruised: isBruised || fighter.wasHurtInTraining,
    wasAssaulted: fighter.wasAssaulted,
  };
}

// Whatever is most the matter with them, and otherwise their spirit.
function chooseExpression({ pose, mood, energy, stamina, spirit }: FighterAtTime): ShownExpression {
  if (pose === "victorious") return { expression: "victory" };
  // The face with the mouth hanging open, for retching.
  if (pose === "being-sick") return { expression: "exhausted" };
  if (mood === "hallucinating") return { expression: "stunned" };
  if (mood === "rampaging") return { expression: "exertion" };
  if (energy < lowEnergy) return { expression: "exhausted" };
  if (stamina < painfulStamina) return { expression: "pain" };
  return chooseTemperExpression(spirit);
}

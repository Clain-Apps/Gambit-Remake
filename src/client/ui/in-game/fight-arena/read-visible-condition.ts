import {
  chooseTemperExpression,
  type FighterExpression,
} from "@/client/ui/in-game/fighter-art/fighter-expressions";
import type { VisibleCondition } from "@/client/ui/in-game/fighter-art/picture-fighter";
import { lowEnergy, type FighterAtTime } from "./read-fight-at";

// Sweat starts to show here, and is all there once energy is low.
const firstSweatEnergy = 0.5;
const painfulStamina = 0.25;

// How a fighter looks at one moment, apart from their pose.
export function readVisibleCondition(fighterAtTime: FighterAtTime): VisibleCondition {
  const { energy, isBruised, isHurtInFight, fighter } = fighterAtTime;
  const sweatFromFighting = (firstSweatEnergy - energy) / (firstSweatEnergy - lowEnergy);
  return {
    expression: chooseExpression(fighterAtTime),
    sweat: Math.min(1, Math.max(fighter.sweatFromTraining, sweatFromFighting)),
    isBruised: isBruised || isHurtInFight || fighter.wasHurtInTraining,
    wasAssaulted: fighter.wasAssaulted,
  };
}

// Whatever is most the matter with them, and otherwise their spirit.
function chooseExpression(fighterAtTime: FighterAtTime): FighterExpression {
  const { pose, mood, energy, stamina, spirit, strike } = fighterAtTime;
  if (pose === "knocked-out") return "knocked-out";
  if (pose === "victorious") return "victory";
  // These stay until they pass, whatever else happens.
  if (mood === "rampaging") return "rampage";
  if (mood === "hallucinating") return "hallucinating";
  if (pose === "feeling-sick" || pose === "being-sick") return "sick";
  if (pose === "stunned") return "stunned";
  if (pose === "taking-hit" || pose === "flinching") return "pain";
  if (strike !== null || pose === "punch-wind-up" || pose === "kick-wind-up") return "exertion";
  if (energy < lowEnergy) return "exhausted";
  if (stamina < painfulStamina) return "pain";
  return chooseTemperExpression(spirit);
}

import { weeksScheduledAhead } from "@/shared-game-rules/fight-sizes";
import type { GameState, UpcomingFight } from "../game-state";
import { bookFighters } from "./book-fighters";
import { chooseFightSize } from "./plan-battle-royales";

// Moves the fight that was scheduled for this week off the schedule, and keeps the schedule full.
export function startThisWeeksFight(gameState: GameState): void {
  addFightsToSchedule(gameState);
  replaceDeadFighters(gameState);
  const [thisWeeksFight, ...laterFights] = gameState.upcomingFights;
  gameState.weekFighters = thisWeeksFight.fighters;
  gameState.upcomingFights = laterFights;
}

function addFightsToSchedule(gameState: GameState): void {
  const { weekNumber, fighters, weekFighters, upcomingFights } = gameState;
  const lastWeekToSchedule = weekNumber + weeksScheduledAhead;
  for (let week = weekNumber + upcomingFights.length; week <= lastWeekToSchedule; week += 1) {
    const fightersTheWeekBefore = upcomingFights.at(-1)?.fighters ?? weekFighters;
    const fighterCount = chooseFightSize(
      week,
      upcomingFights.at(-1)?.fighterCount ?? weekFighters.length,
    );
    upcomingFights.push({
      weekNumber: week,
      fighterCount,
      fighters: bookFighters({ fighters, resting: fightersTheWeekBefore, fighterCount }),
    });
  }
}

function replaceDeadFighters({ fighters, weekFighters, upcomingFights }: GameState): void {
  upcomingFights.forEach((fight: UpcomingFight, index) => {
    const fightersTheWeekBefore = upcomingFights[index - 1]?.fighters ?? weekFighters;
    const fightersTheWeekAfter = upcomingFights[index + 1]?.fighters ?? [];
    fight.fighters = bookFighters({
      fighters,
      alreadyBooked: fight.fighters.filter(({ isDead }) => !isDead),
      resting: [...fightersTheWeekBefore, ...fightersTheWeekAfter],
      fighterCount: fight.fighterCount,
    });
  });
}

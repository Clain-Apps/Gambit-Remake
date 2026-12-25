import { weeksOfRestAfterFight, weeksScheduledAhead } from "@/shared-game-rules/fight-sizes";
import type { Fighter, GameState } from "../game-state";
import { bookFighters } from "./book-fighters";
import { chooseFightSize } from "./plan-battle-royales";

// Moves the fight that was scheduled for this week off the schedule, and keeps the schedule full.
export function startThisWeeksFight(gameState: GameState): void {
  addFightsToSchedule(gameState);
  replaceDeadFighters(gameState);
  const [thisWeeksFight, ...laterFights] = gameState.upcomingFights;
  gameState.lastWeekFighters = gameState.weekFighters;
  gameState.weekFighters = thisWeeksFight.fighters;
  gameState.upcomingFights = laterFights;
}

function addFightsToSchedule(gameState: GameState): void {
  const { weekNumber, fighters, weekFighters, upcomingFights } = gameState;
  const lastWeekToSchedule = weekNumber + weeksScheduledAhead;
  for (let week = weekNumber + upcomingFights.length; week <= lastWeekToSchedule; week += 1) {
    const fighterCount = chooseFightSize(
      week,
      upcomingFights.at(-1)?.fighterCount ?? weekFighters.length,
    );
    upcomingFights.push({
      weekNumber: week,
      fighterCount,
      fighters: bookFighters({
        fighters,
        resting: listRestingFighters(gameState, upcomingFights.length),
        fighterCount,
      }),
    });
  }
}

function replaceDeadFighters(gameState: GameState): void {
  gameState.upcomingFights.forEach((fight, index) => {
    fight.fighters = bookFighters({
      fighters: gameState.fighters,
      alreadyBooked: fight.fighters.filter(({ isDead }) => !isDead),
      resting: listRestingFighters(gameState, index),
      fighterCount: fight.fighterCount,
    });
  });
}

// Whoever fights too shortly before or after this place on the schedule. It still starts with this
// week's fight here, and before that come the fights of the last two weeks.
function listRestingFighters(
  { lastWeekFighters, weekFighters, upcomingFights }: GameState,
  scheduleIndex: number,
): Fighter[] {
  const everyWeek = [
    lastWeekFighters,
    weekFighters,
    ...upcomingFights.map(({ fighters }) => fighters),
  ];
  const week = scheduleIndex + 2;
  return everyWeek
    .filter(
      (_, otherWeek) => otherWeek !== week && Math.abs(otherWeek - week) <= weeksOfRestAfterFight,
    )
    .flat();
}

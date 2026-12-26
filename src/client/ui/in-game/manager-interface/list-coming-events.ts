import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { weeksUntilVictoryIsDecided } from "@/shared-game-rules/long-jobs";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";

export type ComingEvent = { id: string; weekNumber: number; description: string };

// Everything besides the fights that this player knows the week of, for the schedule.
export function listComingEvents({
  playerId,
  weekNumber,
  office,
  announcedVictoryAttempts,
}: PlayerGameView): ComingEvent[] {
  function nameRival(managerId: string): string {
    return office.rivals.find(({ id }) => id === managerId)?.name ?? "a rival";
  }

  // Ordered this week, and not announced to the others yet.
  const ownNewAttempts = office.orders.filter(
    ({ abilityName, isResolved }) => abilityName.endsWith("-victory") && !isResolved,
  );

  return [
    ...ownNewAttempts.map(({ id, abilityName }) => ({
      id,
      weekNumber: weekNumber + weeksUntilVictoryIsDecided,
      description: `Your ${abilityDefinitions[abilityName].label} is decided`,
    })),
    ...announcedVictoryAttempts.map(({ id, kind, manager, decisionWeek }) => {
      const { label } = abilityDefinitions[`${kind}-victory` satisfies AbilityName];
      const owner = manager.id === playerId ? "Your" : `${manager.name}'s`;
      return { id, weekNumber: decisionWeek, description: `${owner} ${label} is decided` };
    }),
    ...office.lawsuits.map(({ id, prosecutorId, accusedId, trialWeek }) => ({
      id,
      weekNumber: trialWeek,
      description:
        prosecutorId === playerId
          ? `Trial: you against ${nameRival(accusedId)}`
          : `Trial: ${nameRival(prosecutorId)} against you`,
    })),
    ...office.employees.flatMap(({ id, name, job }) => {
      if (job === null || job.order.abilityName === "prosecute-manager") return [];
      const { abilityName, targetName } = job.order;
      const descriptions: Partial<Record<AbilityName, string>> = {
        "do-surveillance": `${name} stops following ${targetName}`,
        "murder-fighter": `${name} has dealt with ${targetName} by now`,
        "sell-drugs": `${name} is back with the drug money by now`,
      };
      const description = descriptions[abilityName];
      return description === undefined ? [] : [{ id, weekNumber: job.lastWeek, description }];
    }),
  ];
}

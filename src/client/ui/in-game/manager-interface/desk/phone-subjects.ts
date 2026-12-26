import { loanRules } from "@/shared-game-rules/loan-rules";
import type { ActivityEntry } from "@/shared-types/game/activity";
import type { ManagerOffice } from "@/shared-types/game/manager-office";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";

const maximumUrgentSubjects = 2;

export type WhatThePhoneNeeds = Pick<PlayerGameView, "weekNumber" | "announcedVictoryAttempts"> & {
  office: Pick<
    ManagerOffice,
    "activity" | "fighters" | "lawsuits" | "loan" | "orders" | "personalOffers"
  >;
};

export type PhoneSubjects = {
  urgent: ActivityEntry[];
  // Urgent ones that there was no room for.
  hiddenUrgentCount: number;
  ordinary: ActivityEntry[];
};

// What fits on the phone's screen, newest first. An alert the server sent stays on top while it is
// still true, and falls back among the rest once it is dealt with or over.
export function pickPhoneSubjects(
  gameView: WhatThePhoneNeeds,
  numberOfLines: number,
): PhoneSubjects {
  const newestFirst = keepNewestOfEachEvent(gameView.office.activity.toReversed());
  const urgent = newestFirst.filter((entry) => isStillUrgent(entry, gameView));
  const hiddenUrgentCount = Math.max(0, urgent.length - maximumUrgentSubjects);
  const linesTaken =
    Math.min(urgent.length, maximumUrgentSubjects) + (hiddenUrgentCount > 0 ? 1 : 0);

  return {
    urgent: urgent.slice(0, maximumUrgentSubjects),
    hiddenUrgentCount,
    ordinary: newestFirst
      .filter((entry) => !urgent.includes(entry))
      .slice(0, numberOfLines - linesTaken),
  };
}

// Everything on the phone, with the same urgent ones on top.
export function listPhoneHistory(
  gameView: WhatThePhoneNeeds,
): { entry: ActivityEntry; isUrgent: boolean }[] {
  const newestFirst = gameView.office.activity.toReversed();
  const urgent = keepNewestOfEachEvent(newestFirst).filter((entry) =>
    isStillUrgent(entry, gameView),
  );
  const ordinary = newestFirst.filter((entry) => !urgent.includes(entry));
  return [
    ...urgent.map((entry) => ({ entry, isUrgent: true })),
    ...ordinary.map((entry) => ({ entry, isUrgent: false })),
  ];
}

function keepNewestOfEachEvent(newestFirst: ActivityEntry[]): ActivityEntry[] {
  const seenEvents = new Set<string>();
  return newestFirst.filter((entry) => {
    const event = describeEvent(entry);
    if (seenEvents.has(event)) return false;
    seenEvents.add(event);
    return true;
  });
}

// Entries with the same description are about the same thing. Every movement of money is its own.
function describeEvent({ id, weekNumber, subject, moneyChange, alert, people }: ActivityEntry) {
  if (alert === "lender-threat") return alert;
  if (alert !== undefined) return `${alert} ${people[0]?.id}`;
  return moneyChange === undefined ? `${weekNumber} ${subject}` : `money ${id}`;
}

function isStillUrgent(
  { alert, people, weekNumber: weekReceived }: ActivityEntry,
  { office, weekNumber, announcedVictoryAttempts }: WhatThePhoneNeeds,
): boolean {
  const personId = people[0]?.id;
  switch (alert) {
    case undefined:
      return false;
    case "lender-threat": {
      const { loan } = office;
      return (
        loan !== null &&
        loan.debt > 0 &&
        loan.weeksOverdue > 0 &&
        loan.paidBackThisWeek < loanRules.minimumWeeklyPayment
      );
    }
    case "lawsuit":
      return office.lawsuits.some(({ prosecutorId }) => prosecutorId === personId);
    case "victory-attempt":
      return announcedVictoryAttempts.some(({ manager }) => manager.id === personId);
    case "personal-offer":
      return office.personalOffers.some(({ id }) => id === personId);
    // It came in after the last chance to send a guard, so it is about the week after.
    case "being-followed": {
      const isStillYours = office.fighters.some(
        ({ id, isYours, isDead }) => id === personId && isYours && !isDead,
      );
      const isGuarded = office.orders.some(
        ({ abilityName, targetId }) => abilityName === "guard-fighter" && targetId === personId,
      );
      return weekNumber <= weekReceived + 1 && isStillYours && !isGuarded;
    }
    case "contract-ending": {
      const contract = office.fighters.find(
        ({ id, isYours }) => isYours && id === personId,
      )?.contract;
      const hasNewOffer = office.orders.some(
        ({ abilityName, targetId }) => abilityName === "offer-contract" && targetId === personId,
      );
      return contract?.weeksRemaining === 0 && !hasNewOffer;
    }
  }
}

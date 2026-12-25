import { loanRules } from "@/shared-game-rules/loan-rules";
import type { ActivityEntry } from "@/shared-types/game/activity";
import type { ManagerOffice } from "@/shared-types/game/manager-office";

const maximumUrgentSubjects = 2;

type WhatThePhoneNeeds = Pick<
  ManagerOffice,
  "activity" | "employees" | "fighters" | "lawsuits" | "loan" | "orders"
>;

export type PhoneSubjects = {
  urgent: ActivityEntry[];
  // Urgent ones that there was no room for.
  hiddenUrgentCount: number;
  ordinary: ActivityEntry[];
};

// What fits on the phone's screen, newest first. An alert the server sent stays on top while it is
// still true, and falls back among the rest once it is dealt with or over.
export function pickPhoneSubjects(office: WhatThePhoneNeeds, numberOfLines: number): PhoneSubjects {
  const newestFirst = keepNewestOfEachEvent(office.activity.toReversed());
  const urgent = newestFirst.filter((entry) => isStillUrgent(entry, office));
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
  office: WhatThePhoneNeeds,
): { entry: ActivityEntry; isUrgent: boolean }[] {
  const newestFirst = office.activity.toReversed();
  const urgent = keepNewestOfEachEvent(newestFirst).filter((entry) => isStillUrgent(entry, office));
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
  if (alert === "contract-ending" || alert === "lawsuit") return `${alert} ${people[0]?.id}`;
  return moneyChange === undefined ? `${weekNumber} ${subject}` : `money ${id}`;
}

function isStillUrgent({ alert, people }: ActivityEntry, office: WhatThePhoneNeeds): boolean {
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
      return office.lawsuits.some(({ prosecutorId }) => prosecutorId === people[0]?.id);
    case "contract-ending": {
      const personId = people[0]?.id;
      const contract = [
        ...office.employees,
        ...office.fighters.filter(({ isYours }) => isYours),
      ].find(({ id }) => id === personId)?.contract;
      const hasNewOffer = office.orders.some(
        ({ abilityName, targetId }) => abilityName === "offer-contract" && targetId === personId,
      );
      return contract?.weeksRemaining === 0 && !hasNewOffer;
    }
  }
}

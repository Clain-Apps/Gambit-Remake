import type { ActivityAlert, ActivityEntry } from "@/shared-types/game/activity";

const maximumUrgentSubjects = 2;

export type Severity = "critical" | "warning";

// A critical message makes the phone buzz and flash until it is read, and stays red afterwards. A
// warning is only tinted.
const severities: Record<ActivityAlert, Severity> = {
  "being-followed": "critical",
  lawsuit: "critical",
  "contract-ending": "critical",
  "lender-violence": "critical",
  "victory-attempt": "critical",
  "lender-threat": "warning",
  "staff-contract-ending": "warning",
  "personal-offer": "warning",
};

export function readSeverity({ alert }: ActivityEntry): Severity | undefined {
  return alert && severities[alert];
}

export function isUnreadCritical(entry: ActivityEntry): boolean {
  return !entry.isRead && readSeverity(entry) === "critical";
}

export type PhoneSubjects = {
  urgent: ActivityEntry[];
  // Urgent ones that there was no room for.
  hiddenUrgentCount: number;
  ordinary: ActivityEntry[];
};

// What fits on the phone's screen: unread critical messages on top, then the newest.
export function pickPhoneSubjects(activity: ActivityEntry[], numberOfLines: number): PhoneSubjects {
  const newestFirst = activity.toReversed();
  const urgent = newestFirst.filter(isUnreadCritical);
  const hiddenUrgentCount = Math.max(0, urgent.length - maximumUrgentSubjects);
  const linesTaken =
    Math.min(urgent.length, maximumUrgentSubjects) + (hiddenUrgentCount > 0 ? 1 : 0);

  return {
    urgent: urgent.slice(0, maximumUrgentSubjects),
    hiddenUrgentCount,
    ordinary: newestFirst
      .filter((entry) => !isUnreadCritical(entry))
      .slice(0, numberOfLines - linesTaken),
  };
}

// Everything on the phone, in the same order.
export function listPhoneHistory(activity: ActivityEntry[]): ActivityEntry[] {
  const newestFirst = activity.toReversed();
  return [
    ...newestFirst.filter(isUnreadCritical),
    ...newestFirst.filter((entry) => !isUnreadCritical(entry)),
  ];
}

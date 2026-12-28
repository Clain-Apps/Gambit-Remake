import { describe, expect, it } from "vitest";
import type { ActivityEntry } from "@/shared-types/game/activity";
import { listPhoneHistory, pickPhoneSubjects, readSeverity } from "./phone-subjects";

function createEntry(id: number, details: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    id,
    weekNumber: 1,
    kind: "result",
    topic: "bet",
    isRead: false,
    subject: `Subject ${id}`,
    message: "",
    people: [],
    ...details,
  };
}

function readIds(entries: ActivityEntry[]): number[] {
  return entries.map(({ id }) => id);
}

describe("messages on the phone", () => {
  it("shows the newest first, and only as many as fit", () => {
    const activity = [1, 2, 3, 4].map((id) => createEntry(id));
    expect(readIds(pickPhoneSubjects(activity, 3).ordinary)).toEqual([4, 3, 2]);
  });

  it("keeps two unread critical messages on top and counts the rest", () => {
    const activity = [
      ...[1, 2, 3].map((id) => createEntry(id, { alert: "lawsuit" })),
      ...[4, 5, 6, 7].map((id) => createEntry(id)),
    ];
    const subjects = pickPhoneSubjects(activity, 5);
    expect(readIds(subjects.urgent)).toEqual([3, 2]);
    expect(subjects.hiddenUrgentCount).toBe(1);
    expect(readIds(subjects.ordinary)).toEqual([7, 6]);
  });

  it("no longer puts a critical message on top once it is read", () => {
    const activity = [createEntry(1, { alert: "lawsuit", isRead: true }), createEntry(2)];
    expect(pickPhoneSubjects(activity, 8).urgent).toEqual([]);
    expect(readIds(listPhoneHistory(activity))).toEqual([2, 1]);
    expect(readSeverity(activity[0])).toBe("critical");
  });

  it("never treats a warning as urgent", () => {
    const activity = [
      createEntry(1, { alert: "lender-threat" }),
      createEntry(2, { alert: "staff-contract-ending" }),
    ];
    expect(pickPhoneSubjects(activity, 8).urgent).toEqual([]);
    expect(activity.map(readSeverity)).toEqual(["warning", "warning"]);
  });
});

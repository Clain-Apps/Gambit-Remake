import { describe, expect, it } from "vitest";
import type { ActivityEntry } from "@/shared-types/game/activity";
import type { FighterRecord } from "@/shared-types/game/fighter";
import type { Loan } from "@/shared-types/game/manager-office";
import { listPhoneHistory, pickPhoneSubjects } from "./phone-subjects";

function createEntry(id: number, details: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    id,
    weekNumber: 1,
    kind: "result",
    subject: `Subject ${id}`,
    message: "",
    people: [],
    ...details,
  };
}

function createContractAlert(id: number, name: string): ActivityEntry {
  const person = { kind: "fighter", id: name, name, portrait: null } as const;
  return createEntry(id, { alert: "contract-ending", people: [person] });
}

function createOwnFighter(name: string, weeksRemaining: number): FighterRecord {
  return {
    id: name,
    name,
    portrait: null,
    publicity: 0,
    isYours: true,
    isDead: false,
    facts: {},
    contract: { weeklyPay: 10, weeksRemaining },
    shape: null,
    requestedContract: null,
  };
}

const quietOffice = {
  activity: [],
  fighters: [],
  lawsuits: [],
  loan: null,
  orders: [],
};

function readIds(entries: ActivityEntry[]): number[] {
  return entries.map(({ id }) => id);
}

describe("subjects on the phone", () => {
  it("shows the newest first, and only as many as fit", () => {
    const activity = [1, 2, 3, 4].map((id) => createEntry(id));
    expect(readIds(pickPhoneSubjects({ ...quietOffice, activity }, 3).ordinary)).toEqual([4, 3, 2]);
  });

  it("shows a repeated subject once, but every movement of money", () => {
    const activity = [
      createEntry(1, { subject: "Small on Seth" }),
      createEntry(2, { subject: "Small on Seth" }),
      createEntry(3, { subject: "Loan repaid", moneyChange: -50 }),
      createEntry(4, { subject: "Loan repaid", moneyChange: -50 }),
    ];
    const { ordinary } = pickPhoneSubjects({ ...quietOffice, activity }, 8);
    expect(readIds(ordinary)).toEqual([4, 3, 2]);
  });

  it("keeps two alerts on top and counts the rest within the lines there are", () => {
    const names = ["Ann", "Ben", "Cat"];
    const activity = [
      ...names.map((name, index) => createContractAlert(index + 1, name)),
      ...[4, 5, 6, 7].map((id) => createEntry(id)),
    ];
    const fighters = names.map((name) => createOwnFighter(name, 0));
    const subjects = pickPhoneSubjects({ ...quietOffice, activity, fighters }, 5);
    expect(readIds(subjects.urgent)).toEqual([3, 2]);
    expect(subjects.hiddenUrgentCount).toBe(1);
    expect(readIds(subjects.ordinary)).toEqual([7, 6]);
  });

  it("clears a contract alert once the contract is renewed or the person has gone", () => {
    const activity = [createContractAlert(1, "Ann"), createContractAlert(2, "Ben")];
    const fighters = [createOwnFighter("Ann", 4)];
    const subjects = pickPhoneSubjects({ ...quietOffice, activity, fighters }, 8);
    expect(subjects.urgent).toEqual([]);
    expect(readIds(subjects.ordinary)).toEqual([2, 1]);
  });

  it("keeps every entry in the history, with the urgent ones first", () => {
    const activity = [
      createContractAlert(1, "Ann"),
      createEntry(2, { subject: "Small on Seth" }),
      createEntry(3, { subject: "Small on Seth" }),
    ];
    const fighters = [createOwnFighter("Ann", 0)];
    const history = listPhoneHistory({ ...quietOffice, activity, fighters });
    expect(history.map(({ entry }) => entry.id)).toEqual([1, 3, 2]);
    expect(history.map(({ isUrgent }) => isUrgent)).toEqual([true, false, false]);
  });

  it("treats the lender as urgent only while a missed payment is unpaid", () => {
    const missed: Loan = { debt: 200, paidBackThisWeek: 0, isNew: false, weeksOverdue: 1 };
    const activity = [1, 2].map((id) => createEntry(id, { alert: "lender-threat" }));
    function countUrgent(loan: Loan | null, entries = activity): number {
      return pickPhoneSubjects({ ...quietOffice, activity: entries, loan }, 8).urgent.length;
    }
    expect(countUrgent(missed)).toBe(1);
    expect(countUrgent({ ...missed, paidBackThisWeek: 50 })).toBe(0);
    expect(countUrgent(null)).toBe(0);
    // Owing money is not a threat in itself.
    expect(countUrgent({ ...missed, weeksOverdue: 0 }, [createEntry(1)])).toBe(0);
  });
});

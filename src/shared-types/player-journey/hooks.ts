// What a newcomer is drawn in with. Each is a guess at what works, tried on a share of them, and the
// journey report compares how far each group gets. An invite keeps one hook from the preview in the
// chat to the page behind it, so that the page carries on what the preview began.
export const hookNames = ["one-will-cost-you", "read-a-fighter", "down-the-alley"] as const;
export type HookName = (typeof hookNames)[number];

export const hooks: Record<HookName, { headline: string; promise: string }> = {
  "one-will-cost-you": {
    headline: "Two fighters. One of them is about to cost you money.",
    promise: "Find out which before the bell.",
  },
  "read-a-fighter": {
    headline: "Can you tell who wins just by looking at them?",
    promise: "Everybody thinks they can. Put money on it.",
  },
  "down-the-alley": {
    headline: "There’s a door at the end of the alley. Money goes in.",
    promise: "Some of it comes back out.",
  },
};

// The same invite or visit always gets the same one.
export function chooseHook(inviteOrVisit: string): HookName {
  let sum = 0;
  for (const character of inviteOrVisit) sum = (sum * 31 + character.charCodeAt(0)) % 1_000_003;
  return hookNames[sum % hookNames.length];
}

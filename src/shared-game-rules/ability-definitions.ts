import type { Profession } from "@/shared-types/game/employee";
import type { AbilityName } from "@/shared-types/game/order";

export type AbilityTiming = "immediately" | "before-fight" | "end-of-week";

export type TargetKind =
  | "any-fighter"
  | "other-fighter"
  | "own-fighter"
  | "fighter-in-fight"
  | "other-fighter-in-fight"
  | "own-fighter-in-fight"
  | "any-fighter-or-rival"
  | "rival"
  | "contract-candidate";

export type AbilityDefinition = {
  label: string;
  // What the confirm button says, before who does it. {target} is replaced with a name.
  action: string;
  // One sentence about what it is for.
  summary: string;
  moneyCost: number;
  timeCost: number;
  timing: AbilityTiming;
  canManagerPerform: boolean;
  professions: Profession[];
  // Null when the ability has no target.
  targetKind: TargetKind | null;
  isOncePerTarget?: boolean;
  // Someone who must be on the staff, besides whoever performs the ability.
  requiredProfession?: Profession;
  availableFromWeek?: number;
};

// The original game's abilities, timing and permissions. Prices follow how long something takes and how
// much it does: see docs/Prices and Chances.md. long-jobs.ts says what takes longer than a week.
export const abilityDefinitions: Record<AbilityName, AbilityDefinition> = {
  "research-fighter": {
    label: "Research Fighter",
    action: "Research {target}",
    summary: "Learn hidden facts about a fighter.",
    moneyCost: 5,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: true,
    professions: ["Talent Scout", "Private Agent"],
    targetKind: "other-fighter",
  },
  "train-fighter": {
    label: "Train Fighter",
    action: "Train {target}",
    summary: "Build strength or fitness for good, but wear your fighter out.",
    moneyCost: 5,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: ["Trainer"],
    targetKind: "own-fighter",
  },
  "promote-fighter": {
    label: "Promote Fighter",
    action: "Promote {target}",
    summary: "Raise your fighter's publicity, for more fights and more money.",
    moneyCost: 30,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Promoter"],
    targetKind: "own-fighter",
    isOncePerTarget: true,
  },
  "guard-fighter": {
    label: "Guard Fighter",
    action: "Guard {target}",
    summary: "Protect a fighter from attacks this week.",
    moneyCost: 5,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: false,
    professions: ["Thug"],
    targetKind: "any-fighter",
  },
  "dope-fighter": {
    label: "Dope Fighter",
    action: "Dope {target}",
    summary: "Boost a fighter for this week's fight.",
    moneyCost: 40,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: "fighter-in-fight",
    isOncePerTarget: true,
    requiredProfession: "Drug Dealer",
  },
  "take-a-dive": {
    label: "Take A Dive",
    action: "Have {target} take a dive",
    summary: "Have your own fighter try to lose.",
    moneyCost: 200,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: "own-fighter-in-fight",
    isOncePerTarget: true,
  },
  "assault-fighter": {
    label: "Assault Fighter",
    action: "Assault {target}",
    summary: "Injure a fighter for this week.",
    moneyCost: 40,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Thug"],
    targetKind: "other-fighter-in-fight",
  },
  "poison-fighter": {
    label: "Poison Fighter",
    action: "Poison {target}",
    summary: "Make a rival's fighter ill, or worse.",
    moneyCost: 60,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Private Agent", "Hitman"],
    targetKind: "other-fighter-in-fight",
    requiredProfession: "Drug Dealer",
  },
  "murder-fighter": {
    label: "Murder Fighter",
    action: "Murder {target}",
    summary: "Have a fighter followed, and removed from the game for good.",
    moneyCost: 500,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Hitman"],
    targetKind: "other-fighter",
    isOncePerTarget: true,
  },
  "do-surveillance": {
    label: "Do Surveillance",
    action: "Watch {target}",
    summary: "Follow somebody for weeks, and turn their crimes into evidence.",
    moneyCost: 75,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Private Agent"],
    targetKind: "any-fighter-or-rival",
    isOncePerTarget: true,
  },
  "investigate-manager": {
    label: "Investigate Manager",
    action: "Investigate {target}",
    summary: "Learn a rival manager's secrets.",
    moneyCost: 30,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: false,
    professions: ["Private Agent"],
    targetKind: "rival",
  },
  "prosecute-manager": {
    label: "Prosecute Manager",
    action: "Prosecute {target}",
    summary: "Take a rival to court with your evidence.",
    moneyCost: 200,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: false,
    professions: ["Lawyer"],
    targetKind: "rival",
    isOncePerTarget: true,
  },
  "sell-drugs": {
    label: "Sell Drugs",
    action: "Sell drugs",
    summary: "Send your dealer away with money, and get it back with a profit.",
    moneyCost: 400,
    timeCost: 1,
    timing: "end-of-week",
    canManagerPerform: false,
    professions: ["Drug Dealer"],
    targetKind: null,
  },
  "offer-contract": {
    label: "Offer Contract",
    action: "Offer {target} a contract",
    summary: "Private bid for next week.",
    moneyCost: 0,
    timeCost: 1,
    timing: "end-of-week",
    canManagerPerform: true,
    professions: ["Talent Scout"],
    targetKind: "contract-candidate",
    isOncePerTarget: true,
  },
  "wealth-victory": {
    label: "Wealth Victory",
    action: "Attempt a Wealth Victory",
    summary: "Win the game with money and lawyers.",
    moneyCost: 8_000,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
    requiredProfession: "Lawyer",
    availableFromWeek: 12,
  },
  "sinister-victory": {
    label: "Sinister Victory",
    action: "Attempt a Sinister Victory",
    summary: "Win the game with thugs and hitmen.",
    moneyCost: 4_000,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
    requiredProfession: "Hitman",
    availableFromWeek: 12,
  },
  "domination-victory": {
    label: "Domination Victory",
    action: "Attempt a Domination Victory",
    summary: "Win the game in a knockout tournament.",
    moneyCost: 4_000,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
    availableFromWeek: 12,
  },
  "give-up": {
    label: "Give Up",
    action: "Give up",
    summary: "Leave the running for good.",
    moneyCost: 0,
    timeCost: 0,
    timing: "immediately",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
  },
};

export const abilityNames = Object.keys(abilityDefinitions) as AbilityName[];

export const victoryAbilityNames = [
  "wealth-victory",
  "sinister-victory",
  "domination-victory",
] as const satisfies readonly AbilityName[];

export const tournamentFighterCount = 8;

export type VictoryAbilityName = (typeof victoryAbilityNames)[number];

export type GameEndingAbilityName = VictoryAbilityName | "give-up";

// Each way to win in one line.
export const victoryGoals: Record<VictoryAbilityName, string> = {
  "wealth-victory": "Beat every rival on cash or on lawyers.",
  "sinister-victory": "Have a stronger gang than your average rival.",
  "domination-victory": "Manage the last fighter standing.",
};

// How each way to end the game is decided, and what can go wrong.
export const gameEndingRules: Record<GameEndingAbilityName, { effect: string; risk: string }> = {
  "wealth-victory": {
    effect:
      "Against each rival, you need at least as much cash as they have, or more lawyer skill in total. Borrowed money counts. Your lawyers stay until it is decided.",
    risk: "If it fails, the money is gone and everyone hears about it. You may try again another week.",
  },
  "sinister-victory": {
    effect:
      "Gang strength is total thug skill plus double your total hitman skill. Matching the average is not enough. Rivals who are in jail or have given up are left out. Your thugs and hitmen stay until it is decided.",
    risk: "If it fails, the money is gone and everyone hears about it. You may try again another week.",
  },
  "domination-victory": {
    effect: `The ${tournamentFighterCount} contracted fighters with the best win rates, whoever manages them, meet in a knockout tournament. The champion's manager wins the game, so the more of the ${tournamentFighterCount} are yours, the better your odds.`,
    risk: "You pay, but a rival's fighter can win the game for them. Injured, sick and doped fighters enter as they are.",
  },
  "give-up": {
    effect: "You leave the running for good and can only watch. Everyone hears about it.",
    risk: "This cannot be undone. The last manager who has not given up wins.",
  },
};

export const timingDescriptions: Record<AbilityTiming, string> = {
  immediately: "Immediately",
  "before-fight": "When this stage ends, before the fight",
  "end-of-week": "At the end of the week, after the fight",
};

// The same, short enough for a line with the price.
export const shortTimingDescriptions: Record<AbilityTiming, string> = {
  immediately: "Right away",
  "before-fight": "Before fight",
  "end-of-week": "End of week",
};

// An order in words, such as "Train Seth with Jake".
export function describeOrder(
  abilityName: AbilityName,
  performer: { name: string; isManager: boolean } | undefined,
  targetName: string | undefined,
): string {
  const { action, professions } = abilityDefinitions[abilityName];
  const description = action.replace("{target}", targetName ?? "…");
  if (performer === undefined) return description;
  if (!performer.isManager) return `${description} with ${performer.name}`;
  // Only worth saying when someone else could have done it.
  return professions.length > 0 ? `${description} yourself` : description;
}

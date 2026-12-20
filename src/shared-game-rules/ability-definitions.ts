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
  | "fighter-in-fight-or-rival"
  | "rival"
  | "contract-candidate";

export type AbilityDefinition = {
  label: string;
  // What the confirm button says, before who does it. {target} is replaced with a name.
  action: string;
  effect: string;
  risk: string;
  moneyCost: number;
  timeCost: number;
  timing: AbilityTiming;
  canManagerPerform: boolean;
  professions: Profession[];
  // Null when the ability has no target.
  targetKind: TargetKind | null;
  targetRole?: string;
  isOncePerTarget?: boolean;
  // Someone who must be on the staff, besides whoever performs the ability.
  requiredProfession?: Profession;
  availableFromWeek?: number;
  // True when it changes how the fighter fights, which the placeholder fight ignores.
  changesFightPerformance?: boolean;
};

const fightersForTournament = 8;

// The original game's abilities, with its costs, timing and permissions.
export const abilityDefinitions: Record<AbilityName, AbilityDefinition> = {
  "research-fighter": {
    label: "Research Fighter",
    action: "Research {target}",
    effect:
      "Reveals hidden facts you have not learned this week: 4 if you do it yourself, 3 plus skill for a Talent Scout, 5 plus skill for a Private Agent.",
    risk: "Which facts you learn is random.",
    moneyCost: 5,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: true,
    professions: ["Talent Scout", "Private Agent"],
    targetKind: "other-fighter",
    targetRole: "Fighter to research",
  },
  "train-fighter": {
    label: "Train Fighter",
    action: "Train {target}",
    effect:
      "Adds training progress equal to the trainer's skill, or 1 if you do it yourself. Every 2 points raises strength or fitness by 1 for good. Progress carries over.",
    risk: "Strength or fitness is chosen at random. A gain makes the news if the fighter is in this week's fight.",
    moneyCost: 5,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: ["Trainer"],
    targetKind: "any-fighter",
    targetRole: "Fighter",
    isOncePerTarget: true,
    changesFightPerformance: true,
  },
  "promote-fighter": {
    label: "Promote Fighter",
    action: "Promote {target}",
    effect:
      "Raises the fighter's publicity by the promoter's skill for good. Publicity raises what winning bets on their fights pay, and what you earn when they win.",
    risk: "Everyone who bets on the winner of their fight benefits, not only you.",
    moneyCost: 30,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Promoter"],
    targetKind: "own-fighter",
    targetRole: "Your fighter",
    isOncePerTarget: true,
  },
  "guard-fighter": {
    label: "Guard Fighter",
    action: "Guard {target}",
    effect:
      "Protects the fighter this week from assault, poison and murder. Several guards add their skill together.",
    risk: "A skilled attacker can still get through, and guards do not stop doping.",
    moneyCost: 5,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: false,
    professions: ["Thug"],
    targetKind: "any-fighter",
    targetRole: "Fighter to guard",
  },
  "dope-fighter": {
    label: "Dope Fighter",
    action: "Dope {target}",
    effect: "Dopes the fighter for this week's fight, and raises their aggression by 1 for good.",
    risk: "2% chance the fighter dies, or 10% if already doped this week. Illegal: a watching agent may get evidence. Makes the news.",
    moneyCost: 40,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: "fighter-in-fight",
    targetRole: "Fighter in this week's fight",
    isOncePerTarget: true,
    requiredProfession: "Drug Dealer",
    changesFightPerformance: true,
  },
  "take-a-dive": {
    label: "Take A Dive",
    action: "Have {target} take a dive",
    effect: "Your fighter tries to lose this week's fight.",
    risk: "You earn no owner's winnings if they lose.",
    moneyCost: 200,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: "own-fighter-in-fight",
    targetRole: "Your fighter in this week's fight",
    isOncePerTarget: true,
    changesFightPerformance: true,
  },
  "assault-fighter": {
    label: "Assault Fighter",
    action: "Assault {target}",
    effect:
      "Injures the fighter for this week's fight. Succeeds 75% of the time plus 5% per skill, or 15% plus 5% per skill minus 5% per guard skill if guarded.",
    risk: "Illegal: a watching agent may get evidence. The attempt is wasted if they are already injured. A success or a block makes the news, without your name.",
    moneyCost: 10,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Thug"],
    targetKind: "other-fighter-in-fight",
    targetRole: "Victim",
    changesFightPerformance: true,
  },
  "poison-fighter": {
    label: "Poison Fighter",
    action: "Poison {target}",
    effect:
      "Makes the fighter sick (60%), makes them hallucinate (35%) or kills them (5%). Succeeds 85% of the time plus 5% per skill, or 15% plus 5% per skill minus 5% per guard skill if guarded.",
    risk: "Illegal: a watching agent may get evidence. A success or a block makes the news, without your name.",
    moneyCost: 150,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Private Agent", "Hitman"],
    targetKind: "other-fighter-in-fight",
    targetRole: "Victim",
    requiredProfession: "Drug Dealer",
    changesFightPerformance: true,
  },
  "murder-fighter": {
    label: "Murder Fighter",
    action: "Murder {target}",
    effect:
      "Removes the fighter from the game before the fight. Succeeds 65% of the time plus 5% per skill, or 15% plus 5% per skill minus 5% per guard skill if guarded.",
    risk: "Illegal: a watching agent may get evidence, and murder carries the heaviest sentence. A success or a block makes the news, without your name.",
    moneyCost: 500,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Hitman"],
    targetKind: "other-fighter-in-fight",
    targetRole: "Victim",
    isOncePerTarget: true,
  },
  "do-surveillance": {
    label: "Do Surveillance",
    action: "Watch {target}",
    effect:
      "Watches a fighter or a rival this week. Each crime by that rival, or against that fighter, is noticed 70% of the time plus 10% per skill, and becomes evidence. Starts before anything else happens.",
    risk: "You learn nothing if there is no crime to see. If several agents watch the same target, only the last one to be sent counts.",
    moneyCost: 50,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: false,
    professions: ["Private Agent"],
    targetKind: "fighter-in-fight-or-rival",
    targetRole: "Who to watch",
    isOncePerTarget: true,
  },
  "investigate-manager": {
    label: "Investigate Manager",
    action: "Investigate {target}",
    effect:
      "Reveals as many facts as the agent's skill, out of money, debt, employees, fighters, evidence and recent activity.",
    risk: "Which facts you learn is random.",
    moneyCost: 50,
    timeCost: 1,
    timing: "immediately",
    canManagerPerform: false,
    professions: ["Private Agent"],
    targetKind: "rival",
    targetRole: "Rival",
  },
  "prosecute-manager": {
    label: "Prosecute Manager",
    action: "Prosecute {target}",
    effect:
      "Takes a rival to court at the end of the week. Each piece of evidence is tried separately: 50% plus 30% per skill of your lawyers, minus 30% per skill of theirs. You are paid the fine, and long sentences jail them.",
    risk: "The evidence is used up, win or lose. The lawsuit makes the news with your name.",
    moneyCost: 500,
    timeCost: 1,
    timing: "end-of-week",
    canManagerPerform: false,
    professions: ["Lawyer"],
    targetKind: "rival",
    targetRole: "Rival to prosecute",
    isOncePerTarget: true,
  },
  "sell-drugs": {
    label: "Sell Drugs",
    action: "Sell drugs",
    effect:
      "Earns $200 per skill plus $201, less $50 for every other dealer selling this week, at the end of the week.",
    risk: "Illegal: an agent watching you may get evidence. The more dealers sell, the less each one makes.",
    moneyCost: 200,
    timeCost: 1,
    timing: "end-of-week",
    canManagerPerform: false,
    professions: ["Drug Dealer"],
    targetKind: null,
  },
  "offer-contract": {
    label: "Offer Contract",
    action: "Offer {target} a contract",
    effect:
      "Makes a private offer, answered at the end of the week. If hired, they are yours from next week, and their first pay is taken at the end of this week.",
    risk: "Full pay is never refused as too low. Less than that may be refused: the least they accept is between 50% and 100% of what they ask, decided at random. If rivals offer too, the highest pay wins, and a tie is decided at random.",
    moneyCost: 0,
    timeCost: 1,
    timing: "end-of-week",
    canManagerPerform: true,
    professions: ["Talent Scout"],
    targetKind: "contract-candidate",
    targetRole: "Candidate",
    isOncePerTarget: true,
  },
  "wealth-victory": {
    label: "Wealth Victory",
    action: "Attempt a Wealth Victory",
    effect:
      "You win the game, unless any one rival has both more money than you have left after paying, and lawyers at least as skilled in total as yours.",
    risk: "If it fails, the money is gone and everyone hears about it. You may try again another week.",
    moneyCost: 10_000,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
    requiredProfession: "Lawyer",
    availableFromWeek: 15,
  },
  "sinister-victory": {
    label: "Sinister Victory",
    action: "Attempt a Sinister Victory",
    effect:
      "You win the game if your strength (total thug skill plus twice your total hitman skill) is above the average strength of your rivals who are still playing and not in jail.",
    risk: "If it fails, the money is gone and everyone hears about it. You may try again another week.",
    moneyCost: 5_000,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
    requiredProfession: "Hitman",
    availableFromWeek: 15,
  },
  "domination-victory": {
    label: "Domination Victory",
    action: "Attempt a Domination Victory",
    effect: `Starts a knockout tournament between the ${fightersForTournament} contracted fighters with the best records. Whoever manages the winning fighter wins the game, even if it is a rival.`,
    risk: "You pay, but a rival's fighter may win.",
    moneyCost: 5_000,
    timeCost: 1,
    timing: "before-fight",
    canManagerPerform: true,
    professions: [],
    targetKind: null,
    availableFromWeek: 15,
  },
  "give-up": {
    label: "Give Up",
    action: "Give up",
    effect: "You leave the running for good and can only watch. Everyone hears about it.",
    risk: "This cannot be undone. The last manager who has not given up wins.",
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

export const tournamentFighterCount = fightersForTournament;

export const timingDescriptions: Record<AbilityTiming, string> = {
  immediately: "Immediately",
  "before-fight": "When this stage ends, before the fight",
  "end-of-week": "At the end of the week, after the fight",
};

// The confirm button's words, such as "Train Seth with Jake".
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

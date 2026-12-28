import {
  abilityDefinitions,
  tournamentFighterCount,
  type GameEndingAbilityName,
} from "@/shared-game-rules/ability-definitions";
import {
  attackChancePerSkill,
  calculateAttackChance,
  calculateChanceOfGuilt,
  calculateChanceToNoticeCrime,
  calculateDrugIncome,
  calculateSentence,
  calculateTrainingProgress,
  countFighterFactsLearned,
  fighterFactsLearned,
  guardedAttackChance,
  unguardedAttackChances,
  lowestAcceptableShares,
  noticeCrimeChances,
  overdoseChances,
  weeksUntilTrial,
  weighOffer,
  type AttackAbilityName,
} from "@/shared-game-rules/ability-outcomes";
import { countFactsLeftToLearn, predictExhaustion } from "@/shared-game-rules/explain-order-block";
import {
  calculateFightBonus,
  countBookingTickets,
  countPublicityGained,
  fightBonusRules,
  maximumPublicity,
} from "@/shared-game-rules/publicity-rules";
import {
  calculateSinisterStrength,
  calculateTotalSkill,
  type Performer,
  type Target,
} from "@/shared-game-rules/find-people";
import {
  calculatePrice,
  competingDealerCount,
  drugSaleWeeks,
  weeksUntilVictoryIsDecided,
} from "@/shared-game-rules/long-jobs";
import {
  addTrainingExhaustion,
  calculateTrainingInjuryChance,
  recoverFromExhaustion,
} from "@/shared-game-rules/training-rules";
import type { RequestedContract } from "@/shared-types/game/contract";
import type { FighterRecord } from "@/shared-types/game/fighter";
import type { Evidence } from "@/shared-types/game/manager-office";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import { countWeeks } from "../contract-text";
import { describeFightWeek, findNextFightWeek } from "../find-next-fight";

// The numbers for whoever has been chosen. What they mean is told by the game guide.
export type Mechanics = {
  heading: string;
  rows: { label: string; value: string }[];
};

export type AbilityChoices = {
  gameView: PlayerGameView;
  performer: Performer | undefined;
  target: Target | undefined;
  weeklyPay: number | null;
  evidence: Evidence[];
};

const attackerSkills = [1, 2, 3];

// How an ability would turn out, with the real numbers for whoever has been chosen so far. What the player
// cannot know, such as whether a fighter is guarded, is only ever an "if".
export function describeMechanics(abilityName: AbilityName, choices: AbilityChoices): Mechanics {
  switch (abilityName) {
    case "assault-fighter":
    case "poison-fighter":
    case "murder-fighter":
      return describeAttack(abilityName, choices);
    case "train-fighter":
      return describeTraining(choices);
    case "research-fighter":
      return describeResearch(choices);
    case "investigate-manager":
      return describeInvestigation(choices);
    case "promote-fighter":
      return describePromotion(choices);
    case "guard-fighter":
      return describeGuarding(choices);
    case "dope-fighter":
      return describeDoping();
    case "take-a-dive":
      return { heading: "In the fight", rows: [] };
    case "do-surveillance":
      return describeSurveillance(choices);
    case "prosecute-manager":
      return describeProsecution(choices);
    case "sell-drugs":
      return describeDrugSale(choices);
    case "offer-contract":
      return describeOffer(choices);
    case "wealth-victory":
    case "sinister-victory":
    case "domination-victory":
    case "give-up":
      return describeGameEnding(abilityName, choices);
  }
}

function describeAttack(abilityName: AttackAbilityName, { performer }: AbilityChoices): Mechanics {
  const skill = performer?.skill;
  const rows =
    skill == null
      ? [
          {
            label: "If unguarded",
            value: `${unguardedAttackChances[abilityName]}%, +${attackChancePerSkill} per skill`,
          },
          {
            label: "If guarded",
            value: `${guardedAttackChance}%, +${attackChancePerSkill} per skill`,
          },
        ]
      : [
          { label: "If unguarded", value: describeChance(abilityName, skill, 0) },
          { label: "If total guard skill is 1", value: describeChance(abilityName, skill, 1) },
          { label: "If total guard skill is 2", value: describeChance(abilityName, skill, 2) },
        ];
  return { heading: "Success chance", rows };
}

function describeChance(
  abilityName: AttackAbilityName,
  attackerSkill: number,
  totalGuardSkill: number,
): string {
  return `${calculateAttackChance(abilityName, attackerSkill, totalGuardSkill)}%`;
}

function describeTraining({ gameView, performer, target }: AbilityChoices): Mechanics {
  const fighter = target?.kind === "fighter" && target.fighter.isYours ? target.fighter : undefined;
  return {
    heading: "This session",
    rows: [
      ...(performer === undefined
        ? [
            { label: "You", value: `+${countPoints(calculateTrainingProgress(null))}` },
            { label: "Trainer", value: "+1 point per skill" },
          ]
        : [
            {
              label: `${nameSource(performer)} ${performer.isManager ? "add" : "adds"}`,
              value: `+${countPoints(calculateTrainingProgress(performer.skill))}`,
            },
          ]),
      ...(fighter === undefined ? [] : listTrainingEffects(gameView, fighter)),
    ],
  };
}

function listTrainingEffects(gameView: PlayerGameView, fighter: FighterRecord): Mechanics["rows"] {
  const before = predictExhaustion(gameView, fighter);
  const after = addTrainingExhaustion(before);
  const fightWeek = findNextFightWeek(gameView, fighter.id);
  return [
    { label: "Exhaustion", value: `${before}% → ${after}%` },
    {
      label: "Chance of an injury",
      value: `${calculateTrainingInjuryChance(before, (fighter.shape?.injuredUntilWeek ?? null) !== null)}%`,
    },
    {
      label: "Next fight",
      value: fightWeek === null ? "Not on the schedule" : describeFightWeek(fightWeek, gameView),
    },
    ...(fightWeek === null
      ? []
      : [
          {
            label: "Exhaustion in that fight",
            value: `${recoverFromExhaustion(after, fightWeek - gameView.weekNumber)}%`,
          },
        ]),
  ];
}

function describeResearch({ gameView, performer, target }: AbilityChoices): Mechanics {
  const { byManager, byScout, byAgent } = fighterFactsLearned;
  const left = target && countFactsLeftToLearn(gameView, target);
  return {
    heading: "Facts learned",
    rows: [
      ...(performer === undefined
        ? [
            { label: "You", value: String(byManager) },
            { label: "Talent Scout", value: `${byScout} + skill` },
            { label: "Private Agent", value: `${byAgent} + skill` },
          ]
        : [
            {
              label: `${nameSource(performer)} ${performer.isManager ? "learn" : "learns"}`,
              value: String(Math.min(countFactsLearnedBy(performer), left ?? Infinity)),
            },
          ]),
      ...(left === undefined ? [] : [{ label: "Not yet learned this week", value: String(left) }]),
    ],
  };
}

function countFactsLearnedBy({ role, skill }: Performer): number {
  return countFighterFactsLearned(skill === null ? null : { profession: role, skill });
}

function describeInvestigation({ gameView, performer, target }: AbilityChoices): Mechanics {
  const left = target && countFactsLeftToLearn(gameView, target);
  const skill = performer?.skill;
  return {
    heading: "Facts learned",
    rows: [
      skill == null
        ? { label: "Private Agent", value: "1 per skill" }
        : {
            label: `${performer?.name} learns`,
            value: String(Math.min(skill, left ?? skill)),
          },
      ...(left === undefined ? [] : [{ label: "Not yet learned this week", value: String(left) }]),
    ],
  };
}

function describePromotion({ gameView, performer, target }: AbilityChoices): Mechanics {
  const fighter = target?.kind === "fighter" ? target.fighter : undefined;
  const publicity = fighter?.publicity ?? 0;
  const skill = performer?.skill;
  const gain = skill == null ? 1 : countPublicityGained(publicity, skill);
  const isKnown = skill != null && fighter !== undefined;
  const { weekFighters } = gameView;
  const isInFight = weekFighters.some(({ id }) => id === fighter?.id);
  const promotedFighters = weekFighters.map(({ id, publicity: current }) => ({
    publicity: id === fighter?.id ? current + gain : current,
  }));
  const timesAsLikely = countBookingTickets(publicity + gain) / countBookingTickets(publicity);
  return {
    heading: "Publicity",
    rows: [
      ...(fighter === undefined
        ? []
        : [{ label: `${fighter.name} has`, value: `${publicity} of ${maximumPublicity}` }]),
      {
        label: skill == null ? "Promoter" : `${performer?.name} adds`,
        value: skill == null ? "+1 per skill" : `+${gain}`,
      },
      {
        label: isKnown ? "Their fights pay" : "Their fights pay, per point",
        value: `+${fightBonusRules.percentagePerPublicity * gain}%`,
      },
      ...(isKnown
        ? [
            {
              label: "Times as likely to be drawn",
              value: String(Number(timesAsLikely.toFixed(1))),
            },
          ]
        : []),
      ...(isKnown && isInFight
        ? [
            {
              label: "This week's fight",
              value: `+${calculateFightBonus(weekFighters)}% → +${calculateFightBonus(promotedFighters)}%`,
            },
          ]
        : []),
    ],
  };
}

function describeGuarding({ performer }: AbilityChoices): Mechanics {
  const guardSkill = performer?.skill;
  return {
    heading: guardSkill == null ? "Attacks on a guarded fighter" : "Attack success with this guard",
    rows:
      guardSkill == null
        ? [
            { label: "Any attacker", value: `${guardedAttackChance}%` },
            { label: "Per attacker skill", value: `+${attackChancePerSkill} points` },
            { label: "Per guard skill", value: `−${attackChancePerSkill} points` },
          ]
        : attackerSkills.map((attackerSkill) => ({
            label: `If the attacker has skill ${attackerSkill}`,
            // The same for every kind of attack once there is a guard.
            value: describeChance("assault-fighter", attackerSkill, guardSkill),
          })),
  };
}

function describeDoping(): Mechanics {
  const { ordinary, whenAlreadyDoped } = overdoseChances;
  return {
    heading: "Chance of a deadly overdose",
    rows: [
      { label: "Usually", value: `${ordinary}%` },
      { label: "If already doped this week", value: `${whenAlreadyDoped}%` },
    ],
  };
}

function describeSurveillance({ performer }: AbilityChoices): Mechanics {
  const skill = performer?.skill;
  return {
    heading: "Chance to catch each crime",
    rows: [
      skill == null
        ? {
            label: "Private Agent",
            value: `${noticeCrimeChances.base}%, +${noticeCrimeChances.perSkill} per skill`,
          }
        : { label: performer?.name ?? "", value: `${calculateChanceToNoticeCrime(skill)}%` },
    ],
  };
}

function describeProsecution({ gameView, evidence }: AbilityChoices): Mechanics {
  const yourSkill = calculateTotalSkill(gameView.office.employees, "Lawyer");
  const { fineShare, weeksInJail } = calculateSentence(evidence.map(({ crime }) => crime));
  return {
    heading: "Chance to prove each crime",
    rows: [
      { label: "Trial", value: `End of week ${gameView.weekNumber + weeksUntilTrial}` },
      { label: "Your lawyers total", value: String(yourSkill) },
      ...[0, 1, 2].map((theirSkill) => ({
        label: `If their lawyers total ${theirSkill}`,
        value: `${calculateChanceOfGuilt(yourSkill, theirSkill)}%`,
      })),
      ...(evidence.length === 0
        ? []
        : [
            {
              label: "If all is proven",
              value: `${Math.round(fineShare * 100)}% fine, ${weeksInJail === 0 ? "no jail" : `${countWeeks(weeksInJail)} jail`}`,
            },
          ]),
    ],
  };
}

function describeDrugSale({ performer, gameView }: AbilityChoices): Mechanics {
  const lastWeek = gameView.weekNumber + drugSaleWeeks - 1;
  const { moneyCost } = abilityDefinitions["sell-drugs"];
  const skills = performer?.skill == null ? [1, 2, 3] : [performer.skill];
  return {
    heading: "What comes back",
    rows: [
      ...skills.map((skill) => {
        const income = calculateDrugIncome(skill);
        return {
          label: `Dealer with skill ${skill}`,
          value: `$${income} ($${income - moneyCost} profit)`,
        };
      }),
      { label: "Back at the end of", value: `Week ${lastWeek - 1}` },
      {
        label: `If ${competingDealerCount} or more are selling`,
        value: `Week ${lastWeek}`,
      },
    ],
  };
}

function describeOffer({ target, weeklyPay }: AbilityChoices): Mechanics {
  const requestedPay = target && readRequestedContract(target)?.weeklyPay;
  const isWeighable = requestedPay !== undefined && weeklyPay !== null && weeklyPay > 0;
  const { sharesMet, percentage } = isWeighable
    ? weighOffer(weeklyPay, requestedPay)
    : { sharesMet: 0, percentage: 0 };
  return {
    heading: "Their minimum wage",
    rows: isWeighable
      ? [
          {
            label: `You meet ${sharesMet} of ${lowestAcceptableShares.length} possible`,
            value: `${percentage}% chance`,
          },
        ]
      : [],
  };
}

export function readRequestedContract(target: Target): RequestedContract | null {
  switch (target.kind) {
    case "fighter":
      return target.fighter.requestedContract;
    case "job-seeker":
      return target.jobSeeker.requestedContract;
    case "rival":
      return null;
  }
}

function describeGameEnding(
  abilityName: GameEndingAbilityName,
  { gameView }: AbilityChoices,
): Mechanics {
  if (abilityName === "give-up") return { heading: "What happens", rows: [] };
  return {
    heading: "How it is decided",
    rows: [
      ...listVictoryRequirements(abilityName, gameView),
      { label: "Decided in", value: `Week ${gameView.weekNumber + weeksUntilVictoryIsDecided}` },
    ],
  };
}

// What it takes, and how far along you are. Nothing here is about a rival, whose side of it is secret.
function listVictoryRequirements(
  abilityName: Exclude<GameEndingAbilityName, "give-up">,
  { office, weekNumber, playerId, announcedVictoryAttempts }: PlayerGameView,
): Mechanics["rows"] {
  const { availableFromWeek = 1 } = abilityDefinitions[abilityName];
  const hasPaid =
    office.orders.some((order) => order.abilityName === abilityName) ||
    announcedVictoryAttempts.some(
      ({ kind, manager }) => abilityName === `${kind}-victory` && manager.id === playerId,
    );
  const { money, employees } = office;
  const moneyLeft = hasPaid ? money : money - calculatePrice(employees, abilityName, null);

  const ownStrength = {
    "wealth-victory": {
      label: "Your total lawyer skill (1 or more)",
      value: String(calculateTotalSkill(employees, "Lawyer")),
    },
    "sinister-victory": {
      label: "Your gang strength (with a Hitman)",
      value: String(calculateSinisterStrength(employees)),
    },
    "domination-victory": {
      label: `${tournamentFighterCount} fighters under contract`,
      value: office.hasEnoughFightersForTournament ? "Met" : "Not yet",
    },
  }[abilityName];

  return [
    {
      label: `Week ${availableFromWeek} or later`,
      value: weekNumber >= availableFromWeek ? "Met" : `Week ${weekNumber} now`,
    },
    ownStrength,
    {
      label: "Your cash after paying",
      value: moneyLeft >= 0 ? `$${moneyLeft}` : `$${-moneyLeft} short`,
    },
  ];
}

export function nameSource({ isManager, name }: Performer): string {
  return isManager ? "You" : name;
}

function countPoints(numberOfPoints: number): string {
  return numberOfPoints === 1 ? "1 point" : `${numberOfPoints} points`;
}

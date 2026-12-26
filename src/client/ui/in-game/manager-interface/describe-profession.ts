import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { weeksUntilTrial } from "@/shared-game-rules/ability-outcomes";
import { drugSaleWeeks, stakeoutWeeks } from "@/shared-game-rules/long-jobs";
import type { Profession } from "@/shared-types/game/employee";

type HiringAdvice = {
  isLateGame: boolean;
  // Hire them once one of these is true.
  reasonsToHire: string[];
  warning: string;
};

type ProfessionDescription = {
  // What they do for a manager, in a sentence or two.
  role: string;
  // Only for the professions that are easily hired too early.
  hiringAdvice?: HiringAdvice;
};

const {
  "murder-fighter": murder,
  "poison-fighter": poisoning,
  "prosecute-manager": lawsuit,
  "do-surveillance": surveillance,
  "sell-drugs": drugSale,
  "sinister-victory": sinisterVictory,
  "wealth-victory": wealthVictory,
} = abilityDefinitions;

export const professionDescriptions: Record<Profession, ProfessionDescription> = {
  "Talent Scout": {
    role: "Finds out the hidden stats of fighters, and makes contract offers for you, which saves your own action points.",
  },
  Trainer: {
    role: "Makes your fighters stronger or fitter for good. A skilled trainer gets there in fewer sessions.",
  },
  Promoter: {
    role: "Makes your fighters famous, so they are booked more often and their fights pay more.",
  },
  Thug: {
    role: "Guards a fighter against attacks, or injures a rival's fighter before the fight. Assault is a crime.",
  },
  "Drug Dealer": {
    role: "Takes your money away to sell drugs, and comes back with a profit. Also lets you dope fighters. Both are crimes.",
    hiringAdvice: {
      isLateGame: false,
      reasonsToHire: [
        `You can do without $${drugSale.moneyCost} for ${drugSaleWeeks - 1} or ${drugSaleWeeks} weeks`,
        "You want to dope your fighters",
      ],
      warning: "A rival's Private Agent can catch them in every week that they are away.",
    },
  },
  "Private Agent": {
    role: "Spies on rivals and fighters. Uncovers secrets, and catches crimes as evidence for a lawsuit.",
    hiringAdvice: {
      isLateGame: false,
      reasonsToHire: [
        `You can spare $${surveillance.moneyCost} for ${stakeoutWeeks} weeks of surveillance`,
        "Your rivals are committing crimes",
      ],
      warning: "Evidence is worth nothing until a Lawyer takes it to court.",
    },
  },
  Hitman: {
    role: "Follows and murders fighters, or poisons them, which are crimes. Counts double in your gang for a Sinister Victory.",
    hiringAdvice: {
      isLateGame: true,
      reasonsToHire: [
        `You can afford $${murder.moneyCost} for a murder, or $${poisoning.moneyCost} for a poisoning with a ${poisoning.requiredProfession} on your staff`,
        `You want a Sinister Victory (${describeVictoryPrice(sinisterVictory)}), or have to stop a rival's`,
      ],
      warning: "Early on, a Thug is a far cheaper way to stop a fighter.",
    },
  },
  Lawyer: {
    role: "Sues rivals with your evidence, defends you in court, and helps you win a Wealth Victory.",
    hiringAdvice: {
      isLateGame: true,
      reasonsToHire: [
        `You have evidence from a Private Agent, and $${lawsuit.moneyCost} to sue`,
        `A rival sues you. The trial is ${weeksUntilTrial} weeks later, and only lawyers who work for you that week defend you`,
        `You want a Wealth Victory (${describeVictoryPrice(wealthVictory)}), or have to stop a rival's`,
      ],
      warning: "Without any of these, a Lawyer has nothing to do and still has to be paid.",
    },
  },
};

function describeVictoryPrice({
  moneyCost,
  availableFromWeek,
}: {
  moneyCost: number;
  availableFromWeek?: number;
}): string {
  return `$${moneyCost.toLocaleString("en-US")}, from week ${availableFromWeek}`;
}

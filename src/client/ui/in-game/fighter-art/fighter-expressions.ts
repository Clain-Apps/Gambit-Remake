export const fighterExpressions = [
  "neutral",
  "focus",
  "exertion",
  "pain",
  "exhausted",
  "stunned",
  "victory",
] as const;

export type FighterExpression = (typeof fighterExpressions)[number];

type FighterTemper = "scared" | "worried" | "neutral" | "confident" | "amped";

// From no spirit at all to the most there is.
const tempersBySpirit: FighterTemper[] = [
  "scared",
  "worried",
  "neutral",
  "neutral",
  "confident",
  "amped",
];

export type ShownExpression = {
  expression: FighterExpression;
  // What the face should have shown. Only there while another one stands in for it.
  missingArt?: string;
};

const temperExpressions: Record<FighterTemper, ShownExpression> = {
  scared: { expression: "stunned", missingArt: "scared face" },
  worried: { expression: "exhausted", missingArt: "worried face" },
  neutral: { expression: "neutral" },
  confident: { expression: "focus" },
  amped: { expression: "exertion", missingArt: "amped face" },
};

// The face of a fighter with this much spirit left, when nothing else is the matter with them.
export function chooseTemperExpression(spirit: number): ShownExpression {
  return temperExpressions[readTemper(spirit)];
}

export function readTemper(spirit: number): FighterTemper {
  const step = Math.min(tempersBySpirit.length - 1, Math.max(0, Math.round(spirit)));
  return tempersBySpirit[step];
}

// The faces the 3D fighter has.
export const fighterExpressions = [
  "neutral",
  "focus",
  "exertion",
  "pain",
  "exhausted",
  "stunned",
  "victory",
  "scared",
  "worried",
  "confident",
  "amped",
  "sick",
  "hallucinating",
  "rampage",
  "knocked-out",
] as const;

export type FighterExpression = (typeof fighterExpressions)[number];

// The faces painted for the 2D fighters, which the first 3D fighters were made with too.
export const paintedExpressions = [
  "neutral",
  "focus",
  "exertion",
  "pain",
  "exhausted",
  "stunned",
  "victory",
] as const;

export type PaintedExpression = (typeof paintedExpressions)[number];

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

// The face of a fighter with this much spirit left, when nothing else is the matter with them.
export function chooseTemperExpression(spirit: number): FighterExpression {
  return readTemper(spirit);
}

export function readTemper(spirit: number): FighterTemper {
  const step = Math.min(tempersBySpirit.length - 1, Math.max(0, Math.round(spirit)));
  return tempersBySpirit[step];
}

type PaintedFace = {
  expression: PaintedExpression;
  // What the face should have shown. Only there while another one stands in for it.
  missingArt?: string;
};

const standInFaces: Record<Exclude<FighterExpression, PaintedExpression>, PaintedFace> = {
  scared: { expression: "stunned", missingArt: "scared face" },
  worried: { expression: "exhausted", missingArt: "worried face" },
  confident: { expression: "focus" },
  amped: { expression: "exertion", missingArt: "amped face" },
  sick: { expression: "exhausted" },
  hallucinating: { expression: "stunned" },
  rampage: { expression: "exertion" },
  "knocked-out": { expression: "pain" },
};

// The painted face that shows an expression best.
export function choosePaintedFace(expression: FighterExpression): PaintedFace {
  return isPainted(expression) ? { expression } : standInFaces[expression];
}

function isPainted(expression: FighterExpression): expression is PaintedExpression {
  return (paintedExpressions as readonly string[]).includes(expression);
}

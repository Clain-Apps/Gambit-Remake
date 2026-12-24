import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { Physique } from "@/shared-types/game/fighter";
import { anyBodyPortraits, type AnyBodyPortrait } from "@/shared-types/game/portrait";

// The bodies are shared by everybody who is only a head. Each man's heads are in his own folder.
const bodySources = import.meta.glob<StaticImageData>("./bodies/*.webp", {
  eager: true,
  import: "default",
});
const headSources = import.meta.glob<StaticImageData>("../fighter-*/head-*.webp", {
  eager: true,
  import: "default",
});

// How much spirit they have left, from none to the most there is, or what is happening to them.
export const headExpressions = [
  "spirit-0",
  "spirit-1",
  "spirit-2",
  "spirit-3",
  "spirit-4",
  "spirit-5",
  "rampaging",
  "flinching",
] as const;
export type HeadExpression = (typeof headExpressions)[number];

// The face somebody has outside a fight.
export const calmExpression: HeadExpression = "spirit-2";

const steps = [0, 1, 2, 3, 4];

// By size and then by tone.
const jointedBodies = steps.map((size) =>
  steps.map((tone) =>
    registerImage({
      source: bodySources[`./bodies/size-${size + 1}-tone-${tone + 1}.webp`],
      // The office shows it on the fighter's card.
      neededFor: "game-start",
      isReadyMade: true,
    }),
  ),
);

const heads = Object.fromEntries(
  anyBodyPortraits.map((portrait) => [
    portrait,
    Object.fromEntries(
      headExpressions.map((expression) => [
        expression,
        registerImage({
          source: headSources[`../${portrait}/head-${expression}.webp`],
          neededFor: expression === calmExpression ? "game-start" : "in-game",
          isReadyMade: true,
        }),
      ]),
    ),
  ]),
) as Record<AnyBodyPortrait, Record<HeadExpression, GameImage>>;

export function findJointedBody({ size, tone }: Physique): GameImage {
  return jointedBodies[size][tone];
}

export function findHead(portrait: AnyBodyPortrait, expression: HeadExpression): GameImage {
  return heads[portrait][expression];
}

export function listHeads(portrait: AnyBodyPortrait): GameImage[] {
  return Object.values(heads[portrait]);
}

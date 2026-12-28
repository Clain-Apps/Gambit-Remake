import type { GameImage } from "@/client/asset-preloading/game-image";
import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import {
  freshCondition,
  type VisibleCondition,
} from "@/client/ui/in-game/fighter-art/picture-fighter";
import type { NewsEvent } from "@/shared-types/game/newspaper";
import { guardPictures, newsBackgrounds } from "./news-pictures";

// Where the fighter stands in the picture, in percent of it. The feet are usually below the edge.
type FighterInScene = {
  frame: FighterFrame;
  condition?: VisibleCondition;
  centre: number;
  top: number;
  height: number;
  facesLeft?: boolean;
};

export type NewsScene = {
  background: GameImage;
  fighter?: FighterInScene;
  // Fills this much of the width, from the left.
  guard?: { picture: GameImage; width: number };
};

// The photograph printed with each kind of news.
export const newsScenes: Record<NewsEvent, NewsScene> = {
  "fighter-murdered": { background: newsBackgrounds.murder },
  "fighter-died-from-poison": {
    background: newsBackgrounds.poisonDeath,
    fighter: { frame: "hold-mouth", centre: 26, top: 7, height: 129 },
  },
  "fighter-died-of-overdose": { background: newsBackgrounds.overdose },
  "fighter-assaulted": {
    background: newsBackgrounds.assaulted,
    fighter: {
      frame: "stand-tall",
      condition: { ...freshCondition, expression: "pain", wasAssaulted: true },
      centre: 45,
      top: 7,
      height: 160,
    },
  },
  "fighter-hurt-in-training": {
    background: newsBackgrounds.training,
    fighter: {
      frame: "stand-tall",
      condition: { ...freshCondition, expression: "pain", sweat: 1, isBruised: true },
      centre: 40,
      top: 7,
      height: 150,
    },
  },
  "fighter-hallucinating": {
    background: newsBackgrounds.hallucinating,
    fighter: { frame: "hold-head", centre: 32, top: 7, height: 138 },
  },
  "fighter-sick": {
    background: newsBackgrounds.sick,
    fighter: { frame: "nauseous", centre: 34, top: 7, height: 129 },
  },
  "guarded-from-murder": {
    background: newsBackgrounds.assaulted,
    fighter: { frame: "fighting-stance", centre: 56.5, top: 13, height: 164, facesLeft: true },
    guard: { picture: guardPictures.murder, width: 100 },
  },
  "guarded-from-poison": {
    background: newsBackgrounds.assaulted,
    fighter: { frame: "stand-tall", centre: 75, top: 13, height: 164, facesLeft: true },
    guard: { picture: guardPictures.poison, width: 68 },
  },
  "guarded-from-assault": {
    background: newsBackgrounds.boxingRing,
    // Above the attacker's arm, where the guard's fist does not cover his face.
    fighter: { frame: "fighting-stance", centre: 80, top: 5, height: 164, facesLeft: true },
    guard: { picture: guardPictures.assault, width: 100 },
  },
  "fighter-doped": {
    background: newsBackgrounds.doped,
    fighter: { frame: "rampage", centre: 28, top: 7, height: 128 },
  },
  "fighter-trained": {
    background: newsBackgrounds.training,
    fighter: { frame: "punch", centre: 38, top: 7, height: 142 },
  },
  "manager-prosecuted": { background: newsBackgrounds.prosecuted },
  "court-case-due": { background: newsBackgrounds.prosecuted },
  "manager-retired": { background: newsBackgrounds.retired },
  // Borrowed until it has a picture of its own.
  "victory-attempt-announced": { background: newsBackgrounds.boxingRing },
  // A manager with empty pockets, and a ring with nobody in it.
  "victory-attempt-failed": { background: newsBackgrounds.retired },
  "tournament-called-off": { background: newsBackgrounds.boxingRing },
  "fight-promoted": {
    background: newsBackgrounds.boxingRing,
    fighter: { frame: "stand-tall", centre: 50, top: 7, height: 150 },
  },
  "battle-royale-announced": { background: newsBackgrounds.boxingRing },
};

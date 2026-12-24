import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { findFighterLook } from "@/client/ui/in-game/fighter-art/fighter-look";
import { fighterBodies } from "@/client/ui/in-game/fighter-art/fighter-pictures";
import { drawJointedFighter } from "@/client/ui/in-game/fighter-art/jointed-fighter/draw-jointed-fighter";
import { findJointedLayout } from "@/client/ui/in-game/fighter-art/jointed-fighter/find-jointed-layout";
import {
  findHead,
  findJointedBody,
} from "@/client/ui/in-game/fighter-art/jointed-fighter/jointed-fighter-pictures";
import { isAnyBodyPortrait } from "@/shared-game-rules/fighter-physique";
import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import type {
  FinalTournamentView,
  ManagerIdentity,
  TournamentFighter,
} from "@/shared-types/game/win-conditions";
import type { GameImage } from "@/client/asset-preloading/game-image";
import type { Cinematic, Shot, Stage } from "./cinematic";
import { backdrops, backdropsImage, closeUpsImage, findManagerImage } from "./cinematic-pictures";
import { cinematicSounds } from "./cinematic-sounds";
import { drawManager } from "./draw-managers";
import { darken, drawBackdrop, drawClub } from "./draw-scenery";

const paradeStartsAt = 3.6;
const paradeEndsAt = 11;
const paradeFrames: FighterFrame[] = ["stand-tall", "fighting-stance", "raise-guard", "rampage"];

// Everybody who fights tonight, one after the other, and what is at stake.
export function createTournamentOpening({
  host,
  matches,
}: Pick<FinalTournamentView, "host" | "matches">): Cinematic {
  const fighters = matches
    .filter(({ round }) => round === "quarter-final")
    .flatMap((match) => match.fighters.filter((fighter) => fighter !== null));
  const secondsEach = (paradeEndsAt - paradeStartsAt) / fighters.length;
  const parade = fighters.map((fighter, index) => ({
    fighter,
    startsAt: paradeStartsAt + index * secondsEach,
    body: findBody(fighter, paradeFrames[index % paradeFrames.length]),
  }));

  return {
    description: `The final tournament begins. ${host.name} has booked the arena.`,
    seconds: cinematicSeconds.tournamentOpening,
    shots: [
      {
        startsAt: 0,
        caption: { kind: "name", text: "Tonight", detail: "One arena. One champion." },
        draw: (stage, seconds) => drawClub(stage, seconds, { secondsOfCar: seconds }),
      },
      {
        startsAt: 1.9,
        caption: { kind: "speech", text: "Get me the best. All of them." },
        draw: (stage, seconds) =>
          drawManager(stage, seconds, host, "on-phone", { room: "cityOffice", size: 1.3 }),
      },
      ...parade.map(({ fighter, startsAt, body }, index): Shot => ({
        startsAt,
        caption: {
          kind: "name",
          text: fighter.name,
          detail: `Fights for ${fighter.manager.name}`,
        },
        draw: (stage, seconds) =>
          drawFighter(stage, seconds, body, { isFacingLeft: index % 2 === 1 }),
      })),
      {
        startsAt: paradeEndsAt,
        caption: {
          kind: "title",
          name: "Last man standing",
          title: "The Final Tournament",
          detail: "Whoever manages the champion wins the game",
        },
        draw: (stage, seconds) =>
          drawBackdrop(stage, backdrops.garage, { zoom: 1 + seconds * 0.04 }),
      },
    ],
    flashes: parade.map(({ startsAt }) => ({ at: startsAt, colour: "#ff7fb4" })),
    pictures: [
      backdropsImage,
      closeUpsImage,
      ...listManagerImages(host),
      ...new Set(parade.flatMap(({ body }) => body.pictures)),
    ],
    soundAddress: cinematicSounds.tournamentOpening,
  };
}

// The champion, and then the manager who has just won the game.
export function createChampionCinematic(champion: TournamentFighter): Cinematic {
  const { name, manager } = champion;
  const body = findBody(champion, "cheer-both-arms");
  return {
    description: `${name} is the champion, so ${manager.name} wins the game.`,
    seconds: cinematicSeconds.tournamentChampion,
    shots: [
      {
        startsAt: 0,
        caption: { kind: "name", text: name, detail: "Champion" },
        draw: (stage, seconds) => drawFighter(stage, seconds, body),
      },
      {
        startsAt: 3,
        caption: { kind: "name", text: manager.name, detail: `Manager of ${name}` },
        draw: (stage, seconds) =>
          drawManager(stage, seconds, manager, "toasting", { room: "redOffice" }),
      },
      {
        startsAt: 5,
        caption: {
          kind: "title",
          name: manager.name,
          title: "Domination Victory",
          detail: "The ring is yours",
        },
        draw: (stage, seconds) =>
          drawManager(stage, seconds + 2, manager, "toasting", { room: "redOffice" }),
      },
    ],
    flashes: [0, 0.6, 1.5].map((at) => ({ at, colour: "#ffffff" })),
    pictures: [backdropsImage, ...body.pictures, ...listManagerImages(manager)],
    soundAddress: cinematicSounds.tournamentChampion,
  };
}

// A fighter in one frame: the pictures it takes, how wide he is for his height, and how to draw him. He
// is drawn one unit high, standing on the origin.
type DrawableBody = {
  pictures: GameImage[];
  proportion: number;
  draw(stage: Stage): void;
};

function findBody(fighter: TournamentFighter, frame: FighterFrame): DrawableBody {
  const { portrait, physique } = findFighterLook(fighter.id, fighter);
  if (isAnyBodyPortrait(portrait)) {
    // Proud, but for a roar.
    const head = findHead(portrait, frame === "rampage" ? "rampaging" : "spirit-4");
    const { width, height } = findJointedLayout(physique, frame).bounds;
    return {
      pictures: [findJointedBody(physique), head],
      proportion: width / height,
      draw({ context, findPicture }) {
        context.scale(1 / height, 1 / height);
        drawJointedFighter(context, { physique, head, frame }, findPicture);
      },
    };
  }

  const image = fighterBodies[portrait][frame];
  const proportion = image.attributes.width / image.attributes.height;
  return {
    pictures: [image],
    proportion,
    draw({ context, findPicture }) {
      const picture = findPicture(image);
      if (picture !== undefined) {
        context.drawImage(picture, -proportion / 2, -1, proportion, 1);
      }
    },
  };
}

function listManagerImages({ portrait }: ManagerIdentity): GameImage[] {
  const image = findManagerImage(portrait);
  return image === undefined ? [] : [image];
}

const bodyShare = 0.7;
const feetAt = 0.84;

// Slides in fast, and then creeps closer.
function drawFighter(
  stage: Stage,
  seconds: number,
  body: DrawableBody,
  { isFacingLeft = false }: { isFacingLeft?: boolean } = {},
): void {
  const { context, width, height } = stage;
  drawBackdrop(stage, backdrops.garage, { zoom: 1.1 + seconds * 0.05 });
  darken(stage, 0.35);

  const bodyHeight = height * bodyShare * (1 + seconds * 0.03);
  const bodyWidth = Math.min(width * 0.98, bodyHeight * body.proportion);
  const drawnHeight = bodyWidth / body.proportion;
  const distanceLeft = Math.max(0, 1 - seconds / 0.18) ** 2 * width * 0.4;
  const feetY = height * feetAt;

  context.save();
  context.translate(width / 2 + (isFacingLeft ? distanceLeft : -distanceLeft), feetY);
  if (isFacingLeft) context.scale(-1, 1);
  context.fillStyle = "rgb(0 0 0 / 0.55)";
  context.beginPath();
  context.ellipse(0, 0, bodyWidth * 0.55, height * 0.018, 0, 0, Math.PI * 2);
  context.fill();
  context.scale(drawnHeight, drawnHeight);
  body.draw(stage);
  context.restore();
}

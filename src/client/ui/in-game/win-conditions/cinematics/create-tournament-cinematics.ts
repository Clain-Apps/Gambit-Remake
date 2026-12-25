import { findFighterPortrait } from "@/client/ui/in-game/fighter-art/find-fighter-portrait";
import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { fighterBodies } from "@/client/ui/in-game/fighter-art/fighter-pictures";
import {
  missingArtColour,
  missingArtOutline,
} from "@/client/ui/in-game/fighter-art/missing-art-symbol";
import { describeMissingArt } from "@/client/ui/in-game/fighter-art/painted-poses";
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
  const parade = fighters.map((fighter, index) => {
    const frame = paradeFrames[index % paradeFrames.length];
    return {
      fighter,
      startsAt: paradeStartsAt + index * secondsEach,
      ...findBody(fighter, frame),
    };
  });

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
      ...parade.map(({ fighter, startsAt, image, missingArt }, index): Shot => ({
        startsAt,
        caption: {
          kind: "name",
          text: fighter.name,
          detail: `Fights for ${fighter.manager.name}`,
        },
        draw: (stage, seconds) =>
          drawFighter(stage, seconds, image, { isFacingLeft: index % 2 === 1, missingArt }),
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
      ...new Set(parade.map(({ image }) => image)),
    ],
    soundAddress: cinematicSounds.tournamentOpening,
  };
}

// The champion, and then the manager who has just won the game.
export function createChampionCinematic(champion: TournamentFighter): Cinematic {
  const { name, manager } = champion;
  const { image, missingArt } = findBody(champion, "cheer-both-arms");
  return {
    description: `${name} is the champion, so ${manager.name} wins the game.`,
    seconds: cinematicSeconds.tournamentChampion,
    shots: [
      {
        startsAt: 0,
        caption: { kind: "name", text: name, detail: "Champion" },
        draw: (stage, seconds) => drawFighter(stage, seconds, image, { missingArt }),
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
    pictures: [backdropsImage, image, ...listManagerImages(manager)],
    soundAddress: cinematicSounds.tournamentChampion,
  };
}

function findBody({ id, portrait }: TournamentFighter, frame: FighterFrame) {
  const bodyPortrait = findFighterPortrait(id, portrait);
  return {
    image: fighterBodies[bodyPortrait][frame],
    missingArt: describeMissingArt(bodyPortrait, frame),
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
  image: GameImage,
  { isFacingLeft = false, missingArt }: { isFacingLeft?: boolean; missingArt: string | null },
): void {
  const { context, width, height, findPicture } = stage;
  drawBackdrop(stage, backdrops.garage, { zoom: 1.1 + seconds * 0.05 });
  darken(stage, 0.35);
  const body = findPicture(image);
  if (body === undefined) return;

  const bodyHeight = height * bodyShare * (1 + seconds * 0.03);
  const bodyWidth = Math.min(width * 0.98, (bodyHeight * body.naturalWidth) / body.naturalHeight);
  const drawnHeight = (bodyWidth * body.naturalHeight) / body.naturalWidth;
  const distanceLeft = Math.max(0, 1 - seconds / 0.18) ** 2 * width * 0.4;
  const feetY = height * feetAt;

  context.save();
  context.translate(width / 2 + (isFacingLeft ? distanceLeft : -distanceLeft), feetY);
  if (isFacingLeft) context.scale(-1, 1);
  context.fillStyle = "rgb(0 0 0 / 0.55)";
  context.beginPath();
  context.ellipse(0, 0, bodyWidth * 0.55, height * 0.018, 0, 0, Math.PI * 2);
  context.fill();
  context.drawImage(body, -bodyWidth / 2, -drawnHeight, bodyWidth, drawnHeight);
  context.restore();

  if (missingArt === null) return;
  context.save();
  context.translate(width / 2, feetY - drawnHeight - height * 0.03);
  context.scale(height * 0.0015, height * 0.0015);
  context.strokeStyle = missingArtColour;
  context.lineWidth = 2;
  context.stroke(new Path2D(missingArtOutline));
  context.restore();
}

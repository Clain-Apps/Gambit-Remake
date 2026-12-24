import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import type { VictoryAttempt } from "@/shared-types/game/win-conditions";
import type { Cinematic, Shot, Stage } from "./cinematic";
import {
  backdropsImage,
  closeUps,
  closeUpsImage,
  crewImage,
  findCrewPicture,
  findManagerSheet,
  type CrewPose,
} from "./cinematic-pictures";
import { cinematicSounds } from "./cinematic-sounds";
import { drawManager } from "./draw-managers";
import { drawClub, drawPair, drawPanel } from "./draw-scenery";

// The times follow the sounds: the receiver, the car, the shots and the ringing.
const gunshotsAt = [8.55, 8.74, 9.01, 10.36, 10.55, 11.85];
const lightsOnAt = 8.55;

// One call, every rival, before sunrise. The first rival takes the call when it fails, which says
// nothing about who was really too strong.
export function createSinisterCinematic({
  caller,
  rivals,
  isSuccessful,
}: VictoryAttempt): Cinematic {
  const [firstRival, ...otherRivals] = rivals;

  const opening: Shot[] = [
    {
      startsAt: 0,
      caption: { kind: "name", text: caller.name, detail: "02:14, private line" },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "at-desk", { room: "cityOffice" }),
    },
    {
      startsAt: 1.32,
      draw: (stage, seconds) => drawPanel(stage, closeUps.reachForPhone, { zoom: 1 + seconds }),
    },
    { startsAt: 1.46, draw: (stage) => drawPanel(stage, closeUps.liftReceiver, { zoom: 1.1 }) },
    {
      startsAt: 1.87,
      caption: { kind: "speech", text: "All of them. Tonight." },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "on-phone", { room: "cityOffice", size: 1.4 }),
    },
    { startsAt: 3.4, draw: (stage, seconds) => drawCrew(stage, "listening", seconds) },
    {
      startsAt: 5,
      draw: (stage, seconds) => drawClub(stage, seconds, { secondsOfCar: seconds }),
    },
    {
      startsAt: 7,
      caption: firstRival && { kind: "name", text: firstRival.name },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "at-desk", { room: "redOffice" }),
    },
  ];

  const success: Shot[] = [
    { startsAt: 8.55, draw: (stage, seconds) => drawCrew(stage, "aiming", seconds) },
    ...createTargetShots(otherRivals),
    { startsAt: 12.46, draw: (stage) => drawPanel(stage, closeUps.liftReceiver, { zoom: 1.1 }) },
    { startsAt: 12.95, draw: (stage) => drawPanel(stage, closeUps.reachForPhone, { zoom: 1.1 }) },
    {
      startsAt: 13.5,
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "toasting", { room: "cityOffice" }),
    },
    {
      startsAt: 15.3,
      caption: {
        kind: "title",
        name: caller.name,
        title: "Sinister Victory",
        detail: "The city is yours",
      },
      draw: (stage, seconds) =>
        drawManager(stage, seconds + 1.8, caller, "toasting", { room: "cityOffice" }),
    },
  ];

  const failure: Shot[] = [
    {
      startsAt: 8.55,
      draw: (stage, seconds) =>
        drawPanel(stage, closeUps.twoGuards, { zoom: 1 + seconds * 0.12, share: 0.45 }),
    },
    { startsAt: 9.4, draw: (stage, seconds) => drawCrew(stage, "surrendering", seconds) },
    {
      startsAt: 10.55,
      draw: (stage, seconds) =>
        drawPanel(stage, closeUps.reachForPhone, { zoom: 1.08 + seconds * 0.07 }),
    },
    {
      startsAt: 11.78,
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "on-phone", { room: "cityOffice" }),
    },
    {
      startsAt: 12.56,
      caption: { kind: "speech", text: "You should’ve called first." },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "on-phone", { room: "redOffice" }),
    },
    {
      startsAt: 13.78,
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "alarmed", { room: "cityOffice", size: 1.6 }),
    },
    {
      startsAt: 14.6,
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "toasting", { room: "redOffice" }),
    },
    {
      startsAt: 15.3,
      caption: {
        kind: "title",
        name: caller.name,
        title: "Sinister Victory failed",
        detail: "The game goes on",
      },
      draw: (stage, seconds) =>
        drawManager(stage, seconds + 0.7, firstRival, "toasting", { room: "redOffice" }),
    },
  ];

  return {
    description: `${caller.name} sends a crew after every rival, and ${isSuccessful ? "wins the game" : "fails"}.`,
    seconds: cinematicSeconds.sinister,
    shots: [...opening, ...(isSuccessful ? success : failure)],
    flashes: isSuccessful
      ? gunshotsAt.map((at) => ({ at, colour: "#ffce95" }))
      : [{ at: lightsOnAt, colour: "#ccfaff" }],
    pictures: [
      backdropsImage,
      closeUpsImage,
      crewImage,
      ...[caller, ...rivals].flatMap(({ portrait }) => findManagerSheet(portrait) ?? []),
    ],
    soundAddress: isSuccessful ? cinematicSounds.sinisterSuccess : cinematicSounds.sinisterFailure,
  };
}

// The other rivals share the time between the first shots and the call back. Without any, it is the
// empty office and the street.
function createTargetShots(otherRivals: VictoryAttempt["rivals"]): Shot[] {
  const startsAt = 9.45;
  const endsAt = 12.46;
  if (otherRivals.length === 0) {
    return [
      {
        startsAt,
        draw: (stage, seconds) =>
          drawManager(stage, seconds, undefined, "at-desk", { room: "redOffice" }),
      },
      { startsAt: 10.8, draw: (stage, seconds) => drawClub(stage, seconds, { lights: 0.4 }) },
    ];
  }
  return otherRivals.map((rival, index) => ({
    startsAt: startsAt + (index * (endsAt - startsAt)) / otherRivals.length,
    caption: { kind: "name", text: rival.name },
    draw: (stage, seconds) =>
      drawManager(stage, seconds, rival, "alarmed", {
        room: index % 2 === 0 ? "garage" : "redOffice",
      }),
  }));
}

function drawCrew(stage: Stage, pose: CrewPose, seconds: number): void {
  drawPair(
    stage,
    [findCrewPicture("gunman", pose), findCrewPicture("bruiser", pose)],
    1 + seconds * 0.04,
  );
}

import { portraitPictures } from "@/client/ui/in-game/portraits/portrait-pictures";
import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import type { VictoryAttempt } from "@/shared-types/game/win-conditions";
import type { Cinematic, Shot } from "./cinematic";
import {
  backdrops,
  backdropsImage,
  closeUps,
  closeUpsImage,
  findManagerImage,
} from "./cinematic-pictures";
import { cinematicSounds } from "./cinematic-sounds";
import { drawManager } from "./draw-managers";
import { drawClub, drawPanel, drawPortraitPanel } from "./draw-scenery";

// Buys the whole city before the banks open. The lights of the club go out, or they stay on. As in the
// Sinister one, the rival on screen is not a hint about who stopped it.
export function createWealthCinematic({ caller, rivals, isSuccessful }: VictoryAttempt): Cinematic {
  const [firstRival] = rivals;

  const opening: Shot[] = [
    {
      startsAt: 0,
      caption: { kind: "name", text: caller.name, detail: "Every debt, every deed" },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "at-desk", { room: "cityOffice" }),
    },
    {
      startsAt: 2,
      caption: { kind: "speech", text: "Sign here, and the city is for sale." },
      draw: (stage, seconds) =>
        drawPortraitPanel(stage, portraitPictures.lawyer, backdrops.redOffice, 1 + seconds * 0.05),
    },
    {
      startsAt: 4,
      draw: (stage, seconds) => drawPanel(stage, closeUps.liftReceiver, { zoom: 1 + seconds / 8 }),
    },
    {
      startsAt: 4.8,
      caption: { kind: "speech", text: "Buy them out. Every last one." },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "on-phone", { room: "cityOffice", size: 1.4 }),
    },
    { startsAt: 6.8, draw: (stage, seconds) => drawClub(stage, seconds) },
    {
      startsAt: 8.3,
      caption: firstRival && { kind: "name", text: firstRival.name },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "at-desk", { room: "redOffice" }),
    },
  ];

  const success: Shot[] = [
    {
      startsAt: 10,
      draw: (stage, seconds) =>
        drawClub(stage, seconds + 3.2, { lights: readFailingLight(seconds) }),
    },
    {
      startsAt: 11.6,
      caption: firstRival && { kind: "speech", text: "What do you mean, sold?" },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "alarmed", { room: "redOffice", size: 1.4 }),
    },
    {
      startsAt: 13.2,
      caption: {
        kind: "title",
        name: caller.name,
        title: "Wealth Victory",
        detail: "Everything has a price",
      },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "toasting", { room: "cityOffice" }),
    },
  ];

  const failure: Shot[] = [
    {
      startsAt: 10,
      caption: { kind: "speech", text: "Your money’s no good here." },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "on-phone", { room: "redOffice", size: 1.3 }),
    },
    {
      startsAt: 11.6,
      draw: (stage, seconds) =>
        drawManager(stage, seconds, caller, "alarmed", { room: "cityOffice", size: 1.5 }),
    },
    {
      startsAt: 13.2,
      caption: {
        kind: "title",
        name: caller.name,
        title: "Wealth Victory failed",
        detail: "The game goes on",
      },
      draw: (stage, seconds) =>
        drawManager(stage, seconds, firstRival, "toasting", { room: "redOffice" }),
    },
  ];

  return {
    description: `${caller.name} tries to buy out every rival, and ${isSuccessful ? "wins the game" : "fails"}.`,
    seconds: cinematicSeconds.wealth,
    shots: [...opening, ...(isSuccessful ? success : failure)],
    flashes: [],
    pictures: [
      backdropsImage,
      closeUpsImage,
      portraitPictures.lawyer,
      ...[caller, firstRival].flatMap(
        (manager) => findManagerImage(manager?.portrait ?? null) ?? [],
      ),
    ],
    soundAddress: isSuccessful ? cinematicSounds.wealthSuccess : cinematicSounds.wealthFailure,
  };
}

// The neon stutters twice, and then it is dark.
function readFailingLight(seconds: number): number {
  if (seconds < 0.4 || (seconds > 0.5 && seconds < 0.8)) return 1;
  return seconds < 0.9 ? 0.35 : 0.08;
}

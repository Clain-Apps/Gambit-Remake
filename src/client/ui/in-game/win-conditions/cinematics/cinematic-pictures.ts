import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import { portraitPictures } from "@/client/ui/in-game/portraits/portrait-pictures";
import type { ManagerPortrait, PortraitName } from "@/shared-types/game/portrait";
import backdropsSheet from "./pictures/backdrops.webp";
import closeUpsSheet from "./pictures/close-ups.webp";
import crewSheet from "./pictures/crew-poses.webp";
import manager01 from "./pictures/manager-01-poses.webp";
import manager02 from "./pictures/manager-02-poses.webp";
import manager03 from "./pictures/manager-03-poses.webp";
import manager04 from "./pictures/manager-04-poses.webp";

// One picture out of a sheet that is divided evenly.
export type SheetPicture = {
  image: GameImage;
  columns: number;
  rows: number;
  column: number;
  row: number;
};

function registerSheet(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "in-game", isReadyMade: true });
}

// The four pictures of a two by two sheet, in reading order.
function cutIntoFour(image: GameImage): SheetPicture[] {
  return [0, 1, 2, 3].map((index) => ({
    image,
    columns: 2,
    rows: 2,
    column: index % 2,
    row: Math.floor(index / 2),
  }));
}

export const backdropsImage = registerSheet(backdropsSheet);
const [cityOffice, clubEntrance, garage, redOffice] = cutIntoFour(backdropsImage);
export const backdrops = { cityOffice, clubEntrance, garage, redOffice };

export const closeUpsImage = registerSheet(closeUpsSheet);
const [reachForPhone, liftReceiver, car, twoGuards] = cutIntoFour(closeUpsImage);
export const closeUps = { reachForPhone, liftReceiver, car, twoGuards };

const crewPoseColumns = { listening: 0, aiming: 1, surrendering: 2 };
export type CrewPose = keyof typeof crewPoseColumns;

// Nobody's real employees, because who works for whom is a secret. These two stand in for any crew.
const crewRows = { bruiser: 1, gunman: 2 };
export type CrewMember = keyof typeof crewRows;

export const crewImage = registerSheet(crewSheet);
export function findCrewPicture(member: CrewMember, pose: CrewPose): SheetPicture {
  return {
    image: crewImage,
    columns: 3,
    rows: 3,
    column: crewPoseColumns[pose],
    row: crewRows[member],
  };
}

// Only the managers who have been painted in every pose.
const managerSheets: Partial<Record<ManagerPortrait, GameImage>> = {
  "manager-01": registerSheet(manager01),
  "manager-02": registerSheet(manager02),
  "manager-03": registerSheet(manager03),
  "manager-04": registerSheet(manager04),
};

export type ManagerPose = "at-desk" | "on-phone" | "alarmed" | "toasting";
const managerPoses: ManagerPose[] = ["at-desk", "on-phone", "alarmed", "toasting"];

// The one picture a film needs of a manager: every pose, or else just their portrait.
export function findManagerImage(portrait: PortraitName | null): GameImage | undefined {
  if (portrait === null) return undefined;
  return managerSheets[portrait as ManagerPortrait] ?? portraitPictures[portrait];
}

// Undefined for a manager who has only a portrait.
export function findManagerPicture(
  portrait: PortraitName | null,
  pose: ManagerPose,
): SheetPicture | undefined {
  const sheet = managerSheets[portrait as ManagerPortrait];
  return sheet && cutIntoFour(sheet)[managerPoses.indexOf(pose)];
}

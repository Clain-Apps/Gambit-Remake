import type { StaticImageData } from "next/image";
import { registerImage } from "@/client/asset-preloading/game-image";
import scheduleBanner from "./banners/schedule.webp";
import surveillanceBanner from "./banners/surveillance.webp";
import evidenceFolder from "./desk/evidence-folder.webp";
import intelBinder from "./desk/intel-binder.webp";
import loanAgreement from "./desk/loan-agreement.webp";
import loanSharkCard from "./desk/loan-shark-card.webp";
import newspaper from "./desk/newspaper.webp";
import phone from "./desk/phone.webp";
import staffClipboard from "./desk/staff-clipboard.webp";
import heldCaseFile from "./held-up/case-file.webp";
import heldClipboard from "./held-up/clipboard.webp";
import heldNewspaper from "./held-up/newspaper.webp";
import heldPhone from "./held-up/phone.webp";
import lampOff from "./icons/lamp-off.webp";
import lampOn from "./icons/lamp-on.webp";
import shark from "./icons/shark.webp";
import office from "./office.webp";
import paper from "./sheets/paper.webp";
import steel from "./sheets/steel.webp";

function registerIcon(source: StaticImageData) {
  return registerImage({ source, neededFor: "game-start", width: 48 });
}

function registerDeskObject(source: StaticImageData) {
  return registerImage({ source, neededFor: "game-start", width: 320 });
}

export const officeIcons = {
  lampOn: registerIcon(lampOn),
  lampOff: registerIcon(lampOff),
};

// The empty office: the wall, the monitor with nothing on its page, and the bare desk.
export const officePicture = registerImage({
  source: office,
  neededFor: "game-start",
  width: 852,
});

// Cut out, so that each one lies on the desk by itself.
export const deskPictures = {
  newspaper: registerDeskObject(newspaper),
  staffClipboard: registerDeskObject(staffClipboard),
  phone: registerDeskObject(phone),
  intelBinder: registerDeskObject(intelBinder),
  evidenceFolder: registerDeskObject(evidenceFolder),
  loanSharkCard: registerDeskObject(loanSharkCard),
};

function registerBanner(source: StaticImageData) {
  return registerImage({ source, neededFor: "in-game", width: 640 });
}

export const bannerPictures = {
  surveillance: registerBanner(surveillanceBanner),
  schedule: registerBanner(scheduleBanner),
};

function registerSheet(source: StaticImageData) {
  return registerImage({ source, neededFor: "in-game", width: 736 });
}

// What each page of the office is printed on, drawn close up.
export const sheetPictures = {
  phone: registerSheet(heldPhone),
  caseFile: registerSheet(heldCaseFile),
  clipboard: registerSheet(heldClipboard),
  newspaper: registerSheet(heldNewspaper),
  paper: registerSheet(paper),
  steel: registerSheet(steel),
};

export const sharkPicture = registerImage({ source: shark, neededFor: "in-game", width: 96 });
export const loanAgreementPicture = registerImage({
  source: loanAgreement,
  neededFor: "in-game",
  width: 96,
});

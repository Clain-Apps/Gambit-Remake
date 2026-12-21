import type { StaticImageData } from "next/image";
import { registerImage } from "@/client/asset-preloading/game-image";
import contactsBanner from "./banners/contacts.webp";
import scheduleBanner from "./banners/schedule.webp";
import surveillanceBanner from "./banners/surveillance.webp";
import tonightBanner from "./banners/tonight.webp";
import ashtray from "./desk/ashtray.webp";
import binder from "./desk/binder.webp";
import clipboard from "./desk/clipboard.webp";
import evidenceEnvelope from "./desk/evidence-envelope.webp";
import loanAgreement from "./desk/loan-agreement.webp";
import loanSharkCard from "./desk/loan-shark-card.webp";
import newspaper from "./desk/newspaper.webp";
import phone from "./desk/phone.webp";
import heldCaseFile from "./held-up/case-file.webp";
import heldClipboard from "./held-up/clipboard.webp";
import heldNewspaper from "./held-up/newspaper.webp";
import heldPhone from "./held-up/phone.webp";
import chipsIvory from "./icons/chips-ivory.webp";
import chipsRed from "./icons/chips-red.webp";
import chipsTeal from "./icons/chips-teal.webp";
import lampOff from "./icons/lamp-off.webp";
import lampOn from "./icons/lamp-on.webp";
import money from "./icons/money.webp";
import myActions from "./icons/my-actions.webp";
import shark from "./icons/shark.webp";
import stopwatch from "./icons/stopwatch.webp";
import officeBackground from "./office-background.webp";
import paper from "./sheets/paper.webp";
import steel from "./sheets/steel.webp";

function registerIcon(source: StaticImageData) {
  return registerImage({ source, neededFor: "game-start", width: 48 });
}

function registerDeskObject(source: StaticImageData) {
  return registerImage({ source, neededFor: "game-start", width: 192 });
}

// The office is never drawn wider than 46rem.
const officeWidth = 736;

export const officeIcons = {
  lampOn: registerIcon(lampOn),
  lampOff: registerIcon(lampOff),
  money: registerIcon(money),
  myActions: registerIcon(myActions),
  stopwatch: registerIcon(stopwatch),
  chips: {
    small: registerIcon(chipsIvory),
    medium: registerIcon(chipsTeal),
    large: registerIcon(chipsRed),
  },
};

export const officeBackgroundPicture = registerImage({
  source: officeBackground,
  neededFor: "game-start",
  width: officeWidth,
});

export const deskPictures = {
  newspaper: registerDeskObject(newspaper),
  clipboard: registerDeskObject(clipboard),
  binder: registerDeskObject(binder),
  phone: registerDeskObject(phone),
  loanSharkCard: registerDeskObject(loanSharkCard),
  loanAgreement: registerDeskObject(loanAgreement),
  evidenceEnvelope: registerDeskObject(evidenceEnvelope),
  ashtray: registerDeskObject(ashtray),
};

function registerBanner(source: StaticImageData, neededFor: "game-start" | "in-game") {
  return registerImage({ source, neededFor, width: 640 });
}

export const bannerPictures = {
  tonight: registerBanner(tonightBanner, "game-start"),
  contacts: registerBanner(contactsBanner, "in-game"),
  surveillance: registerBanner(surveillanceBanner, "in-game"),
  schedule: registerBanner(scheduleBanner, "in-game"),
};

function registerSheet(source: StaticImageData) {
  return registerImage({ source, neededFor: "in-game", width: officeWidth });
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

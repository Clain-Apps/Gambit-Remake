import calendar from "./desk/calendar.webp";
import clock from "./desk/clock.webp";
import whiskey from "./desk/whiskey.webp";
import ashtray from "./desk/ashtray.webp";
import smoker from "./desk/smoker.webp";
import notes from "./desk/notes.webp";
import bundles from "./desk/bundles.webp";
import pile from "./desk/pile.webp";
import briefcase from "./desk/briefcase.webp";
import safe from "./desk/safe.webp";
import wallet from "./desk/wallet.webp";
import type { StaticImageData } from "next/image";
import { registerImage } from "@/client/asset-preloading/game-image";
import albumCover from "./desk/album-cover.webp";
import evidenceFolder from "./desk/evidence-folder.webp";
import loanSharkCard from "./desk/loan-shark-card.webp";
import newspaper from "./desk/newspaper.webp";
import phone from "./desk/phone.webp";
import staffClipboard from "./desk/staff-clipboard.webp";
import fighterCardConcrete from "./fighter-card-concrete.webp";
import albumSpread from "./held-up/album-spread.webp";
import heldCaseFile from "./held-up/case-file.webp";
import howToWinSign from "./how-to-win-sign.webp";
import lampOff from "./icons/lamp-off.webp";
import lampOn from "./icons/lamp-on.webp";
import lenderFriendly from "./lender/lender-friendly.webp";
import lenderFurious from "./lender/lender-furious.webp";
import lenderImpatient from "./lender/lender-impatient.webp";
import office from "./office.webp";
import writingDesk from "./writing-desk.webp";
import monitor from "./monitor.webp";
import keyboard from "./keyboard.webp";
import mouse from "./mouse.webp";
import deskLamp from "./desk-lamp.webp";
import victoryPlaque from "./sheets/victory-plaque.webp";
import goldDomination from "./victories/gold-domination.webp";
import goldSinister from "./victories/gold-sinister.webp";
import goldWealth from "./victories/gold-wealth.webp";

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

export const writingDeskPicture = registerImage({
  source: writingDesk,
  neededFor: "game-start",
  width: 852,
});
export const computerPictures = {
  monitor: registerImage({ source: monitor, neededFor: "game-start", width: 620 }),
  keyboard: registerImage({ source: keyboard, neededFor: "game-start", width: 390 }),
  mouse: registerDeskObject(mouse),
};
export const deskLampPicture = registerDeskObject(deskLamp);

export const officePicture = registerImage({
  source: office,
  neededFor: "game-start",
  width: 852,
});

// Hangs on the wall as its own picture, so that the styles can turn it to lie against the wall.
export const howToWinSignPicture = registerImage({
  source: howToWinSign,
  neededFor: "game-start",
  width: 324,
});

// Behind each fighter on the monitor.
export const fighterCardPicture = registerImage({
  source: fighterCardConcrete,
  neededFor: "game-start",
  width: 320,
});

// Sharp enough to be read in the hand too.
function registerLiftedObject(source: StaticImageData) {
  return registerImage({ source, neededFor: "game-start", width: 450 });
}

// Cut out, so that each one lies on the desk by itself.
export const deskPictures = {
  calendar: registerDeskObject(calendar),
  clock: registerDeskObject(clock),
  whiskey: registerDeskObject(whiskey),
  ashtray: registerDeskObject(ashtray),
  smoker: registerDeskObject(smoker),
  notes: registerDeskObject(notes),
  bundles: registerDeskObject(bundles),
  pile: registerDeskObject(pile),
  briefcase: registerDeskObject(briefcase),
  safe: registerDeskObject(safe),
  wallet: registerDeskObject(wallet),
  newspaper: registerLiftedObject(newspaper),
  staffClipboard: registerLiftedObject(staffClipboard),
  phone: registerLiftedObject(phone),
  // The same for both albums, with the title printed on by the styles.
  albumCover: registerDeskObject(albumCover),
  evidenceFolder: registerDeskObject(evidenceFolder),
  loanSharkCard: registerDeskObject(loanSharkCard),
};

function registerSheet(source: StaticImageData) {
  return registerImage({ source, neededFor: "in-game", width: 736 });
}

// What each page of the office is printed on, drawn close up.
export const sheetPictures = {
  caseFile: registerSheet(heldCaseFile),
  albumSpread: registerSheet(albumSpread),
  plaque: registerSheet(victoryPlaque),
};

function registerSmallPicture(source: StaticImageData) {
  return registerImage({ source, neededFor: "in-game", width: 96 });
}

// The loan shark, by how he feels about being paid.
export const lenderPictures = {
  friendly: registerSmallPicture(lenderFriendly),
  impatient: registerSmallPicture(lenderImpatient),
  furious: registerSmallPicture(lenderFurious),
};

export const goldVictoryPictures = {
  "wealth-victory": registerSmallPicture(goldWealth),
  "sinister-victory": registerSmallPicture(goldSinister),
  "domination-victory": registerSmallPicture(goldDomination),
};

import { expect, it } from "vitest";
import { chooseWayToPlay } from "./choose-way-to-play";

const androidChrome =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const androidInsideAnotherApp = androidChrome.replace("; K)", "; K; wv)");
const iPhoneSafari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const iPhoneInsideAnotherApp = iPhoneSafari.replace(" Safari/604.1", "");
const computerChrome = androidChrome.replace("Linux; Android 10; K", "Windows NT 10.0; Win64; x64");
const macSafari = iPhoneSafari.replace("iPhone; CPU iPhone OS 18_0 like Mac OS X", "Macintosh");

function chooseFor(situation: Partial<Parameters<typeof chooseWayToPlay>[0]>) {
  return chooseWayToPlay({
    isOpenAsApp: false,
    wasJustInstalled: false,
    hasBrowserOffer: false,
    isSecure: true,
    userAgent: computerChrome,
    touchPoints: 0,
    ...situation,
  });
}

it("lets a player in once Gambit is open as an app", () => {
  expect(chooseFor({ isOpenAsApp: true, userAgent: androidChrome })).toBe("enter");
  expect(chooseFor({ isOpenAsApp: true, userAgent: iPhoneSafari })).toBe("enter");
});

it("asks phones to install it first", () => {
  expect(chooseFor({ userAgent: androidChrome })).toBe("install-from-browser-menu");
  expect(chooseFor({ userAgent: iPhoneSafari })).toBe("install-from-share-menu");
  expect(chooseFor({ userAgent: macSafari, touchPoints: 5 })).toBe("install-from-share-menu");
});

it("uses the browser's own offer when there is one", () => {
  expect(chooseFor({ hasBrowserOffer: true })).toBe("install-from-browser-offer");
  expect(chooseFor({ hasBrowserOffer: true, userAgent: androidChrome })).toBe(
    "install-from-browser-offer",
  );
});

it("sends a player who has just installed it to the app", () => {
  expect(chooseFor({ wasJustInstalled: true })).toBe("open-the-installed-app");
});

it("lets a player in where it cannot be installed", () => {
  expect(chooseFor({})).toBe("enter");
  expect(chooseFor({ userAgent: macSafari })).toBe("enter");
  expect(chooseFor({ userAgent: androidChrome, isSecure: false })).toBe("enter");
  expect(chooseFor({ userAgent: androidInsideAnotherApp })).toBe("enter");
  expect(chooseFor({ userAgent: iPhoneInsideAnotherApp })).toBe("enter");
});

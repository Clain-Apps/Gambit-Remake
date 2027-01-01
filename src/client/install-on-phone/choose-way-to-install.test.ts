import { expect, it } from "vitest";
import { chooseWayToInstall } from "./choose-way-to-install";

const androidChrome =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const androidInsideAnotherApp = androidChrome.replace("; K)", "; K; wv)");
const iPhoneSafari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const iPhoneInsideAnotherApp = iPhoneSafari.replace(" Safari/604.1", "");
const computerChrome = androidChrome.replace("Linux; Android 10; K", "Windows NT 10.0; Win64; x64");
const macSafari = iPhoneSafari.replace("iPhone; CPU iPhone OS 18_0 like Mac OS X", "Macintosh");

function chooseFor(situation: Partial<Parameters<typeof chooseWayToInstall>[0]>) {
  return chooseWayToInstall({
    isOpenAsApp: false,
    wasJustInstalled: false,
    hasBrowserOffer: false,
    isSecure: true,
    userAgent: computerChrome,
    touchPoints: 0,
    ...situation,
  });
}

it("offers nothing once Gambit is open as an app", () => {
  expect(chooseFor({ isOpenAsApp: true, userAgent: androidChrome })).toBe("none");
  expect(chooseFor({ isOpenAsApp: true, userAgent: iPhoneSafari })).toBe("none");
});

it("says how each phone's browser does it", () => {
  expect(chooseFor({ userAgent: androidChrome })).toBe("browser-menu");
  expect(chooseFor({ userAgent: iPhoneSafari })).toBe("share-menu");
  expect(chooseFor({ userAgent: macSafari, touchPoints: 5 })).toBe("share-menu");
});

it("uses the browser's own offer when there is one", () => {
  expect(chooseFor({ hasBrowserOffer: true })).toBe("browser-offer");
  expect(chooseFor({ hasBrowserOffer: true, userAgent: androidChrome })).toBe("browser-offer");
});

it("tells a player who has just installed it", () => {
  expect(chooseFor({ wasJustInstalled: true })).toBe("already-installed");
});

it("points somebody inside a chat app to their browser", () => {
  expect(chooseFor({ userAgent: androidInsideAnotherApp })).toBe("open-in-browser");
  expect(chooseFor({ userAgent: iPhoneInsideAnotherApp })).toBe("open-in-browser");
});

it("offers nothing where it cannot be installed", () => {
  expect(chooseFor({})).toBe("none");
  expect(chooseFor({ userAgent: macSafari })).toBe("none");
  expect(chooseFor({ userAgent: androidChrome, isSecure: false })).toBe("none");
});

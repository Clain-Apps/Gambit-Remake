import { expect, it } from "vitest";
import { couldBeGameDisplay } from "./could-be-game-display";

it.each([
  ["a phone", true, 390, 844, false],
  ["a phone on its side", true, 932, 430, false],
  ["a tablet", true, 768, 1024, true],
  ["a television", false, 960, 540, true],
  ["a television that reports touch", true, 960, 540, true],
  ["a computer", false, 1920, 1080, true],
  ["a small screen with a mouse", false, 800, 480, true],
])("decides for %s", (_device, isMainlyTouched, screenWidth, screenHeight, expected) => {
  expect(couldBeGameDisplay({ isMainlyTouched, screenWidth, screenHeight })).toBe(expected);
});

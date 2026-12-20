import { expect, it } from "vitest";
import { readText } from "./read-text";

it("trims text", () => {
  expect(readText("  Alice ", 24)).toBe("Alice");
});

it("refuses anything that is not text, is blank or is too long", () => {
  expect(readText(42, 24)).toBeUndefined();
  expect(readText("   ", 24)).toBeUndefined();
  expect(readText("a".repeat(25), 24)).toBeUndefined();
});

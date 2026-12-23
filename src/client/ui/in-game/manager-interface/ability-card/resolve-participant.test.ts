import { describe, expect, it } from "vitest";
import { resolveParticipant } from "./resolve-participant";

const nobodyChosen = { fixedId: undefined, chosenId: undefined };
const busy = { reason: "Busy." };

describe("who fills one side of an ability", () => {
  it("is nobody without options, the only option, or nobody again when there is a choice", () => {
    const explainBlock = () => null;
    expect(resolveParticipant({ ...nobodyChosen, eligibleIds: [], explainBlock })).toEqual({
      optionIds: [],
    });
    expect(resolveParticipant({ ...nobodyChosen, eligibleIds: ["a"], explainBlock })).toEqual({
      personId: "a",
      optionIds: [],
    });
    expect(resolveParticipant({ ...nobodyChosen, eligibleIds: ["a", "b"], explainBlock })).toEqual({
      optionIds: ["a", "b"],
    });
  });

  it("stays the person whose card it was opened from, even when they cannot take part", () => {
    expect(
      resolveParticipant({
        fixedId: "a",
        chosenId: undefined,
        eligibleIds: ["b"],
        explainBlock: () => busy,
      }),
    ).toEqual({ personId: "a", block: busy, optionIds: [] });
  });

  it("keeps a choice while it is valid, and lets it be changed", () => {
    expect(
      resolveParticipant({
        fixedId: undefined,
        chosenId: "b",
        eligibleIds: ["a", "b"],
        explainBlock: () => null,
      }),
    ).toEqual({ personId: "b", optionIds: ["a", "b"] });
  });

  it("never replaces a choice that is no longer valid, even with the only person left", () => {
    expect(
      resolveParticipant({
        fixedId: undefined,
        chosenId: "b",
        eligibleIds: ["a"],
        explainBlock: () => busy,
      }),
    ).toEqual({ block: busy, optionIds: ["a"] });
  });
});

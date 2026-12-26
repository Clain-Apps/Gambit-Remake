import { expect, it } from "vitest";
import {
  managerPortraits,
  professionalPortraits,
  type AnyPortrait,
} from "@/shared-types/game/portrait";
import type { Player } from "@/shared-types/player";
import { createPlayerGameView } from "./create-player-game-view";
import { dealManagerPortraits, dealProfessionalPortrait } from "./deal-portraits";
import { setUpGame } from "./game-setup/set-up-game";
import { setUpNewWeek } from "./week-loop/set-up-new-week";

function createGame() {
  return setUpGame([
    { id: "alice-id", name: "Alice" },
    { id: "bob-id", name: "Bob" },
  ]);
}

it("repeats no professional's face until its pool has run out", () => {
  const gameState = createGame();
  const professionals = gameState.professionals.slice(0, professionalPortraits.length);
  for (const professional of professionals) dealProfessionalPortrait(gameState, professional);
  expect(new Set(professionals.map(({ portrait }) => portrait)).size).toBe(
    professionalPortraits.length,
  );
});

it("gives a professional a face that suits their work while one is free", () => {
  const gameState = createGame();
  const lawyer = gameState.professionals.find(({ profession }) => profession === "Lawyer")!;
  dealProfessionalPortrait(gameState, lawyer);
  expect(lawyer.portrait).toBe("lawyer");
});

it("keeps every face while nobody trains, and shows every player the same one", () => {
  const gameState = createGame();
  const facesSeen = new Map<string, AnyPortrait>();

  function checkFace({ id, portrait }: { id: string; portrait: AnyPortrait | null }): void {
    expect(portrait).not.toBeNull();
    expect(facesSeen.get(id) ?? portrait).toEqual(portrait);
    facesSeen.set(id, portrait!);
  }

  for (let week = 1; week <= 30; week += 1) {
    setUpNewWeek(gameState);
    for (const playerId of ["alice-id", "bob-id"]) {
      const { players, weekFighters, office } = createPlayerGameView(gameState, playerId);
      const { fighters, jobSeekers, rivals } = office;
      [...players, ...weekFighters, ...fighters, ...jobSeekers, ...rivals].forEach(checkFace);
    }
  }
  expect(facesSeen.get("alice-id")).not.toBe(facesSeen.get("bob-id"));
});

it("gives eight managers eight different faces", () => {
  const players: Player[] = managerPortraits.map((portrait) => ({ id: portrait, name: portrait }));
  expect(dealManagerPortraits(players).toSorted()).toEqual([...managerPortraits]);
});

it("gives players the managers they chose, and nobody else the same one", () => {
  const players: Player[] = managerPortraits.map((portrait) => ({ id: portrait, name: portrait }));
  const choosers = players.with(5, { ...players[5], chosenManager: "manager-02" });
  const dealt = dealManagerPortraits(choosers);
  expect(dealt[5]).toBe("manager-02");
  expect(dealt.toSorted()).toEqual([...managerPortraits]);
});

it("still gives everybody a face when there are more players than managers", () => {
  const players = Array.from({ length: 11 }, (_, index) => ({ id: `${index}`, name: "Someone" }));
  expect(dealManagerPortraits(players).every((portrait) => portrait !== undefined)).toBe(true);
});

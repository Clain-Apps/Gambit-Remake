import { expect, it } from "vitest";
import { fighterPortraits, professionalPortraits } from "@/shared-types/game/portrait";
import { createPlayerGameView } from "./create-player-game-view";
import { dealFighterPortrait, dealProfessionalPortrait } from "./deal-portraits";
import { setUpGame } from "./game-setup/set-up-game";
import { setUpNewWeek } from "./week-loop/set-up-new-week";

function createGame() {
  return setUpGame("alice-id", [
    { id: "alice-id", name: "Alice" },
    { id: "bob-id", name: "Bob" },
  ]);
}

it("repeats no face until its pool has run out", () => {
  const gameState = createGame();
  const fighters = gameState.fighters.slice(0, fighterPortraits.length + 1);
  for (const fighter of fighters) dealFighterPortrait(gameState, fighter);
  const portraits = fighters.map(({ portrait }) => portrait);
  expect(new Set(portraits.slice(0, -1)).size).toBe(fighterPortraits.length);
  expect(portraits.slice(0, -1)).toContain(portraits.at(-1));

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

it("keeps every face for the whole game, and shows every player the same one", () => {
  const gameState = createGame();
  const facesSeen = new Map<string, string>();

  function checkFace({ id, portrait }: { id: string; portrait: string | null }): void {
    expect(portrait).not.toBeNull();
    expect(facesSeen.get(id) ?? portrait).toBe(portrait);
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

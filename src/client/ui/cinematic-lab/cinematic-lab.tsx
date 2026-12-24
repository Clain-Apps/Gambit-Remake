"use client";

import { useState } from "react";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import type { Cinematic } from "@/client/ui/in-game/win-conditions/cinematics/cinematic";
import { CinematicScreen } from "@/client/ui/in-game/win-conditions/cinematics/cinematic-screen";
import { createSinisterCinematic } from "@/client/ui/in-game/win-conditions/cinematics/create-sinister-cinematic";
import {
  createChampionCinematic,
  createTournamentOpening,
} from "@/client/ui/in-game/win-conditions/cinematics/create-tournament-cinematics";
import { createWealthCinematic } from "@/client/ui/in-game/win-conditions/cinematics/create-wealth-cinematic";
import { fighterPortraits } from "@/shared-types/game/portrait";
import type {
  ManagerIdentity,
  TournamentFighter,
  TournamentMatch,
  VictoryAttempt,
} from "@/shared-types/game/win-conditions";
import styles from "./cinematic-lab.module.scss";

const managers: ManagerIdentity[] = [
  { id: "vesper", name: "Vesper", portrait: "manager-02" },
  { id: "bruno", name: "Bruno", portrait: "manager-01" },
  { id: "nico", name: "Nico", portrait: "manager-03" },
  // Has no pose art yet, so the films show his portrait.
  { id: "sol", name: "Sol", portrait: "manager-08" },
];

const fighters = ["Seth", "Robert", "Lee", "Omar", "Victor", "Hugh", "Dexter", "Ivan"].map(
  (name, index): TournamentFighter => ({
    id: name.toLowerCase(),
    name,
    portrait: fighterPortraits[index % fighterPortraits.length],
    physique: { size: index % 5, tone: (index * 2) % 5 },
    manager: managers[index % managers.length],
  }),
);

const quarterFinals = [0, 2, 4, 6].map((first): TournamentMatch => ({
  round: "quarter-final",
  fighters: [fighters[first], fighters[first + 1]],
  winnerId: null,
}));

function createAttempt(kind: VictoryAttempt["kind"], isSuccessful: boolean): VictoryAttempt {
  const [caller, ...rivals] = managers;
  return { id: "lab", kind, caller, rivals, isSuccessful };
}

const cinematics: Record<string, () => Cinematic> = {
  "Sinister, won": () => createSinisterCinematic(createAttempt("sinister", true)),
  "Sinister, failed": () => createSinisterCinematic(createAttempt("sinister", false)),
  "Wealth, won": () => createWealthCinematic(createAttempt("wealth", true)),
  "Wealth, failed": () => createWealthCinematic(createAttempt("wealth", false)),
  "Tournament opening": () =>
    createTournamentOpening({ host: managers[0], matches: quarterFinals }),
  "Tournament champion": () => createChampionCinematic(fighters[0]),
};

// Plays any end-game cinematic with made-up people, from any second.
export function CinematicLab() {
  const [startSeconds, setStartSeconds] = useState(0);
  const [showing, setShowing] = useState<{ number: number; name: string }>();

  return (
    <div className={styles.lab}>
      <div className={styles.controls}>
        <DevPageHeader title="Cinematic lab" backTo="/dashboard" />
        {Object.keys(cinematics).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={showing?.name === name}
            onClick={() => setShowing({ number: (showing?.number ?? 0) + 1, name })}
          >
            {name}
          </button>
        ))}
        <label className={styles.start}>
          Start at second
          <input
            type="number"
            min={0}
            max={18}
            value={startSeconds}
            onChange={({ target }) => setStartSeconds(Math.max(0, Number(target.value)))}
          />
        </label>
      </div>
      {showing && (
        <CinematicScreen
          key={showing.number}
          cinematic={cinematics[showing.name]()}
          millisecondsSinceStart={startSeconds * 1000}
        />
      )}
    </div>
  );
}

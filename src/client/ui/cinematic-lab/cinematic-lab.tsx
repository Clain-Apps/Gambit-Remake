"use client";

import { useState } from "react";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import { sampleLooks } from "@/client/ui/dev-dashboard/sample-looks";
import { TournamentBracket } from "@/client/ui/in-game/win-conditions/final-tournament/tournament-bracket";
import type { Cinematic } from "@/client/ui/in-game/win-conditions/cinematics/cinematic";
import { CinematicScreen } from "@/client/ui/in-game/win-conditions/cinematics/cinematic-screen";
import { createSinisterCinematic } from "@/client/ui/in-game/win-conditions/cinematics/create-sinister-cinematic";
import {
  createChampionCinematic,
  createTournamentOpening,
} from "@/client/ui/in-game/win-conditions/cinematics/create-tournament-cinematics";
import { createWealthCinematic } from "@/client/ui/in-game/win-conditions/cinematics/create-wealth-cinematic";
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
    portrait: Object.values(sampleLooks)[index % Object.keys(sampleLooks).length],
    manager: managers[index % managers.length],
  }),
);

const quarterFinals = [0, 2, 4, 6].map((first): TournamentMatch => ({
  round: "quarter-final",
  fighters: [fighters[first], fighters[first + 1]],
  winnerId: null,
}));

const boardMoments = {
  "Board, start": 0,
  "Board, semi finals": 4,
  "Board, the final": 6,
  "Board, champion": 7,
} as const;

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

// Plays any end-game cinematic with made-up people, from any second, and the tournament board.
export function CinematicLab() {
  const [startSeconds, setStartSeconds] = useState(0);
  const [showing, setShowing] = useState<{ number: number; name: string }>();
  const [isLandscape, setIsLandscape] = useState(false);
  const boardMoment =
    showing === undefined ? undefined : boardMoments[showing.name as keyof typeof boardMoments];

  return (
    <div className={styles.lab} data-landscape={isLandscape || undefined}>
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
        {Object.keys(boardMoments).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={showing?.name === name}
            onClick={() => setShowing({ number: (showing?.number ?? 0) + 1, name })}
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={isLandscape}
          onClick={() => setIsLandscape(!isLandscape)}
        >
          Landscape board
        </button>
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
      {showing && boardMoment !== undefined && (
        <div className={styles.boardPreview}>
          <TournamentBracket
            matches={createLabMatches(boardMoment)}
            currentMatchIndex={Math.min(boardMoment, 6)}
          />
        </div>
      )}
      {showing && boardMoment === undefined && (
        <CinematicScreen
          key={showing.number}
          cinematic={cinematics[showing.name]()}
          millisecondsSinceStart={startSeconds * 1000}
        />
      )}
    </div>
  );
}

function createLabMatches(decidedCount: number): TournamentMatch[] {
  const matches: TournamentMatch[] = [
    ...quarterFinals.map((match) => ({
      ...match,
      fighters: [...match.fighters] as TournamentMatch["fighters"],
    })),
    { round: "semi-final", fighters: [null, null], winnerId: null },
    { round: "semi-final", fighters: [null, null], winnerId: null },
    { round: "final", fighters: [null, null], winnerId: null },
  ];
  for (const [matchIndex, match] of matches.entries()) {
    if (matchIndex >= decidedCount) break;
    const winner = match.fighters[0];
    if (winner === null) continue;
    match.winnerId = winner.id;
    const nextMatch = matches[4 + Math.floor(matchIndex / 2)];
    if (nextMatch !== undefined) nextMatch.fighters[matchIndex % 2] = winner;
  }
  return matches;
}

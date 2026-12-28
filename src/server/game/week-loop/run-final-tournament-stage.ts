import { simulateFight } from "@/fight-simulation/simulate-fight";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { cinematicSeconds } from "@/shared-game-rules/cinematic-lengths";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import type {
  ManagerIdentity,
  TournamentFighter,
  TournamentMoment,
} from "@/shared-types/game/win-conditions";
import { chooseTournamentFighters } from "../final-tournament/choose-tournament-fighters";
import { advanceWinner, createTournamentBracket } from "../final-tournament/tournament-bracket";
import { findFighter, findManager } from "../find-in-game";
import { readGameTime } from "../game-clock";
import { gameSettings } from "../game-settings";
import type { FinalTournament, GameState } from "../game-state";
import { publishManagerNews } from "../publish-news";
import { recordActivity } from "../record-activity";
import { setUpFight } from "./set-up-fight";
import type { StageTools } from "./week-stage-runner";

// A Domination Victory: eight fighters, one night. Whoever manages the champion wins the game.
export async function runFinalTournamentStage(
  gameState: GameState,
  stageTools: StageTools,
): Promise<void> {
  const host = gameState.tournamentHost;
  if (host === null) return;
  const fighters = chooseTournamentFighters(gameState);
  if (fighters.length === 0) {
    callOffTournament(gameState, host);
    return;
  }

  const tournament: FinalTournament = {
    host,
    matches: createTournamentBracket(fighters),
    currentMatchIndex: 0,
    moment: "opening",
    momentStartedAt: readGameTime(gameState),
    fight: null,
  };
  gameState.finalTournament = tournament;
  gameState.weekStage = "final-tournament";

  async function show(moment: TournamentMoment, seconds: number): Promise<void> {
    tournament.moment = moment;
    tournament.momentStartedAt = readGameTime(gameState);
    stageTools.announceGameState();
    await stageTools.wait(seconds);
  }

  await show("opening", cinematicSeconds.tournamentOpening);
  for (const [matchIndex, match] of tournament.matches.entries()) {
    tournament.currentMatchIndex = matchIndex;
    const [one, other] = match.fighters;
    if (one !== null && other !== null) {
      await show("bracket", gameSettings.tournamentBracketSeconds);
      const recording = simulateMatch(gameState, one, other);
      const { fightCountdownSeconds, tournamentFightResultSeconds } = gameSettings;
      tournament.fight = {
        recording,
        startsAt: readGameTime(gameState) + fightCountdownSeconds * 1000,
      };
      await show(
        "fight",
        fightCountdownSeconds +
          recording.durationMilliseconds / 1000 +
          tournamentFightResultSeconds,
      );
      tournament.fight = null;
      advanceWinner(tournament.matches, matchIndex, recording.winnerId === one.id ? one : other);
    } else {
      // Nobody to fight, so whoever is here goes straight on.
      const winner = one ?? other;
      if (winner !== null) advanceWinner(tournament.matches, matchIndex, winner);
    }
  }
  await show("champion", cinematicSeconds.tournamentChampion);

  const final = tournament.matches[tournament.matches.length - 1];
  const champion = final.fighters.find((fighter) => fighter?.id === final.winnerId);
  if (champion) declareDominationVictory(gameState, champion);
}

// Somebody has to go on, so the fight is never a draw: when time runs out, or both go down at once,
// whoever has the most stamina left wins, and then whoever has the better record.
function simulateMatch(
  gameState: GameState,
  one: TournamentFighter,
  other: TournamentFighter,
): FightRecording {
  const fighters = [one, other].flatMap(({ id }) => findFighter(gameState, id) ?? []);
  const { recording } = simulateFight(setUpFight(fighters));
  if (recording.winnerId !== null) return recording;
  // The second fighter of a pair is the one with the better record in the first round.
  const winnerId =
    readFinalStamina(recording, one.id) > readFinalStamina(recording, other.id) ? one.id : other.id;
  return { ...recording, winnerId };
}

function readFinalStamina({ fighters }: FightRecording, fighterId: string): number {
  return fighters.find(({ id }) => id === fighterId)?.moments.at(-1)?.stamina ?? 0;
}

function declareDominationVictory(gameState: GameState, champion: TournamentFighter): void {
  const { id, name } = champion.manager;
  // They were dropped during the tournament, so there is nobody to give it to.
  if (findManager(gameState, id) === undefined) return;
  gameState.victory = { kind: "domination", playerId: id, playerName: name };
  for (const manager of gameState.managers) {
    const hasWon = manager.id === id;
    recordActivity(gameState, manager, {
      kind: "result",
      topic: "domination-victory",
      subject: hasWon ? "You won the game" : `${name} won the game`,
      message: hasWon
        ? `Your fighter ${champion.name} won the final tournament. You have won the game.`
        : `${champion.name} won the final tournament for ${name}.`,
    });
  }
}

// Every fighter under contract died this week.
function callOffTournament(gameState: GameState, host: ManagerIdentity): void {
  const manager = findManager(gameState, host.id);
  if (manager === undefined) return;
  const { moneyCost } = abilityDefinitions["domination-victory"];
  manager.money += moneyCost;
  recordActivity(gameState, manager, {
    kind: "money",
    topic: "domination-victory",
    subject: "Tournament called off",
    moneyChange: moneyCost,
    message: `There was nobody left to fight in the final tournament, so you got your $${moneyCost} back.`,
  });
  publishManagerNews(
    gameState,
    "tournament-called-off",
    "Final tournament called off!",
    `${host.name} booked the arena, but there was nobody left to fight.`,
  );
}

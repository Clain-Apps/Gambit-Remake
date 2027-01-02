import type { FightRecording, RecordedFighter } from "@/shared-types/game/fight-recording";
import type { FighterAtTime } from "./read-fight-at";

const commentaryMilliseconds = 5000;

// The latest thing worth saying aloud, for a few seconds.
export function readCommentary(
  { events, fighters, winnerId, durationMilliseconds }: FightRecording,
  milliseconds: number,
): string {
  if (milliseconds >= durationMilliseconds) {
    return winnerId === null ? "It's a draw!" : `${readName(fighters, winnerId)} wins!`;
  }
  const event = events.findLast(
    ({ at, kind }) =>
      (kind === "knocked-out" || kind === "rampage-started" || kind === "injured") &&
      at <= milliseconds &&
      milliseconds - at < commentaryMilliseconds,
  );
  if (event === undefined) return "";
  const name = readName(fighters, event.fighterId);
  if (event.kind === "rampage-started") return `${name} goes on a rampage!`;
  if (event.kind === "injured") {
    return `${name} is injured by ${readName(fighters, event.otherFighterId)}'s kick!`;
  }
  return `${name} is knocked out by ${readName(fighters, event.otherFighterId)}!`;
}

export function describeFighter({ pose, mood }: FighterAtTime): string {
  if (pose === "knocked-out") return "Knocked out";
  if (pose === "victorious") return "Winner";
  if (pose === "being-sick") return "Being sick";
  if (pose === "flinching") return "In pain";
  if (mood === "rampaging") return "On a rampage";
  if (mood === "hallucinating") return "Seeing things";
  if (pose === "recovering") return "Catching breath";
  return "";
}

function readName(fighters: RecordedFighter[], fighterId: string | null): string {
  return fighters.find(({ id }) => id === fighterId)?.name ?? "Somebody";
}

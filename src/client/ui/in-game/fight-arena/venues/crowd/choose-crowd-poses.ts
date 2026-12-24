export type SpectatorName = "capped" | "bald" | "ponytail";

// Which picture shows each spectator.
export type CrowdPoses = Record<SpectatorName, number>;

export const stillCrowd: CrowdPoses = { capped: 0, bald: 0, ponytail: 0 };

const millisecondsBetweenReactions = 4300;
const millisecondsPerPose = 160;
const shortestWait = 850;
const longestExtraWait = 2350;

const reactions: { spectator: SpectatorName; poses: number[] }[] = [
  // Pumps his fist.
  { spectator: "capped", poses: [1, 2, 3, 1] },
  { spectator: "capped", poses: [1, 3, 1] },
  { spectator: "ponytail", poses: [1, 2, 3, 2, 3, 1] },
  // Calls out.
  { spectator: "bald", poses: [1, 1, 1, 1] },
  // Grabs his head and slumps.
  { spectator: "bald", poses: [2, 2, 2, 3, 3, 3, 3] },
];

// Now and then one of the spectators reacts. It only follows from the time and the seed, so every
// screen shows the same, and so do pausing and winding back.
export function chooseCrowdPoses(milliseconds: number, seed: number): CrowdPoses {
  if (milliseconds < 0) return stillCrowd;
  const turn = Math.floor(milliseconds / millisecondsBetweenReactions);
  const chance = scramble(turn, seed);
  const wait = shortestWait + (chance % longestExtraWait);
  const millisecondsIntoReaction = (milliseconds % millisecondsBetweenReactions) - wait;
  if (millisecondsIntoReaction < 0) return stillCrowd;

  const { spectator, poses } = reactions[(chance >>> 20) % reactions.length];
  const pose = poses[Math.floor(millisecondsIntoReaction / millisecondsPerPose)] ?? 0;
  return { ...stillCrowd, [spectator]: pose };
}

// Turns two whole numbers into one that looks random.
function scramble(turn: number, seed: number): number {
  const mixed = Math.imul(turn + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca6b);
  const spread = Math.imul(mixed ^ (mixed >>> 16), 0x7feb352d);
  return (spread ^ (spread >>> 15)) >>> 0;
}

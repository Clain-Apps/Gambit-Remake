// A finished fight, as the browser plays it back. It holds only what a spectator could see: never a
// fighter's stats, or what was done to them before the fight, beyond the marks it left.
export type FighterPose =
  | "standing"
  | "walking"
  | "running"
  | "backing-away"
  | "punch-wind-up"
  | "punching"
  | "kick-wind-up"
  | "kicking"
  | "defending"
  | "blocking"
  | "dodging"
  | "taking-hit"
  | "stunned"
  | "roaring"
  | "recovering"
  | "feeling-sick"
  | "being-sick"
  | "flinching"
  | "knocked-out"
  | "victorious";

export type Facing = "left" | "right";

export type FighterMood = "normal" | "rampaging" | "hallucinating";

// The shape of a fighter's body, which follows from their stats and sets their reach.
export type FighterBuild = "ordinary" | "fast" | "muscular";

// How a fighter looks from this time until their next moment.
export type RecordedMoment = {
  at: number;
  pose: FighterPose;
  facing: Facing;
  mood: FighterMood;
  // Shares of the most this fighter can have, from 0 to 1.
  stamina: number;
  energy: number;
  // From 0 to 5.
  spirit: number;
  // The punch, kick, block or dodge they are in the middle of is done with far more skill than usual.
  isSkillful?: boolean;
};

// [milliseconds, x, y], with y growing upwards. A fighter moves in a straight line between two.
export type RecordedPosition = [number, number, number];

// What had been done to a fighter before the fight, which the news has told everybody.
export type FighterStatus = "injured" | "poisoned" | "hallucinating";

export type RecordedFighter = {
  id: string;
  name: string;
  build: FighterBuild;
  // They came in with the marks of an assault.
  wasAssaulted: boolean;
  // They came in with an injury from training, which shows as bruises.
  wasHurtInTraining: boolean;
  // Shown as icons during the fight.
  statuses: FighterStatus[];
  // How sweaty training left them before the fight, from 0 to 1. It stays that way throughout.
  sweatFromTraining: number;
  // Trained so much that they look exhausted all fight.
  isOvertrained: boolean;
  moments: RecordedMoment[];
  path: RecordedPosition[];
};

export type FightEvent = {
  at: number;
  kind:
    | "punch-landed"
    | "kick-landed"
    | "attack-blocked"
    | "attack-dodged"
    | "attack-missed"
    | "rampage-started"
    | "injured"
    | "knocked-out";
  // Who did it, or who it happened to for a rampage, an injury or a knockout.
  fighterId: string;
  // Who it was done to, or who injured or knocked them out.
  otherFighterId: string | null;
  // A punch or kick that landed where its target could not see it.
  isFromBehind?: boolean;
};

export type FightRecording = {
  // Every time is in milliseconds since the fight started.
  durationMilliseconds: number;
  fighters: RecordedFighter[];
  events: FightEvent[];
  // Null when the fight was a draw.
  winnerId: string | null;
};

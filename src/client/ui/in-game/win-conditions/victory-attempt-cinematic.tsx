import type { VictoryAttempt, VictoryAttemptPlayback } from "@/shared-types/game/win-conditions";
import type { Cinematic } from "./cinematics/cinematic";
import { CinematicScreen } from "./cinematics/cinematic-screen";
import { createSinisterCinematic } from "./cinematics/create-sinister-cinematic";
import { createWealthCinematic } from "./cinematics/create-wealth-cinematic";

const cinematicCreators: Record<
  VictoryAttempt["kind"],
  (victoryAttempt: VictoryAttempt) => Cinematic
> = {
  sinister: createSinisterCinematic,
  wealth: createWealthCinematic,
};

// Everybody watches somebody try to win. How it ends is only said at the end.
export function VictoryAttemptCinematic({
  victoryAttempt,
}: {
  victoryAttempt: VictoryAttemptPlayback;
}) {
  return (
    <CinematicScreen
      key={victoryAttempt.id}
      cinematic={cinematicCreators[victoryAttempt.kind](victoryAttempt)}
      millisecondsSinceStart={victoryAttempt.millisecondsSinceStart}
      startedAtServerTime={victoryAttempt.startedAtServerTime}
      isPaused={victoryAttempt.isPaused}
    />
  );
}

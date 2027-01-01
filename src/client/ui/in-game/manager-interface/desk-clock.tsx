import { useEffect, useRef } from "react";
import { GamePicture } from "@/client/ui/game-picture";
import { formatClock } from "@/client/ui/in-game/format-clock";
import { playInterfaceSound } from "@/client/ui/interface-sounds/interface-sounds";
import styles from "./office-status.module.scss";
import { deskPictures } from "./pictures/office-pictures";

const countdownSeconds = 10;

// The alarm clock on the desk. It shakes and bips for each of the last seconds.
export function DeskClock({ secondsRemaining }: { secondsRemaining: number }) {
  const clock = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (secondsRemaining > countdownSeconds) return;
    playInterfaceSound("clock-bip");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Apart from transform, which holds the clock in its place on the desk.
    clock.current?.animate(
      {
        translate: ["0", "3% 0", "-3% 0", "3% 0", "-3% 0", "2% 0", "0"],
        rotate: ["0deg", "2deg", "-2deg", "2deg", "-2deg", "1deg", "0deg"],
      },
      { duration: 380 },
    );
  }, [secondsRemaining]);

  return (
    <div
      ref={clock}
      data-prop="clock"
      className={styles.clock}
      role="timer"
      data-running-low={secondsRemaining <= 15}
    >
      <GamePicture image={deskPictures.clock} />
      <span>
        <span className="visually-hidden">Time left: </span>
        {formatClock(secondsRemaining)}
      </span>
    </div>
  );
}

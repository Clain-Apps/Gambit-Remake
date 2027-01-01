import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./scene-progression.module.scss";

export type Place = "street" | "arena" | "lobby" | "office";

const leavingMilliseconds = 900;

// The way in: from the street, by way of the arena for somebody new, to the lobby outside the club, to the
// office. When the player moves
// on, the place they are leaving stays up while it plays its way out, and darkness covers the change.
//
// This only says what is happening, through data-leaving-for. Each screen's own styles decide how it
// leaves, and how it arrives when it appears.
export function SceneProgression({ place, children }: { place: Place; children: ReactNode }) {
  const [shown, setShown] = useState({ place, children });
  const isLeaving = place !== shown.place;

  // Follows the screen while the player is there, and keeps its last state once they have left.
  if (!isLeaving && children !== shown.children) setShown({ place, children });

  useEffect(() => {
    if (!isLeaving) return;
    const prefersNoMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () => setShown({ place, children: null }),
      prefersNoMotion ? 0 : leavingMilliseconds,
    );
    return () => clearTimeout(timer);
  }, [isLeaving, place]);

  return (
    <div
      key={shown.place}
      className={styles.place}
      data-leaving-for={isLeaving ? place : undefined}
      inert={isLeaving}
      style={{ "--leaving-time": `${leavingMilliseconds}ms` } as CSSProperties}
    >
      {isLeaving ? shown.children : children}
      <div className={styles.darkness} aria-hidden="true" />
    </div>
  );
}

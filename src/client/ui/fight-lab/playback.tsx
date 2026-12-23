import { useEffect, useState } from "react";
import styles from "./fight-lab.module.scss";

const speeds = [0.25, 0.5, 1, 2, 4];

export type Playback = {
  durationMilliseconds: number;
  milliseconds: number;
  isPlaying: boolean;
  isOver: boolean;
  speed: number;
  setSpeed(speed: number): void;
  playOrPause(): void;
  jumpTo(milliseconds: number): void;
};

// A clock that can be paused, wound back and slowed down.
export function usePlayback(durationMilliseconds: number): Playback {
  const [milliseconds, setMilliseconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const isOver = milliseconds >= durationMilliseconds;

  useEffect(() => {
    if (!isPlaying || isOver) return;
    let previousFrameAt = performance.now();
    function showNextFrame(frameAt: number): void {
      const elapsed = Math.max(0, frameAt - previousFrameAt) * speed;
      previousFrameAt = frameAt;
      setMilliseconds((shown) => Math.min(durationMilliseconds, shown + elapsed));
      frame = requestAnimationFrame(showNextFrame);
    }

    let frame = requestAnimationFrame(showNextFrame);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, isOver, speed, durationMilliseconds]);

  function playOrPause(): void {
    if (isOver) setMilliseconds(0);
    setIsPlaying(isOver || !isPlaying);
  }

  function jumpTo(chosenMilliseconds: number): void {
    setIsPlaying(false);
    setMilliseconds(chosenMilliseconds);
  }

  return {
    durationMilliseconds,
    milliseconds,
    isPlaying,
    isOver,
    speed,
    setSpeed,
    playOrPause,
    jumpTo,
  };
}

export function PlaybackControls({ playback, label }: { playback: Playback; label: string }) {
  const { durationMilliseconds, milliseconds, isPlaying, isOver, speed } = playback;
  return (
    <div className={styles.controls}>
      <button type="button" data-emphasis="primary" onClick={playback.playOrPause}>
        {isOver ? "Replay" : isPlaying ? "Pause" : "Play"}
      </button>
      <input
        type="range"
        aria-label={label}
        min={0}
        max={durationMilliseconds}
        value={milliseconds}
        onChange={({ target }) => playback.jumpTo(Number(target.value))}
      />
      <output>{(milliseconds / 1000).toFixed(1)}s</output>
      <select
        aria-label="Speed"
        value={speed}
        onChange={({ target }) => playback.setSpeed(Number(target.value))}
      >
        {speeds.map((choice) => (
          <option key={choice} value={choice}>
            {choice}x
          </option>
        ))}
      </select>
    </div>
  );
}

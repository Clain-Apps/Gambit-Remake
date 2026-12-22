// Values in the order they are shown, each with the millisecond it starts at. The last step is where
// it ends.
export type Sequence = readonly (readonly [startsAt: number, value: number])[];

export type OccasionalPlayer = {
  // Moves time on, and says what to show now.
  advance(milliseconds: number): number;
  // Drops whatever is playing, and starts a new wait.
  rest(): void;
};

// Shows a resting value, and every so often plays one of the sequences, chosen at random.
export function playNowAndThen({
  sequences,
  restingValue,
  shortestRest,
  longestRest,
}: {
  sequences: readonly Sequence[];
  restingValue: number;
  shortestRest: number;
  longestRest: number;
}): OccasionalPlayer {
  let playing: Sequence | null = null;
  let time = 0;
  let restLeft = pickRest();

  function pickRest(): number {
    return shortestRest + Math.random() * (longestRest - shortestRest);
  }

  function rest(): void {
    playing = null;
    restLeft = pickRest();
  }

  function advance(milliseconds: number): number {
    if (playing === null) {
      restLeft -= milliseconds;
      if (restLeft > 0) return restingValue;
      playing = sequences[Math.floor(Math.random() * sequences.length)];
      time = -restLeft;
    } else {
      time += milliseconds;
    }

    if (time >= playing[playing.length - 1][0]) {
      rest();
      return restingValue;
    }
    return playing.findLast(([startsAt]) => startsAt <= time)?.[1] ?? restingValue;
  }

  return { advance, rest };
}

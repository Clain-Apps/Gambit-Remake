import type { ServerSocket } from "./connect-to-server";

// How far the server's clock is ahead of this screen's, measured by asking it the time. Every screen
// does this, so that a fight starts and ends at the same moment in Sydney and in Poland.

export type ClockSample = { sentAt: number; serverTime: number; answeredAt: number };

const samplesPerMeasurement = 8;
const answerTimeoutMilliseconds = 3000;
const measureAgainMilliseconds = 30_000;

// Null until the first answer. It is added to performance.now(), which nothing else can change.
let serverAheadMilliseconds: number | null = null;

// The answer that came back quickest says the most: the server read its clock about half way through.
export function chooseClockDifference(samples: ClockSample[]): number | null {
  const [quickest] = samples.toSorted(
    (first, second) => first.answeredAt - first.sentAt - (second.answeredAt - second.sentAt),
  );
  if (quickest === undefined) return null;
  return quickest.serverTime - (quickest.sentAt + quickest.answeredAt) / 2;
}

// Null when it has not been measured yet.
export function readMillisecondsSince(serverTime: number): number | null {
  if (serverAheadMilliseconds === null) return null;
  return performance.now() + serverAheadMilliseconds - serverTime;
}

// The time by the server's clock, or null when it has not been measured yet.
export function readServerTime(): number | null {
  return serverAheadMilliseconds === null ? null : performance.now() + serverAheadMilliseconds;
}

// Measures on every connection, now and then afterwards, and when a phone is picked up again, because
// its clock may have stood still while it slept. Returns what stops it.
export function keepServerClock(socket: ServerSocket): () => void {
  let isMeasuring = false;

  async function measure(): Promise<void> {
    if (isMeasuring || !socket.connected) return;
    isMeasuring = true;
    const samples: ClockSample[] = [];
    try {
      for (let count = 0; count < samplesPerMeasurement; count += 1) {
        const sentAt = performance.now();
        const serverTime = await socket
          .timeout(answerTimeoutMilliseconds)
          .emitWithAck("readServerTime");
        samples.push({ sentAt, serverTime, answeredAt: performance.now() });
      }
    } catch {
      // A lost connection. Whatever did come back is still good.
    }
    serverAheadMilliseconds = chooseClockDifference(samples) ?? serverAheadMilliseconds;
    isMeasuring = false;
  }

  function measureWhenLookedAt(): void {
    if (document.visibilityState === "visible") void measure();
  }

  socket.on("connect", () => void measure());
  document.addEventListener("visibilitychange", measureWhenLookedAt);
  const repeating = setInterval(() => void measure(), measureAgainMilliseconds);
  return () => {
    document.removeEventListener("visibilitychange", measureWhenLookedAt);
    clearInterval(repeating);
  };
}

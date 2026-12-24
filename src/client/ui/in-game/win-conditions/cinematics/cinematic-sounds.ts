import { gambitAssets } from "@/client/asset-preloading/gambit-assets";

function registerSound(address: string): string {
  gambitAssets.register({
    key: address,
    neededFor: "in-game",
    async download() {
      const response = await fetch(address);
      if (!response.ok) throw new Error(`Missing: ${address}`);
      // Reads it to the end, so that all of it is in the browser's cache.
      await response.arrayBuffer();
    },
  });
  return address;
}

export const cinematicSounds = {
  sinisterSuccess: registerSound(new URL("./sounds/sinister-success.mp3", import.meta.url).href),
  sinisterFailure: registerSound(new URL("./sounds/sinister-failure.mp3", import.meta.url).href),
  wealthSuccess: registerSound(new URL("./sounds/wealth-success.mp3", import.meta.url).href),
  wealthFailure: registerSound(new URL("./sounds/wealth-failure.mp3", import.meta.url).href),
  tournamentOpening: registerSound(
    new URL("./sounds/tournament-opening.mp3", import.meta.url).href,
  ),
  tournamentChampion: registerSound(
    new URL("./sounds/tournament-champion.mp3", import.meta.url).href,
  ),
};

const volume = 0.5;

// Plays along with a cinematic that started at this time on the page's clock, however late the sound
// arrives. Returns a function that stops it. Without sound, the cinematic is simply silent.
export function playCinematicSound(address: string, startedAt: number): () => void {
  // Unlike an <audio> element, this can be turned down on an iPhone.
  const audioContext = new AudioContext();
  const output = audioContext.createGain();
  output.gain.value = volume;
  output.connect(audioContext.destination);
  let sound: AudioBuffer | undefined;
  let player: AudioBufferSourceNode | undefined;
  let hasStopped = false;

  async function download(): Promise<void> {
    const response = await fetch(address);
    if (!response.ok) throw new Error(`Missing: ${address}`);
    sound = await audioContext.decodeAudioData(await response.arrayBuffer());
    playFromNow();
  }

  function playFromNow(): void {
    player?.stop();
    player = undefined;
    if (hasStopped || sound === undefined || audioContext.state !== "running") return;
    const secondsPassed = Math.max(0, (performance.now() - startedAt) / 1000);
    if (secondsPassed >= sound.duration) return;
    player = new AudioBufferSourceNode(audioContext, { buffer: sound });
    player.connect(output);
    player.start(0, secondsPassed);
  }

  // Browsers keep a page silent until it has been touched, and a hidden page should be.
  function playOnlyWhenVisible(): void {
    if (hasStopped) return;
    const change = document.hidden ? audioContext.suspend() : audioContext.resume();
    change.catch(() => {});
  }

  const wakingEvents = ["pointerup", "keydown", "visibilitychange"] as const;
  for (const event of wakingEvents) document.addEventListener(event, playOnlyWhenVisible);
  // Also after a silence, so that it catches up with the pictures.
  audioContext.addEventListener("statechange", playFromNow);
  download().catch(() => {});
  playOnlyWhenVisible();

  return () => {
    hasStopped = true;
    for (const event of wakingEvents) document.removeEventListener(event, playOnlyWhenVisible);
    void audioContext.close();
  };
}

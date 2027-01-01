import { downloadSound, registerSound } from "@/client/asset-preloading/game-sound";
import { isGameInFocus, listenForGameFocus } from "@/client/ui/game-focus";
import { readVolume, subscribeToVolume } from "@/client/ui/sound-volume";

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

const loudness = 0.5;

// Plays along with a cinematic that started at this time on the page's clock, however late the sound
// arrives. Returns a function that stops it. Without sound, the cinematic is simply silent.
export function playCinematicSound(address: string, startedAt: number): () => void {
  // Unlike an <audio> element, this can be turned down on an iPhone.
  const audioContext = new AudioContext();
  const output = audioContext.createGain();
  followVolume();
  output.connect(audioContext.destination);
  let sound: AudioBuffer | undefined;
  let player: AudioBufferSourceNode | undefined;
  let hasStopped = false;

  function followVolume(): void {
    output.gain.value = loudness * readVolume();
  }

  async function download(): Promise<void> {
    sound = await audioContext.decodeAudioData(await downloadSound(address));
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

  // Browsers keep a page silent until it has been touched, and one that nobody is playing on should be.
  function playOnlyInFocus(): void {
    if (hasStopped) return;
    const change = isGameInFocus() ? audioContext.resume() : audioContext.suspend();
    change.catch(() => {});
  }

  const touches = ["pointerup", "keydown"] as const;
  for (const touch of touches) document.addEventListener(touch, playOnlyInFocus);
  const stopListeningForFocus = listenForGameFocus(playOnlyInFocus);
  const stopFollowingVolume = subscribeToVolume(followVolume);
  // Also after a silence, so that it catches up with the pictures.
  audioContext.addEventListener("statechange", playFromNow);
  download().catch(() => {});
  playOnlyInFocus();

  return () => {
    hasStopped = true;
    for (const touch of touches) document.removeEventListener(touch, playOnlyInFocus);
    stopListeningForFocus();
    stopFollowingVolume();
    void audioContext.close();
  };
}

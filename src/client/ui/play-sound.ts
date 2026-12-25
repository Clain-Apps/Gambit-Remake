import { useEffect } from "react";
import { downloadSound } from "@/client/asset-preloading/game-sound";

export type GameSound = { address: string; volume: number };

// One for the whole page, because a phone only lets a few exist and wakes each by a touch.
let sharedAudioContext: AudioContext | undefined;
const decodedSounds = new Map<string, AudioBuffer>();
const soundsOnTheirWay = new Set<string>();

function openAudioContext(): AudioContext {
  sharedAudioContext ??= new AudioContext();
  return sharedAudioContext;
}

// Browsers keep a page silent until it has been touched. Nobody has to touch the screen during a fight,
// so whatever they touched before it has to count.
export function useSoundAfterFirstTouch(): void {
  useEffect(() => {
    function wake(): void {
      const audioContext = openAudioContext();
      if (audioContext.state !== "running") audioContext.resume().catch(() => {});
    }

    // Stays, because a phone call or another app can silence the page again.
    const touches = ["pointerup", "keydown"] as const;
    for (const touch of touches) document.addEventListener(touch, wake);
    return () => {
      for (const touch of touches) document.removeEventListener(touch, wake);
    };
  }, []);
}

// Makes a sound ready to be heard at once. One that cannot be downloaded is simply not heard.
export async function prepareSound({ address }: GameSound): Promise<void> {
  if (decodedSounds.has(address) || soundsOnTheirWay.has(address)) return;
  soundsOnTheirWay.add(address);
  try {
    const sound = await downloadSound(address);
    decodedSounds.set(address, await openAudioContext().decodeAudioData(sound));
  } catch {
    // Whoever needs it next tries again.
  } finally {
    soundsOnTheirWay.delete(address);
  }
}

// Returns how to stop it early.
export function playSound({ address, volume }: GameSound): () => void {
  const audioContext = openAudioContext();
  const buffer = decodedSounds.get(address);
  // Played while asleep, it would be heard much too late.
  if (buffer === undefined || audioContext.state !== "running") return () => {};
  const output = new GainNode(audioContext, { gain: volume });
  output.connect(audioContext.destination);
  const player = new AudioBufferSourceNode(audioContext, { buffer });
  player.connect(output);
  player.start();
  return () => player.stop();
}

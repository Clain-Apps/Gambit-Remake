import { useEffect } from "react";
import { downloadSound } from "@/client/asset-preloading/game-sound";
import { isGameInFocus, listenForGameFocus } from "@/client/ui/game-focus";
import { readVolume, subscribeToVolume } from "@/client/ui/sound-volume";

export type GameSound = { address: string; volume: number };

// One for the whole page, because a phone only lets a few exist and wakes each by a touch.
let sharedAudioContext: AudioContext | undefined;
let sharedOutput: GainNode | undefined;
const decodedSounds = new Map<string, AudioBuffer>();
const soundsOnTheirWay = new Set<string>();

export function openAudioContext(): AudioContext {
  sharedAudioContext ??= new AudioContext();
  return sharedAudioContext;
}

// What every sound goes through, so that one volume governs them all.
export function openSoundOutput(): AudioNode {
  if (sharedOutput !== undefined) return sharedOutput;
  const audioContext = openAudioContext();
  const output = new GainNode(audioContext, { gain: readVolume() });
  output.connect(audioContext.destination);
  subscribeToVolume(() => {
    output.gain.value = readVolume();
  });
  sharedOutput = output;
  return output;
}

// Browsers keep a page silent until it has been touched. Nobody has to touch the screen during a fight,
// so whatever they touched before it has to count. The game is silent while the player is doing something
// else, and heard again when they come back.
export function useSoundAfterFirstTouch(): void {
  useEffect(() => {
    function wake(): void {
      const audioContext = openAudioContext();
      if (audioContext.state !== "running" && isGameInFocus()) {
        audioContext.resume().catch(() => {});
      }
    }

    function followFocus(): void {
      if (isGameInFocus()) wake();
      else sharedAudioContext?.suspend().catch(() => {});
    }

    // Stays, because a phone call or another app can silence the page again.
    const touches = ["pointerup", "keydown"] as const;
    for (const touch of touches) document.addEventListener(touch, wake);
    const stopListeningForFocus = listenForGameFocus(followFocus);
    return () => {
      stopListeningForFocus();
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
  output.connect(openSoundOutput());
  const player = new AudioBufferSourceNode(audioContext, { buffer });
  player.connect(output);
  player.start();
  return () => player.stop();
}

import { useEffect } from "react";

const musicAddress = new URL("./after-hours.mp3", import.meta.url).href;
// Out of 1. The recording is already quiet, so this is a murmur that is easy to talk over.
const musicVolume = 0.3;
const fadeInSeconds = 2;
const fadeOutSeconds = 0.5;

// Loops quietly for as long as the lobby is on screen.
export function useLobbyMusic(): void {
  useEffect(startLobbyMusic, []);
}

// Returns a function that fades the music out. Without music, the lobby simply stays silent.
function startLobbyMusic(): () => void {
  // Unlike an <audio> element, this can be turned down on an iPhone, and loops without a gap.
  const audioContext = new AudioContext();
  const volume = audioContext.createGain();
  volume.gain.value = 0;
  volume.connect(audioContext.destination);
  let hasLeftLobby = false;

  async function playMusic(): Promise<void> {
    const response = await fetch(musicAddress);
    if (!response.ok) throw new Error(`Missing: ${musicAddress}`);
    const music = await audioContext.decodeAudioData(await response.arrayBuffer());
    if (hasLeftLobby) return;
    const player = new AudioBufferSourceNode(audioContext, { buffer: music, loop: true });
    player.connect(volume);
    player.start();
    fadeTo(musicVolume, fadeInSeconds);
  }

  function fadeTo(newVolume: number, seconds: number): void {
    const now = audioContext.currentTime;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setValueAtTime(volume.gain.value, now);
    volume.gain.linearRampToValueAtTime(newVolume, now + seconds);
  }

  // Browsers keep a page silent until it has been touched, and nobody wants music from a hidden one.
  function playOnlyWhenVisible(): void {
    if (hasLeftLobby) return;
    const change = document.hidden ? audioContext.suspend() : audioContext.resume();
    change.catch(() => {});
  }

  const wakingEvents = ["pointerup", "keydown", "visibilitychange"] as const;
  for (const event of wakingEvents) document.addEventListener(event, playOnlyWhenVisible);
  playMusic().catch(() => {});
  playOnlyWhenVisible();

  return () => {
    hasLeftLobby = true;
    for (const event of wakingEvents) document.removeEventListener(event, playOnlyWhenVisible);
    fadeTo(0, fadeOutSeconds);
    setTimeout(() => void audioContext.close(), fadeOutSeconds * 1000);
  };
}

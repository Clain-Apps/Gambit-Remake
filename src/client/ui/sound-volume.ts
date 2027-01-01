const volumeStorageKey = "gambit-volume";

const listeners = new Set<() => void>();
let chosenVolume: number | undefined;
let volumeBeforeMute = 1;
// A television in the room is playing the sounds, so this phone does not, unless its player says so.
let isLeftToGameDisplay = false;

// How loud everything in Gambit is on this device, from 0 to 1.
export function readVolume(): number {
  chosenVolume ??= readRememberedVolume();
  return isLeftToGameDisplay ? 0 : chosenVolume;
}

export function setVolume(volume: number): void {
  chosenVolume = volume;
  isLeftToGameDisplay = false;
  localStorage.setItem(volumeStorageKey, String(volume));
  for (const listener of listeners) listener();
}

// Comes back as loud as it was.
export function muteOrUnmute(): void {
  const volume = readVolume();
  if (volume > 0) {
    volumeBeforeMute = volume;
    setVolume(0);
  } else setVolume(chosenVolume || volumeBeforeMute);
}

export function leaveSoundToGameDisplay(isLeft: boolean): void {
  isLeftToGameDisplay = isLeft;
  for (const listener of listeners) listener();
}

// Returns how to stop listening.
export function subscribeToVolume(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function readRememberedVolume(): number {
  const remembered = Number(localStorage.getItem(volumeStorageKey) ?? 1);
  return remembered >= 0 && remembered <= 1 ? remembered : 1;
}

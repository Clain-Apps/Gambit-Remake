const powerSavingStorageKey = "gambit-power-saving";

const listeners = new Set<() => void>();

// Whether this device should last rather than impress. Styles look for data-power-saving on the page.
export function readIsPowerSaving(): boolean {
  return localStorage.getItem(powerSavingStorageKey) !== null;
}

export function setPowerSaving(isOn: boolean): void {
  if (isOn) localStorage.setItem(powerSavingStorageKey, "yes");
  else localStorage.removeItem(powerSavingStorageKey);
  for (const listener of listeners) listener();
}

// Returns how to stop listening.
export function subscribeToPowerSaving(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

// Scenery such as rain stands still to save power, and for anybody whose device asks for less motion.
export function readKeepsSceneryStill(): boolean {
  return readIsPowerSaving() || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function subscribeToKeepsSceneryStill(onChange: () => void): () => void {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionPreference.addEventListener("change", onChange);
  const stopListening = subscribeToPowerSaving(onChange);
  return () => {
    motionPreference.removeEventListener("change", onChange);
    stopListening();
  };
}

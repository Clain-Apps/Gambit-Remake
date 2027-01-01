import { chooseWayToInstall, type WayToInstall } from "./choose-way-to-install";

// Installing Gambit as an app. Android browsers offer it through an event, which can arrive before
// any screen is ready for it, so it is kept here. iPhones have no such event: their owners add the
// app from the share menu, and can only be told how.
type InstallPromptEvent = Event & { prompt(): Promise<unknown> };

let promptEvent: InstallPromptEvent | null = null;
let wasJustInstalled = false;
const listeners = new Set<() => void>();

function setPromptEvent(event: InstallPromptEvent | null): void {
  promptEvent = event;
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Gambit shows its own button instead of the browser's banner.
    event.preventDefault();
    setPromptEvent(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => {
    wasJustInstalled = true;
    setPromptEvent(null);
  });
}

export function subscribeToWayToInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readWayToInstall(): WayToInstall {
  return chooseWayToInstall({
    isOpenAsApp:
      window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches ||
      ("standalone" in navigator && navigator.standalone === true),
    wasJustInstalled,
    hasBrowserOffer: promptEvent !== null,
    isSecure: window.isSecureContext,
    userAgent: navigator.userAgent,
    touchPoints: navigator.maxTouchPoints,
  });
}

export async function askBrowserToInstall(): Promise<void> {
  const event = promptEvent;
  await event?.prompt();
  // The player has answered, and the browser accepts each offer only once. It may have made another.
  if (promptEvent === event) setPromptEvent(null);
}

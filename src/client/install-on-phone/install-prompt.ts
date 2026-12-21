// Installing Gambit as an app. Android browsers offer it through an event, which can arrive before
// any screen is ready for it, so it is kept here. iPhones have no such event: their owners add the
// app from the share menu, and can only be told how.
type InstallPromptEvent = Event & { prompt(): Promise<unknown> };

export type InstallOption = "not-available" | "ask-the-browser" | "use-the-share-menu";

let promptEvent: InstallPromptEvent | null = null;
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
  window.addEventListener("appinstalled", () => setPromptEvent(null));
}

export function subscribeToInstallOption(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readInstallOption(): InstallOption {
  if (window.matchMedia("(display-mode: standalone)").matches) return "not-available";
  if (promptEvent !== null) return "ask-the-browser";
  const isAppleTouchScreen =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return isAppleTouchScreen ? "use-the-share-menu" : "not-available";
}

export async function askBrowserToInstall(): Promise<void> {
  const event = promptEvent;
  // The browser accepts each event only once.
  setPromptEvent(null);
  await event?.prompt();
}

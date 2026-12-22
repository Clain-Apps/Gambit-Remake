// Gambit is meant to be played as an installed app, without a browser's address bar. So a browser
// that can install it offers only that, and one that cannot lets the player straight in.
export type WayToPlay =
  | "enter"
  | "install-from-browser-offer"
  | "install-from-browser-menu"
  | "install-from-share-menu"
  | "open-the-installed-app";

export function chooseWayToPlay({
  isOpenAsApp,
  wasJustInstalled,
  hasBrowserOffer,
  isSecure,
  userAgent,
  touchPoints,
}: {
  isOpenAsApp: boolean;
  wasJustInstalled: boolean;
  hasBrowserOffer: boolean;
  isSecure: boolean;
  userAgent: string;
  touchPoints: number;
}): WayToPlay {
  if (isOpenAsApp) return "enter";
  if (wasJustInstalled) return "open-the-installed-app";
  if (hasBrowserOffer) return "install-from-browser-offer";

  // A page opened inside another app, such as a chat, cannot be installed from there.
  const isAppleTouchScreen =
    /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && touchPoints > 1);
  if (isAppleTouchScreen)
    return userAgent.includes("Safari/") ? "install-from-share-menu" : "enter";

  // Chrome makes no offer until somebody has spent 30 seconds on the page, but its menu always can.
  const isAndroidBrowser = userAgent.includes("Android") && !userAgent.includes("; wv)");
  if (isAndroidBrowser && isSecure) return "install-from-browser-menu";

  return "enter";
}

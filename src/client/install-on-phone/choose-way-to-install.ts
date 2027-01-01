// How Gambit can become an app here. It is only ever offered: everybody can play without it.
export type WayToInstall =
  | "none"
  | "already-installed"
  | "browser-offer"
  | "browser-menu"
  | "share-menu"
  | "open-in-browser";

export function chooseWayToInstall({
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
}): WayToInstall {
  if (isOpenAsApp) return "none";
  if (wasJustInstalled) return "already-installed";
  if (hasBrowserOffer) return "browser-offer";

  // A page opened inside another app, such as a chat, cannot be installed from there.
  const isAppleTouchScreen =
    /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && touchPoints > 1);
  if (isAppleTouchScreen) return userAgent.includes("Safari/") ? "share-menu" : "open-in-browser";

  // Chrome makes no offer until somebody has spent 30 seconds on the page, but its menu always can.
  if (!userAgent.includes("Android") || !isSecure) return "none";
  return userAgent.includes("; wv)") ? "open-in-browser" : "browser-menu";
}

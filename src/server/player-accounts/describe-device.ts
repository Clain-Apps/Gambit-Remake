// What a browser's user agent says about the device it is on. It says no more than this reliably.

export function describeDeviceKind(userAgent = ""): string {
  if (/iPhone/.test(userAgent)) return "an iPhone";
  if (/iPad/.test(userAgent)) return "an iPad";
  if (/Android/.test(userAgent)) return "an Android device";
  if (/Linux/.test(userAgent)) return "a Linux computer";
  if (/Windows/.test(userAgent)) return "a Windows computer";
  if (/Macintosh/.test(userAgent)) return "a Mac";
  return "another device";
}

// For a picture of it. Unknown rather than a guess.
export function readDeviceShape(userAgent: string | undefined): "phone" | "computer" | "unknown" {
  const kind = describeDeviceKind(userAgent);
  if (kind === "another device") return "unknown";
  return /iPhone|iPad|Android/.test(kind) ? "phone" : "computer";
}

// Such as "Windows computer · Edge".
export function describeDevice(userAgent: string | undefined): string {
  if (userAgent === undefined) return "Unknown device";
  const kind = describeDeviceKind(userAgent).replace(/^an? |^another /, "");
  const deviceName = kind.charAt(0).toUpperCase() + kind.slice(1);
  const browser = readBrowser(userAgent);
  return browser === undefined ? deviceName : `${deviceName} · ${browser}`;

  // Most browsers also call themselves Chrome or Safari, so those are looked for last.
  function readBrowser(agent: string): string | undefined {
    if (/Edg(e|A|iOS)?\//.test(agent)) return "Edge";
    if (/SamsungBrowser\//.test(agent)) return "Samsung Internet";
    if (/OPR\//.test(agent)) return "Opera";
    if (/Firefox\/|FxiOS\//.test(agent)) return "Firefox";
    if (/Chrome\/|CriOS\//.test(agent)) return "Chrome";
    if (/Safari\//.test(agent)) return "Safari";
    return undefined;
  }
}

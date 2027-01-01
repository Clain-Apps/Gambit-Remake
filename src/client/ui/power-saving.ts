let motionPreference: MediaQueryList | undefined;
function deviceMotionPreference(): MediaQueryList {
  return (motionPreference ??= window.matchMedia("(prefers-reduced-motion: reduce)"));
}
export function readIsPowerSaving(): boolean {
  return deviceMotionPreference().matches;
}
export { readIsPowerSaving as readKeepsSceneryStill };
export function subscribeToKeepsSceneryStill(onChange: () => void): () => void {
  const preference = deviceMotionPreference();
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

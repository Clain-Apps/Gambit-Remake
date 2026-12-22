// Phones are at most about 450 pixels across, and tablets at least 600.
const widestPhone = 500;

// A phone is held by one player, so it is never the screen that everybody watches. Anything that
// might not be a phone could be. Browser names are no help: many televisions call themselves Android.
export function couldBeGameDisplay({
  isMainlyTouched,
  screenWidth,
  screenHeight,
}: {
  isMainlyTouched: boolean;
  screenWidth: number;
  screenHeight: number;
}): boolean {
  const isPhone = isMainlyTouched && Math.min(screenWidth, screenHeight) < widestPhone;
  return !isPhone;
}

// Measures the screen and not the window, so a narrow window on a computer is not taken for a phone.
export function readCouldBeGameDisplay(): boolean {
  return couldBeGameDisplay({
    isMainlyTouched: window.matchMedia("(pointer: coarse)").matches,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
  });
}

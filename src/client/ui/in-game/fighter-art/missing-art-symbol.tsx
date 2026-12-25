import styles from "./missing-art-symbol.module.scss";

// A small hollow diamond, five units from its middle to each corner.
export const missingArtOutline = "M0 -5 5 0 0 5 -5 0Z";
export const missingArtColour = "#ffb52e";

// Marks a picture that only stands in for one that has not been painted yet. Pointing at it says which.
export function MissingArtSymbol({ missingArt }: { missingArt: string }) {
  return (
    <svg className={styles.symbol} viewBox="-7 -7 14 14" role="img" aria-label={missingArt}>
      <title>{missingArt}</title>
      <path d={missingArtOutline} fill="#0009" stroke={missingArtColour} strokeWidth={2} />
    </svg>
  );
}

import { NeonFist } from "../your-fighter-mark";
import styles from "./album.module.scss";
import { DeskObject } from "./desk-object";
import deskStyles from "./desk.module.scss";

// The fighters' photo album, closed: a black sketchbook that somebody has been at with a spray can.
export function Album() {
  return (
    <DeskObject
      className={deskStyles.fightersAlbum}
      label="Known Fighters"
      page={{ name: "known-fighters" }}
    >
      <AlbumCover />
    </DeskObject>
  );
}

// The front of the album in the hand. It swings open, and closes again on the way back to the desk.
export function OpeningAlbumCover() {
  return (
    <div className={styles.openingCover} data-held-cover aria-hidden="true">
      <AlbumCover />
    </div>
  );
}

function AlbumCover() {
  return (
    <span className={styles.cover} aria-hidden="true">
      <SprayPaint />
      <NeonFist className={styles.sprayedFist} />
      <span className={styles.title}>Fighters</span>
      <span className={styles.sticker}>Known faces</span>
    </span>
  );
}

// Clouds of paint, splashes, and what ran down from them.
function SprayPaint() {
  return (
    <svg className={styles.sprayPaint} viewBox="0 0 300 400" preserveAspectRatio="none">
      <defs>
        <filter id="spray-cloud" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="spray-grain" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="16" />
        </filter>
      </defs>
      <g filter="url(#spray-cloud)">
        <ellipse cx="170" cy="140" rx="105" ry="85" fill="#ff4a94" opacity="0.5" />
        <ellipse cx="90" cy="290" rx="90" ry="50" fill="#4fdcff" opacity="0.4" />
        <ellipse cx="260" cy="350" rx="60" ry="45" fill="#8f1d63" opacity="0.8" />
      </g>
      <g filter="url(#spray-grain)" fill="none" strokeLinecap="round">
        <path d="M52 62C110 22 210 24 268 74" stroke="#4fdcff" strokeWidth="9" opacity="0.85" />
        <path d="M44 336C120 318 200 322 276 300" stroke="#4fdcff" strokeWidth="13" />
        <path d="M60 366 128 356" stroke="#ff4a94" strokeWidth="8" />
      </g>
      <g fill="#ff4a94">
        <circle cx="62" cy="180" r="4" />
        <circle cx="50" cy="196" r="2.5" />
        <circle cx="276" cy="196" r="5" />
        <circle cx="262" cy="214" r="2.5" />
      </g>
      <g stroke="#4fdcff" strokeWidth="3.5" strokeLinecap="round">
        <path d="M92 326v34M176 320v52M236 310v26" />
      </g>
    </svg>
  );
}

import { GamePicture } from "@/client/ui/game-picture";
import { deskPictures } from "../pictures/office-pictures";
import styles from "./album.module.scss";
import { DeskObject } from "./desk-object";

export const albumTitles = {
  "known-fighters": "Known Fighters",
  "other-managers": "Other Managers",
} as const;

export type AlbumName = keyof typeof albumTitles;

// One of the two photo albums, closed.
export function Album({ name }: { name: AlbumName }) {
  return (
    <DeskObject image={deskPictures.albumCover} label={albumTitles[name]} page={{ name }}>
      <AlbumTitle name={name} />
    </DeskObject>
  );
}

// The front of the album in the hand. It swings open, and closes again on the way back to the desk.
export function OpeningAlbumCover({ name }: { name: AlbumName }) {
  return (
    <div className={styles.openingCover} data-held-cover aria-hidden="true">
      <GamePicture image={deskPictures.albumCover} className={styles.coverArt} />
      <AlbumTitle name={name} />
    </div>
  );
}

function AlbumTitle({ name }: { name: AlbumName }) {
  return (
    <span className={styles.titleSpace} aria-hidden="true">
      <span className={styles.title}>{albumTitles[name]}</span>
    </span>
  );
}

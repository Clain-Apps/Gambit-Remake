import { useState, type CSSProperties } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { AnyPortrait } from "@/shared-types/game/portrait";
import styles from "./desk/album.module.scss";
import { FightsThisWeekMark, InjuredMark } from "./fist-marks";
import { useOffice } from "./office-context";
import type { OfficePage } from "./office-page";

export type PersonInAlbum = {
  id: string;
  name: string;
  portrait: AnyPortrait | null;
  // A small drawing over the name, and what it tells a screen reader.
  badge?: { image: GameImage; meaning: string };
  // Crosses out the name, and tells a screen reader why.
  crossedOutBecause?: string;
  page: OfficePage;
};

// The fewest rows keep a short list as roomy as a long one. The most is what still leaves a photo big
// enough for a finger.
const layouts = {
  manySmall: { columnsPerPage: 2, fewestRows: 7, mostRows: 8, longestNameAtFullSize: 5 },
  fewLarge: { columnsPerPage: 1, fewestRows: 4, mostRows: 4, longestNameAtFullSize: 7 },
};

// Both pages of an open album, with a photo and a name for everybody. Only a list too long for them
// goes on over the page.
export function AlbumSpread({
  people,
  layout,
}: {
  people: PersonInAlbum[];
  layout: keyof typeof layouts;
}) {
  const [turnedTo, setTurnedTo] = useState(0);
  const { columnsPerPage, fewestRows, mostRows, longestNameAtFullSize } = layouts[layout];
  const peoplePerSpread = 2 * columnsPerPage * mostRows;
  const spreadCount = Math.max(1, Math.ceil(people.length / peoplePerSpread));
  const spreadIndex = Math.min(turnedTo, spreadCount - 1);
  const shownPeople = people.slice(
    spreadIndex * peoplePerSpread,
    (spreadIndex + 1) * peoplePerSpread,
  );
  const rows = Math.max(fewestRows, Math.ceil(shownPeople.length / (2 * columnsPerPage)));
  // Large photos share the two pages evenly. Small ones fill the first page and then the second.
  const firstPageCount =
    layout === "fewLarge" ? Math.ceil(shownPeople.length / 2) : rows * columnsPerPage;
  const pageStyle: CSSProperties = {
    gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
    gridTemplateColumns: `repeat(${columnsPerPage}, minmax(0, 1fr))`,
  };

  return (
    <div className={`${styles.pages} ${styles[layout]}`}>
      {people.length === 0 && <p className={styles.empty}>Nobody yet</p>}
      {[shownPeople.slice(0, firstPageCount), shownPeople.slice(firstPageCount)].map(
        (peopleOnPage, index) => (
          <ul key={index} className={styles.page} style={pageStyle}>
            {peopleOnPage.map((person) => (
              <li key={person.id}>
                <AlbumEntry
                  person={person}
                  isLongName={person.name.length > longestNameAtFullSize}
                />
              </li>
            ))}
          </ul>
        ),
      )}
      {spreadCount > 1 && (
        <button
          type="button"
          className={styles.turnPage}
          onClick={() => setTurnedTo((spreadIndex + 1) % spreadCount)}
        >
          Turn page {spreadIndex + 1}/{spreadCount}
        </button>
      )}
    </div>
  );
}

function AlbumEntry({ person, isLongName }: { person: PersonInAlbum; isLongName: boolean }) {
  const { openPage } = useOffice();
  const { id, name, portrait, badge, crossedOutBecause, page } = person;

  return (
    <button type="button" className={styles.entry} onClick={() => openPage(page)}>
      <span className={styles.photo} style={{ "--tilt": `${tiltPhoto(id)}deg` } as CSSProperties}>
        <Portrait portrait={portrait} name={name} className={styles.face} />
        <FightsThisWeekMark fighterId={id} className={styles.photoMark} />
        <InjuredMark fighterId={id} className={`${styles.photoMark} ${styles.injuredPhotoMark}`} />
      </span>
      <span className={styles.nameAndBadge}>
        {badge !== undefined && <GamePicture image={badge.image} className={styles.badge} />}
        <span
          className={styles.name}
          data-long={isLongName || undefined}
          data-crossed-out={crossedOutBecause !== undefined || undefined}
        >
          {name}
        </span>
      </span>
      {badge !== undefined && <span className="visually-hidden">, {badge.meaning}</span>}
      {crossedOutBecause !== undefined && (
        <span className="visually-hidden">, {crossedOutBecause}</span>
      )}
    </button>
  );
}

// From -3 to 3 degrees, and always the same for the same person.
function tiltPhoto(id: string): number {
  let number = 0;
  for (const character of id) number = (number * 31 + character.charCodeAt(0)) >>> 0;
  return (number % 7) - 3;
}

export function sortByName<Person extends { id: string; name: string }>(
  people: Person[],
): Person[] {
  return people.toSorted(
    (first, second) =>
      first.name.localeCompare(second.name, "en", { sensitivity: "base" }) ||
      first.id.localeCompare(second.id),
  );
}

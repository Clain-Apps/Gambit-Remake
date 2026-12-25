import { useState, type CSSProperties } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { FighterRecord } from "@/shared-types/game/fighter";
import styles from "./desk/album.module.scss";
import { useOffice } from "./office-context";
import { YourFighterMark } from "./your-fighter-mark";

const columnsPerPage = 2;
// Room for all twenty fighters of a game at once.
const rowsPerPage = 5;
// So that a few photos are not blown apart over the whole page.
const fewestRows = 3;
const fightersPerSpread = 2 * columnsPerPage * rowsPerPage;
const longestNameAtFullSize = 7;

// Both pages of the open album, with a photo and a name for everybody, shared evenly between the
// pages. Only a list too long for them goes on over the page.
export function AlbumSpread({ fighters }: { fighters: FighterRecord[] }) {
  const [turnedTo, setTurnedTo] = useState(0);
  const spreadCount = Math.max(1, Math.ceil(fighters.length / fightersPerSpread));
  const spreadIndex = Math.min(turnedTo, spreadCount - 1);
  const shownFighters = fighters.slice(
    spreadIndex * fightersPerSpread,
    (spreadIndex + 1) * fightersPerSpread,
  );
  const rowsUsed = Math.ceil(shownFighters.length / (2 * columnsPerPage));
  const firstPageCount = rowsUsed * columnsPerPage;
  const pageStyle: CSSProperties = {
    gridTemplateRows: `repeat(${Math.max(fewestRows, rowsUsed)}, minmax(0, 1fr))`,
    gridTemplateColumns: `repeat(${columnsPerPage}, minmax(0, 1fr))`,
  };

  return (
    <div className={styles.pages}>
      {fighters.length === 0 && <p className={styles.empty}>Nobody yet</p>}
      {[shownFighters.slice(0, firstPageCount), shownFighters.slice(firstPageCount)].map(
        (fightersOnPage, index) => (
          <ul key={index} className={styles.page} style={pageStyle}>
            {fightersOnPage.map((fighter) => (
              <li key={fighter.id}>
                <AlbumEntry fighter={fighter} />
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

function AlbumEntry({
  fighter: { id, name, portrait, isYours, isDead },
}: {
  fighter: FighterRecord;
}) {
  const { openPage } = useOffice();

  return (
    <button
      type="button"
      className={styles.entry}
      style={{ "--tilt": `${tiltPhoto(id)}deg` } as CSSProperties}
      onClick={() => openPage({ name: "fighter", fighterId: id })}
    >
      <span className={styles.photo}>
        <Portrait portrait={portrait} name={name} className={styles.face} />
      </span>
      <span
        className={styles.name}
        data-long={name.length > longestNameAtFullSize || undefined}
        data-yours={isYours || undefined}
        data-crossed-out={isDead || undefined}
      >
        {name}
      </span>
      {isYours && <YourFighterMark className={styles.mark} />}
      {isDead && <span className="visually-hidden">, dead</span>}
    </button>
  );
}

// From -3 to 3 degrees, and always the same for the same person.
function tiltPhoto(id: string): number {
  let number = 0;
  for (const character of id) number = (number * 31 + character.charCodeAt(0)) >>> 0;
  return (number % 7) - 3;
}

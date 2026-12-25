import type { ReactNode, RefObject } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import { OpeningAlbumCover } from "./desk/album";
import albumStyles from "./desk/album.module.scss";
import objectStyles from "./desk/object-face.module.scss";
import styles from "./manager-interface.module.scss";
import type { OfficePage } from "./office-page";
import { deskPictures, sheetPictures } from "./pictures/office-pictures";

// What each page is printed on, matching the thing on the desk or wall that opened it.
type SheetLook =
  "card" | "ability" | "phone" | "album" | "case-file" | "clipboard" | "newspaper" | "plaque";

const pageLooks: Record<OfficePage["name"], SheetLook> = {
  "phone-history": "phone",
  "known-fighters": "album",
  "other-managers": "album",
  fighter: "card",
  rival: "card",
  professional: "card",
  evidence: "case-file",
  staff: "clipboard",
  "job-seekers": "newspaper",
  "how-to-win": "plaque",
  "how-the-game-works": "card",
  schedule: "card",
  "my-actions": "card",
  "loan-shark": "card",
  order: "ability",
};

// The cards need no picture: they are drawn by the styles.
const lookPictures: Record<Exclude<SheetLook, "card" | "ability">, GameImage> = {
  phone: deskPictures.phone,
  "case-file": sheetPictures.caseFile,
  clipboard: deskPictures.staffClipboard,
  newspaper: deskPictures.newspaper,
  album: sheetPictures.albumSpread,
  plaque: sheetPictures.plaque,
};

// The very things from the desk, picked up and held straight.
const liftedLooks: SheetLook[] = ["phone", "album", "clipboard", "newspaper"];

function readPageClass(look: SheetLook | undefined): string | undefined {
  if (look === "phone") return objectStyles.phoneScreen;
  return look !== undefined && liftedLooks.includes(look) ? undefined : styles.dialogPage;
}

// The thing in the player's hands: its picture, with the page on the blank part of it. The page
// scrolls inside while the object stays still. The styles know where the blank part of each is.
export function OfficeSheet({
  pageName,
  scrollReference,
  children,
}: {
  pageName: OfficePage["name"] | undefined;
  scrollReference: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const look = pageName && pageLooks[pageName];
  const isLifted = look !== undefined && liftedLooks.includes(look);

  return (
    <div className={styles.sheetStage} data-look={look}>
      <div
        className={isLifted ? styles.liftedObject : styles.sheet}
        data-held-object={isLifted || undefined}
      >
        {/* Pressing outside this closes the page. */}
        <div className={styles.pageArea} data-page-area />
        {look !== undefined && look !== "card" && look !== "ability" && (
          <GamePicture
            key={look}
            image={lookPictures[look]}
            className={`${styles.sheetArt} ${look === "album" ? albumStyles.spread : ""}`}
          />
        )}
        {/* The same elements for every look, or the pages underneath would start again. */}
        <div
          className={`${isLifted ? objectStyles.face : styles.sheetFace} ${look === "album" ? albumStyles.spread : ""}`}
          data-in-hand={isLifted || undefined}
        >
          <div ref={scrollReference} className={readPageClass(look)}>
            {children}
          </div>
        </div>
        {(pageName === "known-fighters" || pageName === "other-managers") && (
          <OpeningAlbumCover name={pageName} />
        )}
      </div>
    </div>
  );
}

import type { ReactNode, RefObject } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import styles from "./manager-interface.module.scss";
import type { OfficePage } from "./office-page";
import { sheetPictures } from "./pictures/office-pictures";

// What each page is printed on, matching the thing on the desk or wall that opened it.
type SheetLook =
  "card" | "phone" | "case-file" | "clipboard" | "newspaper" | "plaque" | "paperwork";

const pageLooks: Record<OfficePage["name"], SheetLook> = {
  "phone-history": "phone",
  intel: "case-file",
  fighter: "card",
  rival: "card",
  professional: "card",
  evidence: "case-file",
  staff: "clipboard",
  "job-seekers": "newspaper",
  "how-to-win": "plaque",
  schedule: "paperwork",
  "my-actions": "paperwork",
  "loan-shark": "paperwork",
  order: "paperwork",
};

// A person's card needs no picture: it is drawn by the styles.
const lookPictures: Record<Exclude<SheetLook, "card">, GameImage> = {
  phone: sheetPictures.phone,
  "case-file": sheetPictures.caseFile,
  clipboard: sheetPictures.clipboard,
  newspaper: sheetPictures.newspaper,
  plaque: sheetPictures.steel,
  paperwork: sheetPictures.paper,
};

// Looks with room around them, where pressing outside puts them down again. The others fill the screen,
// so a near miss would lose what the player was doing.
const dismissibleLooks: SheetLook[] = ["card", "newspaper"];

export function isShownOnCard({ name }: OfficePage): boolean {
  return pageLooks[name] === "card";
}

// The thing in the player's hands: its picture, with the page on the blank part of it. The page
// scrolls inside while the object stays still. The styles know where the blank part of each is.
export function OfficeSheet({
  pageName,
  scrollReference,
  cardHeader,
  onPressOutside,
  children,
}: {
  pageName: OfficePage["name"] | undefined;
  scrollReference: RefObject<HTMLDivElement | null>;
  // Stays at the top of a card while the page scrolls.
  cardHeader: ReactNode;
  onPressOutside(): void;
  children: ReactNode;
}) {
  const look = pageName && pageLooks[pageName];
  const isDismissible = look !== undefined && dismissibleLooks.includes(look);

  return (
    <div
      className={styles.sheetStage}
      data-look={look}
      onClick={(event) => {
        if (isDismissible && event.target === event.currentTarget) onPressOutside();
      }}
    >
      <div className={styles.sheet}>
        {cardHeader}
        {look !== undefined && look !== "card" && (
          <GamePicture key={look} image={lookPictures[look]} className={styles.sheetArt} />
        )}
        <div ref={scrollReference} className={styles.dialogPage}>
          {children}
        </div>
      </div>
    </div>
  );
}

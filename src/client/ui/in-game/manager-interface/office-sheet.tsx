import type { ReactNode, RefObject } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import styles from "./manager-interface.module.scss";
import type { OfficePage } from "./office-page";
import { sheetPictures } from "./pictures/office-pictures";

// What each page is printed on, matching the thing on the desk or wall that opened it.
type SheetLook =
  "monitor" | "phone" | "case-file" | "clipboard" | "newspaper" | "plaque" | "paperwork";

const pageLooks: Record<OfficePage["name"], SheetLook> = {
  "next-fight": "monitor",
  "phone-history": "phone",
  intel: "case-file",
  fighter: "case-file",
  rival: "case-file",
  professional: "case-file",
  evidence: "case-file",
  staff: "clipboard",
  "job-seekers": "newspaper",
  "how-to-win": "plaque",
  schedule: "paperwork",
  "my-actions": "paperwork",
  "loan-shark": "paperwork",
  order: "paperwork",
};

// The monitor needs no picture: its page is all there is to see.
const lookPictures: Record<Exclude<SheetLook, "monitor">, GameImage> = {
  phone: sheetPictures.phone,
  "case-file": sheetPictures.caseFile,
  clipboard: sheetPictures.clipboard,
  newspaper: sheetPictures.newspaper,
  plaque: sheetPictures.steel,
  paperwork: sheetPictures.paper,
};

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

  return (
    <div className={styles.sheetStage} data-look={look}>
      <div className={styles.sheet}>
        {look !== undefined && look !== "monitor" && (
          <GamePicture key={look} image={lookPictures[look]} className={styles.sheetArt} />
        )}
        <div ref={scrollReference} className={styles.dialogPage}>
          {children}
        </div>
      </div>
    </div>
  );
}

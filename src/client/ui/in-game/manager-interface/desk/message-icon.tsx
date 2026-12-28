import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import { GamePicture } from "@/client/ui/game-picture";
import type { ActivityTopic } from "@/shared-types/game/activity";
import { abilityPictures, tryToWinPicture } from "../pictures/ability-pictures";
import { deskPictures } from "../pictures/office-pictures";
import styles from "./object-face.module.scss";

// What a message is about. Topics with no picture yet show a marked empty slot.
export function MessageIcon({ topic }: { topic: ActivityTopic }) {
  switch (topic) {
    case "bet":
    case "fight":
    case "injury":
    case "jail":
    case "wages":
      return <ArtPlaceholder name={topic} className={styles.messageIconMissing} />;
    case "court":
      return picture(abilityPictures["prosecute-manager"]);
    case "loan":
      return picture(deskPictures.loanSharkCard);
    case "news":
      return picture(deskPictures.newspaper);
    case "victory":
      return picture(tryToWinPicture);
    default:
      return picture(abilityPictures[topic]);
  }

  function picture(image: Parameters<typeof GamePicture>[0]["image"]) {
    return <GamePicture image={image} className={styles.messageIcon} />;
  }
}

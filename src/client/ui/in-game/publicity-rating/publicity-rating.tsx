import { GamePicture } from "@/client/ui/game-picture";
import { maximumPublicity } from "@/shared-game-rules/publicity-rules";
import { publicityTicketPicture } from "./publicity-pictures";
import styles from "./publicity-rating.module.scss";

// How famous a fighter is: a ticket with their publicity beside it. Everybody can see it. It is as
// large as the words around it.
export function PublicityRating({
  publicity,
  className = "",
}: {
  publicity: number;
  className?: string;
}) {
  return (
    <span className={`${styles.publicityRating} ${className}`}>
      <GamePicture image={publicityTicketPicture} className={styles.ticket} />
      <span aria-hidden="true">{publicity}</span>
      <span className="visually-hidden">
        publicity {publicity} of {maximumPublicity}
      </span>
    </span>
  );
}

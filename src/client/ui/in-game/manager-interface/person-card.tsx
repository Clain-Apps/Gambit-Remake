import type { ReactNode } from "react";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { PortraitName } from "@/shared-types/game/portrait";
import { PageTitle } from "./page-title";
import styles from "./person-card.module.scss";

// One person's card, however they were reached: their face and name, what is known about them, and
// then whatever the page adds underneath.
export function PersonCard({
  person: { name, portrait },
  summary,
  facts,
  isNameAbove = false,
  body,
  children,
}: {
  person: { name: string; portrait: PortraitName | null };
  summary: ReactNode;
  facts?: ReactNode;
  // Gives the name the whole width, for a card whose facts need the space beside the portrait.
  isNameAbove?: boolean;
  // The whole person, standing beside their name.
  body?: ReactNode;
  children: ReactNode;
}) {
  const heading = (
    <div className={styles.heading}>
      <div className={styles.nameAndSummary}>
        <PageTitle>{name}</PageTitle>
        <div className={styles.summary}>{summary}</div>
      </div>
      {body}
    </div>
  );

  return (
    <>
      {isNameAbove && heading}
      <div className={styles.identity}>
        <Portrait portrait={portrait} name={name} className={styles.portrait} />
        <div className={styles.besidePortrait}>
          {!isNameAbove && heading}
          {facts}
        </div>
      </div>
      {children}
    </>
  );
}

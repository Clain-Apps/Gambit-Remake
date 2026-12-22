import { useOffice } from "../office-context";
import { deskPictures } from "../pictures/office-pictures";
import { DeskObject } from "./desk-object";
import styles from "./desk.module.scss";

// The tabs are printed on the picture; these are the places to press on it.
export function IntelBinder() {
  const { openPage } = useOffice();

  return (
    <DeskObject
      image={deskPictures.intelBinder}
      className={styles.intelBinder}
      label="Intel"
      onOpen={() => openPage({ name: "intel", section: "fighters" })}
    >
      <button
        type="button"
        className={`${styles.binderTab} ${styles.fightersTab}`}
        aria-label="Intel: fighters"
        onClick={() => openPage({ name: "intel", section: "fighters" })}
      />
      <button
        type="button"
        className={`${styles.binderTab} ${styles.managersTab}`}
        aria-label="Intel: managers"
        onClick={() => openPage({ name: "intel", section: "managers" })}
      />
    </DeskObject>
  );
}

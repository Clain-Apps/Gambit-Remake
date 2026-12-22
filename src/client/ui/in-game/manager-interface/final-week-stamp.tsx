import type { Contract } from "@/shared-types/game/contract";
import styles from "./manager-interface.module.scss";

export function FinalWeekStamp({ contract }: { contract: Contract | null }) {
  if (contract?.weeksRemaining !== 0) return null;
  return (
    <span className={styles.finalWeekStamp} aria-hidden="true">
      Final week
    </span>
  );
}

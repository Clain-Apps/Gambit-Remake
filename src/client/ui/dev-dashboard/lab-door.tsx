"use client";

import { useRouter } from "next/navigation";
import { useLabPass } from "@/client/server-communications/use-lab-pass";
import styles from "./dev-dashboard.module.scss";
import { DevPageHeader } from "./dev-page-header";

// Stands in for a lab until the server knows that a player is asking.
export function LabDoor() {
  const { refresh } = useRouter();
  const progress = useLabPass(refresh);

  return (
    <div className={styles.dashboard}>
      <DevPageHeader title="Dev" backTo="/" />
      <p role="status">
        {progress === "asking"
          ? "Opening…"
          : "Only Gambit’s players can open this. Go back and sign in with your passkey first."}
      </p>
    </div>
  );
}

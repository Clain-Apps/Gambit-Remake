"use client";

import { useState } from "react";
import { usePlayerConnectionsLab } from "@/client/server-communications/use-player-connections-lab";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import { MergeCandidates } from "./merge-candidates";
import { PlayersTable } from "./players-table";
import type { ConnectionsReport } from "@/shared-types/player-connections-lab/lab-messages";
import styles from "./player-connections-lab.module.scss";

// Who is connected, what is kept about each player, and who might be one person twice.
export function PlayerConnectionsLab() {
  // Held only while the page is open.
  const [password, setPassword] = useState("");
  const { isConnected, answer } = usePlayerConnectionsLab(password);

  function renderLocked() {
    if (!isConnected || answer === undefined) return <p role="status">Connecting…</p>;
    if (answer.status === "closed") {
      return <p>This lab is shut until PLAYER_LAB_PASSWORD is set on the server.</p>;
    }
    if (answer.status === "failed") return <p role="alert">The records could not be read.</p>;
    if (answer.status === "locked") {
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPassword(String(new FormData(event.currentTarget).get("password")));
          }}
        >
          <label>
            Lab password <input type="password" name="password" autoComplete="current-password" />
          </label>
          <button type="submit">Open</button>
          {password !== "" && (
            <p role="alert">That did not open it. After 10 wrong tries, wait a minute.</p>
          )}
        </form>
      );
    }
  }

  function renderReport(report: ConnectionsReport, now: number) {
    return (
      <>
        {!report.hasDatabase && (
          <p>There is no database here, so only who is connected is known. Nothing is kept.</p>
        )}
        <PlayersTable report={report} now={now} />
        <MergeCandidates candidates={report.mergeCandidates} rules={report.mergeRules} />
      </>
    );
  }

  return (
    <div className={styles.lab}>
      <DevPageHeader title="Player connections" backTo="/dashboard" />
      {isConnected && answer?.status === "open"
        ? renderReport(answer.report, answer.readAt)
        : renderLocked()}
    </div>
  );
}

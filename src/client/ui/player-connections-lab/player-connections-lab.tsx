"use client";

import { usePlayerConnectionsLab } from "@/client/server-communications/use-player-connections-lab";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import { MergeCandidates } from "./merge-candidates";
import { PlayersTable } from "./players-table";
import type { ConnectionsReport } from "@/shared-types/player-connections-lab/lab-messages";
import styles from "./player-connections-lab.module.scss";

// Who is connected, what is kept about each player, and who might be one person twice. Only an admin's
// passkey opens it.
export function PlayerConnectionsLab() {
  const { isConnected, answer, signInOptions, outcome, signIn } = usePlayerConnectionsLab();

  function renderLocked() {
    if (!isConnected || answer === undefined) return <p role="status">Connecting…</p>;
    if (answer.status === "failed") return <p role="alert">The records could not be read.</p>;
    return (
      <>
        <p>Only an admin can see this. Use your passkey to show who you are.</p>
        <button type="button" disabled={signInOptions === null} onClick={() => void signIn()}>
          Use your passkey
        </button>
        {outcome?.status === "failed" && <p role="alert">That passkey was not recognised.</p>}
        {outcome?.status === "not-admin" && (
          <p role="alert">
            That profile is not an admin. Its player ID is <code>{outcome.playerId}</code>
          </p>
        )}
      </>
    );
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

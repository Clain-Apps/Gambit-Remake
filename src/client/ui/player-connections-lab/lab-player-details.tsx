import type { LabPlayer } from "@/shared-types/player-connections-lab/lab-messages";
import styles from "./player-connections-lab.module.scss";

// Everything known about one player: their connection, account, devices and passkeys.
export function LabPlayerDetails({ player }: { player: LabPlayer }) {
  const { connection, record } = player;
  return (
    <div className={styles.details}>
      <dl>
        <Fact term="Player ID" value={player.playerId} />
        {connection && (
          <>
            <Fact term="Connected since" value={formatTime(connection.connectedAt)} />
            <Fact term="Browser key" value={connection.deviceShortId} />
            <Fact term="IP address" value={connection.ipAddress} />
          </>
        )}
        {record && (
          <>
            <Fact term="First seen" value={formatTime(record.firstSeenAt)} />
            <Fact term="Last seen" value={formatTime(record.lastSeenAt)} />
            <Fact term="Introduced" value={record.isIntroduced ? "Yes" : "No"} />
            <Fact term="Games" value={`${record.gamesFinished} finished, ${record.gamesWon} won`} />
          </>
        )}
      </dl>
      {record && (
        <>
          <h3>Devices ({record.devices.length})</h3>
          <div className={styles.tableFrame}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Browser key</th>
                  <th scope="col">IP address</th>
                  <th scope="col">Language</th>
                  <th scope="col">First used</th>
                  <th scope="col">Last used</th>
                </tr>
              </thead>
              <tbody>
                {record.devices.map((device) => (
                  <tr key={device.shortId}>
                    <td>{device.description}</td>
                    <td>{device.shortId}</td>
                    <td>{device.ipAddress ?? "—"}</td>
                    <td>{device.language ?? "—"}</td>
                    <td>{formatTime(device.firstUsedAt)}</td>
                    <td>{formatTime(device.lastUsedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Passkeys ({record.passkeys.length})</h3>
          {record.passkeys.length > 0 && (
            <div className={styles.tableFrame}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Authenticator</th>
                    <th scope="col">ID</th>
                    <th scope="col">Reached by</th>
                    <th scope="col">Synced</th>
                    <th scope="col">Added</th>
                    <th scope="col">Last used</th>
                  </tr>
                </thead>
                <tbody>
                  {record.passkeys.map((passkey) => (
                    <tr key={passkey.shortId}>
                      <td>{passkey.madeBy}</td>
                      <td>{passkey.shortId}</td>
                      <td>{passkey.reachedBy.join(", ") || "—"}</td>
                      <td>
                        {passkey.isSynced === undefined ? "—" : passkey.isSynced ? "Yes" : "No"}
                      </td>
                      <td>
                        {formatTime(passkey.createdAt)}
                        {passkey.createdOn && <small>{passkey.createdOn}</small>}
                      </td>
                      <td>
                        {passkey.lastUsedAt ? formatTime(passkey.lastUsedAt) : "—"}
                        {passkey.lastUsedOn && <small>{passkey.lastUsedOn}</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatTime(isoTime: string): string {
  return new Date(isoTime).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

import { useState } from "react";
import type {
  AccountDevice,
  AccountPasskey,
  PasskeyHome,
} from "@/shared-types/player-accounts/account-messages";
import { AccessIcon } from "./access-icon";
import styles from "./player-access.module.scss";

const whereItIs: Record<PasskeyHome, string> = {
  phone: "On a phone",
  computer: "On a computer",
  "security-key": "On a key you plug in or tap",
  "password-manager": "In a password manager",
  unknown: "Gambit wasn’t told where this is kept",
};

// Everything that can get into their profile, told apart by pictures as much as words: passkeys, which
// open and change it, and remembered browsers, which can only play.
export function PlayerAccess({
  keys,
  devices,
  isBusy,
  onFind,
  onRename,
  onDeleteKey,
  onForgetDevice,
}: {
  keys: AccountPasskey[];
  devices: AccountDevice[];
  isBusy: boolean;
  onFind(): void;
  onRename(id: string, name: string): void;
  onDeleteKey(key: AccountPasskey): void;
  onForgetDevice(device: AccountDevice): void;
}): React.JSX.Element {
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const thisDevice = devices.find((device) => device.isThisOne);
  return (
    <>
      {keys.length > 0 && (
        <section className={styles.access} aria-labelledby="passkeys">
          <h3 id="passkeys">
            <AccessIcon picture="key" />
            Passkeys &middot; {keys.length}
          </h3>
          <p>These open your profile and can change it.</p>
          <ul>
            {keys.map((key) => (
              <li key={key.id} data-in-use={key.inUse || undefined}>
                <span className={styles.picture}>
                  <AccessIcon picture={key.home} />
                </span>
                <div>
                  {renaming?.id === key.id ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        onRename(renaming.id, renaming.name);
                        setRenaming(null);
                      }}
                    >
                      <input
                        aria-label="Passkey name"
                        autoFocus
                        maxLength={40}
                        required
                        value={renaming.name}
                        onChange={({ target }) => setRenaming({ id: key.id, name: target.value })}
                      />
                      <button type="submit">Save</button>
                    </form>
                  ) : (
                    <strong>{key.name}</strong>
                  )}
                  <small>
                    {whereItIs[key.home]}
                    {key.madeBy && key.madeBy !== key.name && ` · ${key.madeBy}`}
                  </small>
                  <p className={styles.badges}>
                    {key.inUse && (
                      <em data-tone="good">
                        <AccessIcon picture="in-use" />
                        In use now
                      </em>
                    )}
                    {key.here && (
                      <em data-tone="good">
                        <AccessIcon picture={thisDevice?.kind ?? "unknown"} />
                        This device
                      </em>
                    )}
                    {key.isSynced !== undefined && (
                      <em>
                        <AccessIcon picture={key.isSynced ? "synced" : "one-place"} />
                        {key.isSynced ? "Copied to your other devices" : "In one place only"}
                      </em>
                    )}
                  </p>
                  <small>
                    Added {showDate(key.added)}
                    {key.addedFrom && ` from ${key.addedFrom}`}
                  </small>
                  <small>
                    {key.lastUsed
                      ? `Last used ${showDate(key.lastUsed)}${key.lastUsedOn ? ` on ${key.lastUsedOn}` : ""}`
                      : "No sign-in noted yet"}
                  </small>
                  <div className={styles.choices} hidden={renaming?.id === key.id}>
                    <button
                      type="button"
                      className={styles.rename}
                      aria-label={`Rename ${key.name}`}
                      disabled={isBusy}
                      onClick={() => setRenaming({ id: key.id, name: key.name })}
                    >
                      <AccessIcon picture="rename" />
                      Rename
                    </button>
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={keys.length === 1 ? undefined : `Delete ${key.name}`}
                      disabled={isBusy || keys.length === 1}
                      onClick={() => onDeleteKey(key)}
                    >
                      {keys.length === 1 ? "Your only passkey" : "Delete"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.find} disabled={isBusy} onClick={onFind}>
            Which is which? Use one and it lights up
          </button>
          <p>
            Deleting stops a passkey working here. It stays saved on the phone, computer or password
            manager until you remove it there too. One-time code generators can’t sign in to Gambit.
          </p>
        </section>
      )}
      {keys.length > 0 && (
        <section className={styles.access} aria-labelledby="devices">
          <h3 id="devices">
            <AccessIcon picture="computer" />
            Remembered browsers &middot; {devices.length}
          </h3>
          <p>
            These can play as you without a passkey. Sold or lost one? Forget it, and delete any
            passkey kept on it above.
          </p>
          <ul>
            {devices.map((device) => (
              <li key={device.id}>
                <span className={styles.picture}>
                  <AccessIcon picture={device.kind} />
                </span>
                <div>
                  <strong>{device.name}</strong>
                  <small>Last played {showDate(device.lastUsed)}</small>
                  {device.isThisOne ? (
                    <p className={styles.badges}>
                      <em data-tone="good">
                        <AccessIcon picture="in-use" />
                        You are here
                      </em>
                    </p>
                  ) : (
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={`Forget ${device.name}`}
                      disabled={isBusy}
                      onClick={() => onForgetDevice(device)}
                    >
                      Forget
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function showDate(moment: string): string {
  return new Date(moment).toLocaleDateString(undefined, { dateStyle: "medium" });
}

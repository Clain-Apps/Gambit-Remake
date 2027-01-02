import type {
  AccountPasskey,
  PasskeyHome,
  PasskeySummary,
} from "@/shared-types/player-accounts/account-messages";
import { describeDevice, readDeviceShape } from "./describe-device";
import type { KeptPasskey } from "./player-records";

// The common authenticators, from the list at github.com/passkeydeveloper/passkey-authenticator-aaguids.
// Security keys are mostly not on it, and show as their model number.
const authenticatorNames: Record<string, string> = {
  "08987058-cadc-4b81-b6e1-30de50dcbe96": "Windows Hello",
  "9ddd1817-af5a-4672-a2b9-3e3dd95000a9": "Windows Hello",
  "6028b017-b1d4-4c02-b4b3-afcdafc96bb2": "Windows Hello",
  "ea9b8d66-4d01-1d21-3ce4-b6b48cb575d4": "Google Password Manager",
  "53414d53-554e-4700-0000-000000000000": "Samsung Pass",
  "adce0002-35bc-c60a-648b-0b25f1f05503": "Chrome on Mac",
  "771b48fd-d3d4-4f74-9232-fc157ab0507a": "Edge on Mac",
  "b5397666-4885-aa6b-cebf-e52262a439a2": "Chromium browser",
  "fbfc3007-154e-4ecc-8c0b-6e020557d7bd": "Apple Passwords",
  "dd4ec289-e01d-41c9-bb89-70fa845d4bf2": "iCloud Keychain (managed)",
  "d3452668-01fd-4c12-926c-83a4204853aa": "Microsoft Password Manager",
  "bada5566-a7aa-401f-bd96-45619a55120d": "1Password",
  "d548826e-79b4-db40-a3d8-11116f7e8349": "Bitwarden",
  "531126d6-e717-415c-9320-3d9aa6981239": "Dashlane",
  "50726f74-6f6e-5061-7373-50726f746f6e": "Proton Pass",
};

// Some authenticators give no model number at all.
const noModel = "00000000-0000-0000-0000-000000000000";

const transportNames: Record<string, string> = {
  internal: "Built into the device",
  hybrid: "Phone, by scanning a code",
  usb: "USB",
  nfc: "Tap (NFC)",
  ble: "Bluetooth",
  "smart-card": "Smart card",
};

export function describePasskey(passkey: KeptPasskey): PasskeySummary {
  return {
    shortId: passkey.credentialId.slice(0, 8),
    madeBy: readMaker(),
    reachedBy: passkey.transports.map((transport) => transportNames[transport] ?? transport),
    isSynced: passkey.isBackedUp,
    createdAt: passkey.createdAt.toISOString(),
    createdOn: passkey.createdOnDevice && describeDevice(passkey.createdOnDevice),
    lastUsedAt: passkey.lastUsedAt?.toISOString(),
    lastUsedOn: passkey.lastUsedDevice && describeDevice(passkey.lastUsedDevice),
  };

  function readMaker(): string {
    const { aaguid, transports } = passkey;
    if (aaguid !== undefined && aaguid !== noModel) {
      return authenticatorNames[aaguid] ?? `Authenticator model ${aaguid}`;
    }
    const isSecurityKey = transports.some((transport) => ["usb", "nfc", "ble"].includes(transport));
    return isSecurityKey ? "Security key" : "Passkey";
  }
}

const homeNames: Record<PasskeyHome, string> = {
  phone: "Phone passkey",
  computer: "Computer passkey",
  "security-key": "Security key",
  "password-manager": "Synced passkey",
  unknown: "Passkey",
};

// As the player is shown it among their own: where it is kept, and a name they can tell it by.
export function describeOwnPasskey(passkey: KeptPasskey): Omit<AccountPasskey, "here" | "inUse"> {
  const summary = describePasskey(passkey);
  const home = readHome();
  const isGeneric = (name: string) =>
    ["Passkey", "Security key"].includes(name) || name.startsWith("Authenticator model");
  return {
    id: passkey.credentialId,
    name: passkey.label && !isGeneric(passkey.label) ? passkey.label : homeNames[home],
    home,
    madeBy: isGeneric(summary.madeBy) ? undefined : summary.madeBy,
    isSynced: passkey.isBackedUp,
    added: summary.createdAt,
    addedFrom: summary.createdOn,
    lastUsed: summary.lastUsedAt,
    lastUsedOn: summary.lastUsedOn,
  };

  function readHome(): PasskeyHome {
    const { transports, attachment } = passkey;
    if (passkey.isSyncable) return "password-manager";
    if (attachment === "platform" || (!attachment && transports.includes("internal")))
      return readDeviceShape(passkey.createdOnDevice);
    if (transports.some((transport) => ["usb", "nfc", "ble"].includes(transport)))
      return "security-key";
    return transports.includes("hybrid") ? "phone" : "unknown";
  }
}

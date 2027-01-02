import {
  markNameChosen,
  rememberManager,
  rememberPlayerName,
} from "@/client/server-communications/remembered-client";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";

// The server now counts this device as theirs. Starting again with their name remembered takes them
// straight into the lobby, or back into their game, as it would on the phone they saved it from.
export function restoreProfile({ name, manager, unlockToken }: PlayerProfile): void {
  if (unlockToken) sessionStorage.setItem("gambit-profile-unlock", unlockToken);
  rememberPlayerName(name);
  rememberManager(manager ?? null);
  markNameChosen();
  window.location.reload();
}

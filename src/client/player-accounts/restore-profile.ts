import {
  rememberManager,
  rememberPlayerName,
} from "@/client/server-communications/remembered-client";
import type { RestoredProfile } from "@/shared-types/player-accounts/account-messages";

// The server now knows this browser as theirs. Starting again with their name remembered takes them
// straight into the lobby, or back into their game, as it would on the phone they saved it from.
export function restoreProfile({ name, manager }: RestoredProfile): void {
  rememberPlayerName(name);
  rememberManager(manager ?? null);
  window.location.reload();
}

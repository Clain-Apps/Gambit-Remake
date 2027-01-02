// The players with admin access, by player id. An id is no secret: it is worth nothing without one of
// that player's passkeys. To find yours, save your profile, then sign in at /player-connections-lab.
const adminPlayerIds: readonly string[] = [];

export function isAdminPlayer(playerId: string): boolean {
  return adminPlayerIds.includes(playerId);
}

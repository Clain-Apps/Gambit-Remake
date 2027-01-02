// The players with admin access, by player id. An id is no secret: it is worth nothing without one of
// that player's passkeys. To find yours, save your profile, then sign in at /player-connections-lab.
const adminPlayerIds: readonly string[] = [
  // The owner.
  "a111bbf6c64da487a07bb1f72767a6e31c98571377d5d7964dd2b77db7be7549",
];

export function isAdminPlayer(playerId: string): boolean {
  return adminPlayerIds.includes(playerId);
}

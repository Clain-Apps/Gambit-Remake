// The rooms that fights are held in. They only change what a fight looks like, never how it goes.
export const venueNames = ["boiler-room", "bookmakers-vault"] as const;
export type VenueName = (typeof venueNames)[number];

export const venueLabels: Record<VenueName, string> = {
  "boiler-room": "Boiler Room",
  "bookmakers-vault": "Bookmakers’ Vault",
};

// The venues take turns, so everybody in a game is in the same room.
export function chooseVenueForWeek(weekNumber: number): VenueName {
  return venueNames[Math.max(0, weekNumber - 1) % venueNames.length];
}

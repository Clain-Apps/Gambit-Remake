// How long each cinematic lasts, in seconds. The server waits this long and the browser fills it.
export const cinematicSeconds = {
  sinister: 18,
  wealth: 16,
  tournamentOpening: 14,
  tournamentChampion: 8,
};

// A court case opens the same way whatever happens, then gives the verdict on each charge in turn.
export const courtCaseSeconds = { opening: 8, perCharge: 4, ending: 5 };

export function calculateCourtCaseSeconds(numberOfCharges: number): number {
  const { opening, perCharge, ending } = courtCaseSeconds;
  return opening + perCharge * numberOfCharges + ending;
}

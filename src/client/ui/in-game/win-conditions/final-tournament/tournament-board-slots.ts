// Where each empty plate sits on the painted board, as a percentage of the picture.
export type TournamentBoardSlotPlace = {
  left: number;
  top: number;
  width: number;
  height: number;
};

// Eight first-round plates, then four quarter-final winners, then the two finalists.
export const portraitSlotPlaces: TournamentBoardSlotPlace[] = [
  { left: 7.5, top: 16.09, width: 23.19, height: 5.47 },
  { left: 7.5, top: 25, width: 23.19, height: 5.63 },
  { left: 7.5, top: 35.47, width: 23.19, height: 5.47 },
  { left: 7.5, top: 44.53, width: 23.19, height: 5.63 },
  { left: 7.5, top: 55.16, width: 23.19, height: 5.63 },
  { left: 7.5, top: 64.06, width: 23.19, height: 5.63 },
  { left: 7.5, top: 74.53, width: 23.19, height: 5.63 },
  { left: 7.5, top: 83.44, width: 23.19, height: 5.63 },
  { left: 40.28, top: 20.16, width: 20.97, height: 5.78 },
  { left: 40.28, top: 39.84, width: 20.97, height: 5.63 },
  { left: 40.28, top: 59.69, width: 20.97, height: 5.63 },
  { left: 40.28, top: 78.91, width: 20.97, height: 5.63 },
  { left: 71.25, top: 31.41, width: 21.81, height: 5.31 },
  { left: 71.25, top: 69.22, width: 21.81, height: 5.47 },
];

// Left half, then right half: four first-round plates, two quarter-final winners, one finalist.
export const landscapeSlotPlaces: TournamentBoardSlotPlace[] = [
  { left: 6.02, top: 18.06, width: 11.25, height: 8.89 },
  { left: 6.02, top: 34.44, width: 11.25, height: 8.89 },
  { left: 6.02, top: 54.72, width: 11.25, height: 9.17 },
  { left: 6.02, top: 71.94, width: 11.25, height: 8.89 },
  { left: 22.58, top: 25.83, width: 10.47, height: 9.17 },
  { left: 22.58, top: 63.61, width: 10.47, height: 8.89 },
  { left: 31.25, top: 45.28, width: 10.86, height: 8.61 },
  { left: 58.2, top: 45.28, width: 10.63, height: 8.61 },
  { left: 67.03, top: 25.83, width: 10.55, height: 9.17 },
  { left: 67.03, top: 63.61, width: 10.55, height: 8.89 },
  { left: 82.81, top: 18.06, width: 11.25, height: 8.89 },
  { left: 82.81, top: 34.44, width: 11.25, height: 8.89 },
  { left: 82.81, top: 54.72, width: 11.25, height: 9.17 },
  { left: 82.81, top: 71.94, width: 11.25, height: 8.89 },
];

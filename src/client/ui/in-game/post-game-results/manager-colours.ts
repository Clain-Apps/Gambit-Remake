// One each, in a fixed order that stays apart for colour-blind eyes on the dark panel. Anybody past
// the eighth is grey.
const managerColours = [
  "#338ced",
  "#e76624",
  "#00a888",
  "#d28e05",
  "#e24d8b",
  "#0aac23",
  "#9887ef",
  "#eb6263",
];

export function readManagerColour(place: number): string {
  return managerColours[place] ?? "#8d949c";
}

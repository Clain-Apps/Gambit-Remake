// Tells the fighters apart, in the arena and in the lists beside it.
const fighterColours = [
  "#ff4a94",
  "#4fdcff",
  "#6dffa2",
  "#b58cff",
  "#ff8a5c",
  "#eef4ff",
  "#4f7dff",
  "#e0524f",
  "#2fc7a5",
  "#d98cc9",
];

export function readFighterColour(index: number): string {
  return fighterColours[index % fighterColours.length];
}

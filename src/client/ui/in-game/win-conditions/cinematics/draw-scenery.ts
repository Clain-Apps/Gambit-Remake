import type { GameImage } from "@/client/asset-preloading/game-image";
import type { Stage } from "./cinematic";
import { backdrops, closeUps, type SheetPicture } from "./cinematic-pictures";

// Hides the thin lines between the pictures on a sheet.
const sheetMargin = 5;

type Box = { x: number; y: number; width: number; height: number };

// Fills the box and cuts off what does not fit. The focus says which part of the picture stays in the
// middle, from 0 on the left to 1 on the right.
function drawFilling(
  { context, findPicture }: Stage,
  { image, columns, rows, column, row }: SheetPicture,
  box: Box,
  { zoom = 1, focus = 0.5 }: { zoom?: number; focus?: number } = {},
): void {
  const sheet = findPicture(image);
  if (sheet === undefined) return;
  const width = sheet.naturalWidth / columns - 2 * sheetMargin;
  const height = sheet.naturalHeight / rows - 2 * sheetMargin;
  const scale = Math.max(box.width / width, box.height / height) * zoom;
  const cutWidth = box.width / scale;
  const cutHeight = box.height / scale;
  const cutX = Math.min(width - cutWidth, Math.max(0, width * focus - cutWidth / 2));
  context.drawImage(
    sheet,
    (column * sheet.naturalWidth) / columns + sheetMargin + cutX,
    (row * sheet.naturalHeight) / rows + sheetMargin + (height - cutHeight) / 2,
    cutWidth,
    cutHeight,
    box.x,
    box.y,
    box.width,
    box.height,
  );
}

export function darken({ context, width, height }: Stage, amount: number): void {
  context.fillStyle = `rgb(3 5 9 / ${amount})`;
  context.fillRect(0, 0, width, height);
}

export function drawBackdrop(
  stage: Stage,
  backdrop: SheetPicture,
  options: { zoom?: number; focus?: number } = {},
): void {
  drawFilling(stage, backdrop, { x: 0, y: 0, width: stage.width, height: stage.height }, options);
}

// A wide picture: all of a wide screen. On an upright one, a panel across the middle, over a dark copy
// of itself.
export function drawPanel(
  stage: Stage,
  picture: SheetPicture,
  {
    zoom = 1,
    focus = 0.5,
    middle = 0.46,
    share = 0.5,
  }: { zoom?: number; focus?: number; middle?: number; share?: number } = {},
): void {
  const { width, height } = stage;
  if (width > height) {
    drawBackdrop(stage, picture, { zoom, focus });
    return;
  }
  drawBackdrop(stage, picture, { zoom: 1.15, focus });
  darken(stage, 0.82);
  const panelHeight = height * share;
  const y = height * middle - panelHeight / 2;
  drawFilling(stage, picture, { x: 0, y, width, height: panelHeight }, { zoom, focus });
  drawPanelEdges(stage, y, panelHeight);
}

// Somebody painted on black. The black lets the room behind them shine through, but not their clothes.
export function drawPerson(
  stage: Stage,
  person: SheetPicture | undefined,
  { size, middle = 0.5, bottom = 1 }: { size: number; middle?: number; bottom?: number },
): void {
  if (person === undefined || stage.findPicture(person.image) === undefined) return;
  const { context, width, height } = stage;
  const x = width * middle - size / 2;
  const y = height * bottom - size;

  context.save();
  const shade = context.createRadialGradient(
    x + size / 2,
    y + size * 0.62,
    size * 0.25,
    x + size / 2,
    y + size * 0.62,
    size * 0.72,
  );
  shade.addColorStop(0, "rgb(2 3 6 / 1)");
  shade.addColorStop(0.55, "rgb(2 3 6 / 0.9)");
  shade.addColorStop(1, "rgb(2 3 6 / 0)");
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "screen";
  drawFilling(stage, person, { x, y, width: size, height: size });
  context.restore();
}

// Somebody's square portrait as a panel across the screen, over the room they are in.
export function drawPortraitPanel(
  stage: Stage,
  portrait: GameImage,
  room: SheetPicture,
  zoom: number,
): void {
  const { context, width, height } = stage;
  drawBackdrop(stage, room, { zoom, focus: 0.45 });
  darken(stage, 0.6);
  const picture = stage.findPicture(portrait);
  if (picture === undefined) return;
  const panelSize = Math.min(width, height * 0.8);
  const left = (width - panelSize) / 2;
  const top = height * 0.46 - panelSize / 2;
  const size = panelSize * zoom;
  context.save();
  context.beginPath();
  context.rect(left, top, panelSize, panelSize);
  context.clip();
  context.drawImage(picture, (width - size) / 2, top + (panelSize - size) / 2, size, size);
  context.restore();
  drawPanelEdges(stage, top, panelSize);
}

function drawPanelEdges({ context, width }: Stage, top: number, panelHeight: number): void {
  context.fillStyle = "#ff4a94";
  context.fillRect(0, top - 4, width, 4);
  context.fillRect(0, top + panelHeight, width, 4);
}

// Two people, each in their own half: side by side on a wide screen, and otherwise one above the other.
export function drawPair(stage: Stage, people: [SheetPicture, SheetPicture], zoom: number): void {
  const { context, width, height } = stage;
  if (width > height) {
    const half = width / 2;
    for (const [index, person] of people.entries()) {
      drawFilling(stage, person, { x: index * half, y: 0, width: half, height }, { zoom });
    }
    context.fillStyle = "#ff4a94";
    context.fillRect(half - 3, 0, 6, height);
    return;
  }
  const half = height / 2;
  for (const [index, person] of people.entries()) {
    drawFilling(stage, person, { x: 0, y: index * half, width, height: half }, { zoom });
  }
  context.fillStyle = "#ff4a94";
  context.fillRect(0, half - 3, width, 6);
}

// Falls the same way on every screen.
export function drawRain({ context, width, height }: Stage, seconds: number, drops: number): void {
  context.save();
  context.lineWidth = 1.5;
  context.strokeStyle = "rgb(165 224 243 / 0.3)";
  context.beginPath();
  for (let drop = 0; drop < drops; drop += 1) {
    const fallen = drop * 167.25 + seconds * (760 + (drop % 11) * 95);
    const y = (fallen % (height + 80)) - 40;
    const x = (((drop * 367.2 - y * 0.14) % width) + width) % width;
    context.moveTo(x, y);
    context.lineTo(x - 3, y + 15 + (drop % 16));
  }
  context.stroke();
  context.restore();
}

// The club from across the street, with a car pulling up when it is given a time.
export function drawClub(
  stage: Stage,
  seconds: number,
  { secondsOfCar, lights = 1 }: { secondsOfCar?: number; lights?: number } = {},
): void {
  drawBackdrop(stage, backdrops.clubEntrance, { zoom: 1 + seconds * 0.02, focus: 0.54 });
  darken(stage, 0.85 * (1 - lights));
  if (secondsOfCar !== undefined) drawArrivingCar(stage, secondsOfCar);
  drawRain(stage, seconds, 260);
}

const secondsToPullUp = 1.7;
// The outline of the car, on a picture of 960 by 540.
const carOutline = [
  [30, 320],
  [48, 242],
  [204, 215],
  [304, 153],
  [554, 153],
  [675, 221],
  [874, 251],
  [902, 339],
  [850, 370],
  [75, 380],
];

function drawArrivingCar(stage: Stage, seconds: number): void {
  const { context, width, height } = stage;
  const progress = Math.min(1, Math.max(0, seconds / secondsToPullUp));
  const distanceLeft = (1 - progress) ** 2;
  context.save();
  // It stops with its lights just inside the picture.
  context.translate(width - 930 - distanceLeft * 1100, height * 0.8 - 380);
  context.fillStyle = "#010204";
  context.beginPath();
  for (const [x, y] of carOutline) context.lineTo(x, y);
  context.closePath();
  context.fill();
  context.globalCompositeOperation = "screen";
  drawFilling(stage, closeUps.car, { x: 0, y: 0, width: 960, height: 540 });
  context.restore();
}

export function drawVignette({ context, width, height }: Stage): void {
  const edge = Math.hypot(width, height) / 2;
  const shade = context.createRadialGradient(
    width / 2,
    height * 0.45,
    edge * 0.45,
    width / 2,
    height * 0.45,
    edge,
  );
  shade.addColorStop(0, "rgb(1 4 6 / 0)");
  shade.addColorStop(1, "rgb(1 4 6 / 0.8)");
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
}

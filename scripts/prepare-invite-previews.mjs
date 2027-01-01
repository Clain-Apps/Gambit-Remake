// Puts together the pictures a chat shows for an invite, from the game's own artwork, one for each hook in
// src/shared-types/player-journey/hooks.ts. Run it again when that art changes:
//   node scripts/prepare-invite-previews.mjs
import sharp from "sharp";

const interfaceFolder = "src/client/ui";
const arena = `${interfaceFolder}/in-game/fight-arena/venues/under-the-alley.webp`;
const passage = `${interfaceFolder}/landing-page/passage-on.webp`;
const logo = `${interfaceFolder}/pre-game-look/gambit-logo.webp`;
// What WhatsApp, Messenger and text messages all show in full. Chats skip a picture much over 300 KB.
const width = 1200;
const height = 630;

await savePreview("one-will-cost-you", await drawArena(), [
  await placeFighter("moth", { left: -40 }),
  await placeFighter("brawler", { left: 600 }),
  await placeLogo(),
]);

// Nothing but their outlines, because looking is not enough.
await savePreview("read-a-fighter", await drawArena(1.5), [
  await placeFighter("jace", { left: -40, isHidden: true }),
  await placeFighter("andre", { left: 600, isHidden: true }),
  await placeLogo(),
]);

await savePreview(
  "down-the-alley",
  await sharp(passage).resize({ width }).extract({ left: 0, top: 560, width, height }).toBuffer(),
  [await placeLogo({ left: 40, top: 215, logoWidth: 440 })],
);

function drawArena(brightness = 0.75) {
  return sharp(arena).resize(width, height, { fit: "cover" }).modulate({ brightness }).toBuffer();
}

async function placeFighter(name, { left, isHidden = false }) {
  const size = 640;
  const picture = sharp(`${interfaceFolder}/in-game/portraits/fighters/${name}.webp`).resize(size);
  const shown = isHidden ? picture.linear([0.07, 0.07, 0.07, 1], [4, 6, 14, 0]) : picture;
  const visible = Math.min(size, width - left) - Math.max(0, -left);
  return {
    input: await sharp(await shown.png().toBuffer())
      .extract({ left: Math.max(0, -left), top: 0, width: visible, height })
      .toBuffer(),
    left: Math.max(0, left),
    top: 0,
  };
}

async function placeLogo({ left = 410, top = 465, logoWidth = 380 } = {}) {
  return { input: await sharp(logo).resize(logoWidth).png().toBuffer(), left, top };
}

async function savePreview(name, background, layers) {
  const { size } = await sharp(background)
    .composite(layers)
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(`public/invite/${name}.jpg`);
  console.log(name, `${Math.round(size / 1024)} KB`);
}

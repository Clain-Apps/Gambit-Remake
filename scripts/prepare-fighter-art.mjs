// Turns the fighter pictures exported by the asset studio into the ones the game uses: trimmed, cleaned
// round the edges, and named after what they show. It also notes where each belongs on the shared canvas.
// Run it again whenever there is a new batch:
//   node scripts/prepare-fighter-art.mjs "<the studio's public/gambit folder>"
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const studioFolder = process.argv[2];
if (studioFolder === undefined || !existsSync(path.join(studioFolder, "layers"))) {
  console.error(
    "Say which folder holds the studio's pictures. It has a folder named layers in it.",
  );
  process.exit(1);
}

const artFolder = path.join(import.meta.dirname, "../src/client/ui/in-game/fighter-art");
const canvas = { width: 1024, height: 1280 };
const groundY = 1181;
const webpSettings = { quality: 84, alphaQuality: 90, effort: 6 };
// The pieces of a standing fighter are also shown close up, as portraits. Poses never are.
const poseScale = 0.5;
const steps = [1, 2, 3, 4, 5];

// Some poses were painted larger than the standing fighter. This makes his head, shins and feet as large
// as they are when he stands. Measure those in every new pose, and add it here when they differ.
const poseSizes = { "hands-on-knees": 0.87 };

const bodies = steps.flatMap((strength) =>
  steps.map((fitness) => ({
    name: `bodies/strength-${strength}-fitness-${fitness}`,
    source: `layers/body_s${strength}f${fitness}_base.png`,
  })),
);

const studioFaces = { young: "id_a", veteran: "id_b" };
const expressions = ["neutral", "focus", "exertion", "pain", "exhausted", "stunned", "victory"];
const heads = Object.entries(studioFaces).flatMap(([face, studioFace]) =>
  expressions.map((expression) => ({
    name: `heads/${face}-${expression}`,
    source: `layers/head_${studioFace}_${expression}.png`,
  })),
);

const clothes = [
  // Goes over the shorts of ordinary bodies, whose own hand they would cover.
  { name: "hands/near-hand", source: "layers/fg_near_hand_s3f3.png" },
  { name: "hair/pink-mohawk", source: "hair_mohawk/hair_mohawk_pink_idle.png" },
  { name: "shorts/sports-ordinary", source: "layers/shorts_style_a_mma.png" },
  { name: "shorts/sports-broad", source: "stage8_layers/shorts_style_a_mma_heavy.png" },
  { name: "shorts/cargo-ordinary", source: "layers/shorts_style_b_cargo.png" },
  { name: "shorts/cargo-broad", source: "stage8_layers/shorts_style_b_cargo_heavy_s5f1.png" },
  { name: "shorts/muay-thai-ordinary", source: "stage7_layers/shorts_style_c_muaythai.png" },
  { name: "shorts/muay-thai-broad", source: "stage8_layers/shorts_style_c_muaythai_heavy.png" },
  { name: "wraps/mismatched-ordinary", source: "stage7_layers/gear_wraps_asym.png" },
  { name: "wraps/mismatched-broad", source: "stage8_layers/gear_wraps_asym_heavy_s5f1.png" },
  { name: "wraps/black-ordinary", source: "stage7_layers/gear_wraps_black.png" },
  { name: "wraps/black-broad", source: "stage8_layers/gear_wraps_black_heavy.png" },
];

const marks = [
  { name: "marks/sweat", source: "stage7_layers/cond_sweat_body.png" },
  { name: "marks/bruises", source: "stage7_layers/cond_bruises_light_body.png" },
  { name: "marks/assault", source: "stage7_layers/cond_damage_heavy_body.png" },
];

const posesOfYoungFace = {
  "step-back": "actions_stage3/action_s3f3_retreat",
  block: "actions_stage6/action_s3f3_guard_block",
  punch: "actions_stage3/action_s3f3_punch",
  "broad-punch": "actions_stage3/action_s5f1_punch",
  uppercut: "actions_stage6/action_s3f3_uppercut",
  kick: "actions_stage3/action_s3f3_high_kick",
  hit: "actions_stage3/action_s3f3_hit_recoil",
  "hands-on-knees": "actions_stage3/action_s3f3_bent_recovery",
  stagger: "actions_stage6/action_s3f3_stunned_stagger",
  victory: "actions_stage6/action_s3f3_victory_raise",
};
const posesOfVeteranFace = {
  hit: "actions_stage6/action_s3f3_id_b_hit_recoil",
  "hands-on-knees": "actions_stage6/action_s3f3_id_b_bent_recovery",
};
const poses = Object.entries({ young: posesOfYoungFace, veteran: posesOfVeteranFace }).flatMap(
  ([face, sources]) =>
    Object.entries(sources).flatMap(([pose, source]) => [
      { pose, name: `poses/${pose}-${face}-shaved`, source: `${source}.png` },
      {
        pose,
        name: `poses/${pose}-${face}-pink-mohawk`,
        source: `actions_mohawk/${path.basename(source)}_mohawk.png`,
      },
    ]),
);

// Nobody has been painted lying down, so it is the hit, turned on its back.
const lyingPoses = poses
  .filter(({ pose }) => pose === "hit")
  .map(({ name, source }) => ({ name: name.replace("poses/hit", "poses/lying-down"), source }));
const lyingAngle = -84;
// That shows him from straight above, while the floors are seen from low down, where he looks flatter.
const lyingFlatness = 0.72;

const places = {};
for (const folder of ["bodies", "heads", "hair", "shorts", "hands", "wraps", "marks", "poses"]) {
  rmSync(path.join(artFolder, folder), { recursive: true, force: true });
  mkdirSync(path.join(artFolder, folder));
}

const bodyPixels = await Promise.all(bodies.map(({ source }) => readPixels(source)));
for (const { name, source } of [...bodies, ...heads, ...clothes]) {
  await save(name, removePaleEdge(await readPixels(source)));
}
for (const { name, source } of marks) {
  await save(name, keepInsideEveryBody(await readPixels(source)));
}
for (const { name, pose, source } of poses) {
  await save(name, removePaleEdge(await readPixels(source)), poseScale, poseSizes[pose]);
}
for (const { name, source } of lyingPoses) {
  await saveLyingDown(name, removePaleEdge(await readPixels(source)));
}
writeFileSync(
  path.join(artFolder, "picture-places.json"),
  `${JSON.stringify(Object.fromEntries(Object.entries(places).toSorted()), null, 2)}\n`,
);
console.log(`Prepared ${Object.keys(places).length} pictures.`);

async function readPixels(source) {
  const { data, info } = await sharp(path.join(studioFolder, source))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== canvas.width || info.height !== canvas.height) {
    throw new Error(`${source} is not on the shared canvas.`);
  }
  return data;
}

// Cuts off everything transparent, and remembers where the rest was. Another size grows or shrinks it
// about the middle of the ground.
async function save(name, pixels, scale = 1, size = 1) {
  const box = findBox(pixels);
  await sharp(pixels, { raw: { ...canvas, channels: 4 } })
    .extract({ left: box.x, top: box.y, width: box.width, height: box.height })
    .resize({ width: Math.round(box.width * scale * size) })
    .webp(webpSettings)
    .toFile(path.join(artFolder, `${name}.webp`));
  places[name] = {
    x: Math.round(canvas.width / 2 + (box.x - canvas.width / 2) * size),
    y: Math.round(groundY + (box.y - groundY) * size),
    width: Math.round(box.width * size),
    height: Math.round(box.height * size),
  };
}

function findBox(pixels) {
  let [left, top, right, bottom] = [canvas.width, canvas.height, -1, -1];
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (pixels[(y * canvas.width + x) * 4 + 3] < 8) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

// The studio cut its pictures out of a pale background, which left a thin light line round them. Every
// pixel at the edge that is lighter than what is just inside it takes that colour instead.
function removePaleEdge(pixels) {
  const cleaned = Buffer.from(pixels);
  const edgeWidth = 2;
  const reach = 5;
  for (let y = reach; y < canvas.height - reach; y += 1) {
    for (let x = reach; x < canvas.width - reach; x += 1) {
      const index = (y * canvas.width + x) * 4;
      if (pixels[index + 3] === 0 || !isNearEdge(x, y, edgeWidth)) continue;
      const inside = averageInside(x, y);
      if (inside === null) {
        const palest = Math.min(pixels[index], pixels[index + 1], pixels[index + 2]);
        if (palest > 120) cleaned[index + 3] = 0;
      } else if (readBrightness(pixels, index) > readBrightness(inside, 0) + 12) {
        for (let channel = 0; channel < 3; channel += 1) cleaned[index + channel] = inside[channel];
      }
    }
  }
  return cleaned;

  function isNearEdge(x, y, distance) {
    for (let down = -distance; down <= distance; down += 1) {
      for (let across = -distance; across <= distance; across += 1) {
        if (pixels[((y + down) * canvas.width + x + across) * 4 + 3] < 128) return true;
      }
    }
    return false;
  }

  function averageInside(x, y) {
    const total = [0, 0, 0];
    let count = 0;
    for (let down = -reach; down <= reach; down += 1) {
      for (let across = -reach; across <= reach; across += 1) {
        const [nearX, nearY] = [x + across, y + down];
        if (nearX < edgeWidth || nearY < edgeWidth) continue;
        if (nearX >= canvas.width - edgeWidth || nearY >= canvas.height - edgeWidth) continue;
        const near = (nearY * canvas.width + nearX) * 4;
        if (pixels[near + 3] < 250 || isNearEdge(nearX, nearY, edgeWidth)) continue;
        for (let channel = 0; channel < 3; channel += 1) total[channel] += pixels[near + channel];
        count += 1;
      }
    }
    return count === 0 ? null : total.map((sum) => sum / count);
  }
}

function readBrightness(pixels, index) {
  return pixels[index] * 0.3 + pixels[index + 1] * 0.59 + pixels[index + 2] * 0.11;
}

// Marks were painted on the average body. On a smaller one they would hang in the air beside it.
function keepInsideEveryBody(pixels) {
  const kept = Buffer.from(pixels);
  for (let index = 3; index < kept.length; index += 4) {
    const covered = Math.min(...bodyPixels.map((body) => body[index]));
    kept[index] = Math.round((kept[index] * covered) / 255);
  }
  return kept;
}

// Turned on his back, with the lowest part of him on the ground. He may be wider than the canvas.
async function saveLyingDown(name, pixels) {
  const turned = await sharp(pixels, { raw: { ...canvas, channels: 4 } })
    .rotate(lyingAngle, { background: "#0000" })
    .png()
    .toBuffer();
  const { data, info } = await sharp(turned)
    .trim({ background: "#0000", threshold: 8 })
    .png()
    .toBuffer({ resolveWithObject: true });
  const height = Math.round(info.height * lyingFlatness);
  await sharp(data)
    .resize({
      width: Math.round(info.width * poseScale),
      height: Math.round(height * poseScale),
      fit: "fill",
    })
    .webp(webpSettings)
    .toFile(path.join(artFolder, `${name}.webp`));
  places[name] = {
    x: Math.round((canvas.width - info.width) / 2),
    y: groundY - height,
    width: info.width,
    height,
  };
}

// Where the drops of vomit are at any moment of the "be-sick" animation. They follow from the time alone,
// so that everybody watching sees the same ones, however they got to that moment.

// The three retches of the animation, each weaker than the one before. Seconds into the clip.
export const heaves = [
  { from: 0.56, until: 0.9, drops: 110, speed: 1.35 },
  { from: 1.15, until: 1.42, drops: 75, speed: 1.1 },
  { from: 1.67, until: 1.82, drops: 40, speed: 0.8 },
];

const gravity = 9.81;

export type Droplet = {
  // Which retch it came out in.
  heave: number;
  // Seconds since it left the mouth.
  age: number;
  speed: number;
  // How far it strays from the middle of the stream, sideways and up or down, from -1 to 1.
  strayAcross: number;
  strayUp: number;
  radiusMetres: number;
};

export function readDroplets(seconds: number): Droplet[] {
  return heaves.flatMap(({ from, until, drops, speed }, heave) =>
    Array.from({ length: drops }, (_, index) => {
      const scatter = (salt: number) => readScatter(heave * 1000 + index, salt);
      return {
        heave,
        age: seconds - from - (index / drops) * (until - from),
        speed: speed * (0.75 + scatter(1) * 0.4),
        strayAcross: scatter(2) * 2 - 1,
        strayUp: scatter(3) * 2 - 1,
        radiusMetres: 0.012 + scatter(4) ** 2 * 0.022,
      };
    }).filter(({ age }) => age >= 0),
  );
}

type Spot = { x: number; y: number; z: number };

// Thrown from the mouth the way the face points, then falling until it lies on the floor.
export function flyDroplet(
  droplet: Droplet,
  mouth: Spot,
  facing: Spot,
): { position: Spot; velocity: Spot; isOnFloor: boolean } {
  const { age, speed, strayAcross, strayUp } = droplet;
  const velocity = {
    x: facing.x * speed + strayAcross * 0.14,
    y: facing.y * speed + strayUp * 0.14,
    z: facing.z * speed + strayUp * 0.07,
  };
  // When it reaches the floor, where it stays.
  const landsAt =
    (velocity.y + Math.sqrt(velocity.y ** 2 + 2 * gravity * Math.max(0, mouth.y))) / gravity;
  const flown = Math.min(age, landsAt);
  return {
    position: {
      x: mouth.x + velocity.x * flown,
      y: Math.max(0, mouth.y + velocity.y * flown - (gravity * flown ** 2) / 2),
      z: mouth.z + velocity.z * flown,
    },
    velocity: { x: velocity.x, y: velocity.y - gravity * flown, z: velocity.z },
    isOnFloor: age >= landsAt,
  };
}

// A number from 0 to 1 that looks random and is always the same for the same drop.
function readScatter(drop: number, salt: number): number {
  const value = Math.sin(drop * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

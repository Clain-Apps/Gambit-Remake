import {
  Color,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Object3D,
} from "three";
import { flyDroplet, heaves, readDroplets } from "./vomit-droplets";

// The vomit of a 3D fighter, from their mouth, as part of their own picture.

// From the head bone to the lips in the model at rest: up and forwards, in metres.
const mouthFromHead = new Vector3(0, 0.005, 0.125);
const forwards = new Vector3(0, 0, 1);

// Make it while the model is still at rest. `pose` puts the model at a moment of the be-sick clip.
export function createVomit(
  fighter: Object3D,
  head: Object3D,
  pose: (seconds: number) => void,
): { show(seconds: number | null): void } {
  fighter.updateMatrixWorld(true);
  const restingHead = head.getWorldPosition(new Vector3());
  const lips = head.worldToLocal(restingHead.clone().add(mouthFromHead));
  const ahead = head.worldToLocal(restingHead.clone().add(mouthFromHead).add(forwards));

  // Where the mouth is and where the face points in each retch.
  const mouths = heaves.map(({ from }) => {
    pose(from + 0.1);
    fighter.updateMatrixWorld(true);
    const mouth = fighter.worldToLocal(head.localToWorld(lips.clone()));
    const facing = fighter.worldToLocal(head.localToWorld(ahead.clone())).sub(mouth);
    return { mouth, facing: facing.normalize() };
  });

  const most = heaves.reduce((total, { drops }) => total + drops, 0);
  const drops = new InstancedMesh(
    new SphereGeometry(1, 8, 6),
    new MeshStandardMaterial({ roughness: 0.3 }),
    most,
  );
  const colours = [new Color(0x8d8420), new Color(0xa89535), new Color(0x6f7a24)];
  for (let index = 0; index < most; index++) drops.setColorAt(index, colours[index % 3]);
  drops.frustumCulled = false;
  drops.count = 0;
  fighter.add(drops);

  const placing = new Matrix4();
  const turn = new Quaternion();
  const size = new Vector3();

  function show(seconds: number | null): void {
    const flying = seconds === null ? [] : readDroplets(seconds);
    drops.count = flying.length;
    for (const [index, droplet] of flying.entries()) {
      const { mouth, facing } = mouths[droplet.heave];
      const { position, velocity, isOnFloor } = flyDroplet(droplet, mouth, facing);
      const radius = droplet.radiusMetres;
      const heading = new Vector3(velocity.x, velocity.y, velocity.z);
      // Drawn out along its flight so that the drops run into a stream, and flat once it has landed.
      if (isOnFloor) {
        turn.identity();
        size.set(radius * 2.4, radius * 0.45, radius * 2.4);
      } else {
        size.set(radius, radius, radius * (1 + heading.length() * 0.45));
        turn.setFromUnitVectors(forwards, heading.normalize());
      }
      placing.compose(new Vector3(position.x, position.y, position.z), turn, size);
      drops.setMatrixAt(index, placing);
    }
    drops.instanceMatrix.needsUpdate = true;
  }

  return { show };
}

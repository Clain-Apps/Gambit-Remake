import {
  AmbientLight,
  type AnimationClip,
  AnimationMixer,
  Color,
  DirectionalLight,
  Group,
  LoopOnce,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { FighterBody } from "@/shared-types/game/fighter-look";
import { choosePaintedFace, type FighterExpression } from "../../fighter-art/fighter-expressions";
import { readModelPhysique } from "./model-physique";
import type { readModelVersion } from "./model-files";
import { createVomit } from "./vomit";

// Draws a 3D fighter from the Blender file. There is one copy of each model, which is shaped and posed
// afresh for every picture, the way Blender's "Game view" scene shows it.

// One for every model, because a browser only lets a page have a few.
let sharedRenderer: WebGLRenderer | null = null;
// What several models use is only fetched once.
const movements = new Map<string, Promise<AnimationClip[]>>();
const textures = new Map<string, Promise<Texture>>();

export type ModelClip = { name: string; seconds: number; weight: number };

export type ModelView = {
  body: FighterBody;
  expression: FighterExpression;
  // From 0 for dry to 1 for dripping.
  sweat: number;
  isBruised: boolean;
  wasAssaulted: boolean;
  clips: ModelClip[];
  facing: "left" | "right";
  // From 0 for side on, as they fight, to 1 for square to the camera.
  turnedToCamera: number;
  // What the picture covers, in metres from the feet: across towards the right, and upwards.
  area: { left: number; right: number; bottom: number; top: number };
  width: number;
  height: number;
};

export type FighterModel = {
  // The same canvas every time, so copy it before asking for the next.
  render(view: ModelView): HTMLCanvasElement;
};

export const modelHeightMetres = 1.749;

// How far round towards the camera a fighter is turned from side on.
const fightingTurn = (15 * Math.PI) / 180;
const squareToCamera = -Math.PI / 2;

// What a face does besides moving: the colour the skin of the face takes, and what is laid over the
// eyes, by the name of its material.
const faceTints: Partial<Record<FighterExpression, [number, number, number]>> = {
  sick: [0.8, 1.02, 0.62],
};
// "Eyes Red" is laid over nobody: a rampage shows as the red glow around the fighter, not on the face.
const eyeOverlays: Partial<Record<string, FighterExpression | "never">> = {
  "Eyes Spiral": "hallucinating",
  "Eyes Red": "never",
};

export async function createFighterModel(
  modelFiles: ReturnType<typeof readModelVersion>["files"],
): Promise<FighterModel> {
  // Throws on a phone without 3D drawing, before anything is downloaded.
  const renderer = (sharedRenderer ??= new WebGLRenderer({ alpha: true, antialias: true }));
  const [gltf, clips, softNormal, bruises, assault, sweat] = await Promise.all([
    loadGltf(modelFiles.model),
    modelFiles.movements === null ? null : loadMovements(modelFiles.movements),
    loadTexture(modelFiles.softNormal),
    loadTexture(modelFiles.bruises, true),
    loadTexture(modelFiles.assault, true),
    loadTexture(modelFiles.sweat),
  ]);

  const fighter = new Group();
  fighter.add(gltf.scene);
  const scene = new Scene();
  scene.add(fighter, ...createLights());
  const camera = new OrthographicCamera();
  camera.position.set(-8, 0, 0);
  camera.lookAt(0, 0, 0);

  const meshes: Mesh[] = [];
  const laidOverEyes: { mesh: Mesh; expression: FighterExpression | "never" }[] = [];
  let skin: MeshStandardMaterial | null = null;
  gltf.scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    meshes.push(object);
    // A posed body moves outside the box it was modelled in.
    object.frustumCulled = false;
    const material = object.material as MeshStandardMaterial;
    if (material.name === "Skin") skin = material;
    const expression = eyeOverlays[material.name];
    if (expression) laidOverEyes.push({ mesh: object, expression });
  });
  if (skin === null) throw new Error("The fighter model has no skin.");
  const skinMaterial: MeshStandardMaterial = skin;
  const tonedNormal = skinMaterial.normalMap;
  const marks = showMarksOnSkin(skinMaterial, { bruises, assault, sweat });

  const mixer = new AnimationMixer(gltf.scene);
  const actions = new Map(
    (clips ?? gltf.animations).map((clip) => {
      const action = mixer.clipAction(clip);
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      return [clip.name.replace("fighter.", ""), action];
    }),
  );

  function pose(clips: ModelClip[]): void {
    mixer.stopAllAction();
    for (const { name, seconds, weight } of clips) {
      const action = actions.get(name);
      if (action === undefined) continue;
      action.reset().play();
      action.setEffectiveWeight(weight);
      action.time = Math.min(seconds, action.getClip().duration - 0.001);
    }
    mixer.update(0);
  }

  const head = gltf.scene.getObjectByName("mixamorigHead");
  if (head === undefined) throw new Error("The fighter model has no head.");
  const vomit = createVomit(fighter, head, (seconds) =>
    pose([{ name: "be-sick", seconds, weight: 1 }]),
  );

  function shape(body: FighterBody, expression: FighterExpression): void {
    const { strength, fitness } = readModelPhysique(body);
    // A retired model has only the painted faces, and shows the nearest of them.
    // The victory face is a wide grin. A winner stares, hard and closed-mouthed, instead.
    const worn = expression === "victory" ? "focus" : expression;
    const face = hasFace(worn) ? worn : choosePaintedFace(worn).expression;
    const weights = new Map([
      [nameFaceShape(face), 1],
      [`physique_s${strength}_f${fitness}`, 1],
    ]);
    for (const { morphTargetDictionary, morphTargetInfluences } of meshes) {
      if (!morphTargetDictionary || !morphTargetInfluences) continue;
      for (const [name, index] of Object.entries(morphTargetDictionary)) {
        morphTargetInfluences[index] = weights.get(name) ?? 0;
      }
    }
    skinMaterial.normalMap = fitness < 3 ? softNormal : tonedNormal;
  }

  function nameFaceShape(expression: FighterExpression): string {
    return `face_${expression.replace("-", "_")}`;
  }

  function hasFace(expression: FighterExpression): boolean {
    return meshes.some((mesh) => nameFaceShape(expression) in (mesh.morphTargetDictionary ?? {}));
  }

  function render(view: ModelView): HTMLCanvasElement {
    const { area, width, height, facing, turnedToCamera } = view;
    shape(view.body, view.expression);
    marks.sweat.value = view.sweat;
    marks.bruises.value = view.isBruised ? 1 : 0;
    marks.assault.value = view.wasAssaulted ? 1 : 0;
    marks.faceTint.value.setRGB(...(faceTints[view.expression] ?? [1, 1, 1]));
    for (const { mesh, expression } of laidOverEyes) mesh.visible = expression === view.expression;
    pose(view.clips);
    // Stills of somebody feeling ill are taken before the first retch, so they stay clean.
    vomit.show(view.clips.find(({ name }) => name === "be-sick")?.seconds ?? null);
    // Somebody facing left goes the other way round, so that both turn through their front.
    const sideOn = facing === "right" ? -fightingTurn : Math.PI + fightingTurn;
    const front = facing === "right" ? squareToCamera : squareToCamera + 2 * Math.PI;
    fighter.rotation.y = sideOn + (front - sideOn) * turnedToCamera;
    Object.assign(camera, area);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    return renderer.domElement;
  }

  return { render };
}

function loadGltf(address: string) {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(address);
}

function loadMovements(address: string): Promise<AnimationClip[]> {
  return fetchOnce(movements, address, async () => (await loadGltf(address)).animations);
}

function loadTexture(address: string, isColour = false): Promise<Texture> {
  return fetchOnce(textures, address, async () => {
    const texture = await new TextureLoader().loadAsync(address);
    texture.flipY = false;
    texture.colorSpace = isColour ? SRGBColorSpace : NoColorSpace;
    return texture;
  });
}

// A download that fails is tried again the next time.
function fetchOnce<Fetched>(
  kept: Map<string, Promise<Fetched>>,
  address: string,
  download: () => Promise<Fetched>,
): Promise<Fetched> {
  let fetched = kept.get(address);
  if (fetched === undefined) {
    fetched = download().catch((error: unknown) => {
      kept.delete(address);
      throw error;
    });
    kept.set(address, fetched);
  }
  return fetched;
}

// The two suns and the dim room of the "Game view" scene.
function createLights() {
  const key = new DirectionalLight(new Color().setRGB(1, 0.93, 0.85), 3.2);
  key.position.set(-0.627, 0.643, 0.439);
  const fill = new DirectionalLight(new Color().setRGB(0.62, 0.7, 1), 1.1);
  fill.position.set(-0.604, 0.342, -0.72);
  const room = new AmbientLight(new Color().setRGB(0.045, 0.04, 0.055), Math.PI);
  return [key, fill, room];
}

// Lays bruises and the marks of an assault over the skin, makes the sweaty places darker and
// glossier, and colours the face.
function showMarksOnSkin(
  material: MeshStandardMaterial,
  maps: { bruises: Texture; assault: Texture; sweat: Texture },
) {
  const amounts = {
    bruises: { value: 0 },
    assault: { value: 0 },
    sweat: { value: 0 },
    faceTint: { value: new Color(1, 1, 1) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      bruisesMap: { value: maps.bruises },
      assaultMap: { value: maps.assault },
      sweatMap: { value: maps.sweat },
      bruisesAmount: amounts.bruises,
      assaultAmount: amounts.assault,
      sweatAmount: amounts.sweat,
      faceTint: amounts.faceTint,
    });
    // How much of each place is face. A model without it reads nothing, and is never coloured.
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float _faceflush;
        varying float vFaceFlush;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vFaceFlush = _faceflush;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D bruisesMap, assaultMap, sweatMap;
        uniform float bruisesAmount, assaultAmount, sweatAmount;
        uniform vec3 faceTint;
        varying float vFaceFlush;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        diffuseColor.rgb *= mix(vec3(1.0), faceTint, vFaceFlush);
        vec4 bruise = texture2D(bruisesMap, vMapUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, bruise.rgb, bruise.a * bruisesAmount);
        vec4 wound = texture2D(assaultMap, vMapUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, wound.rgb, wound.a * assaultAmount);
        float wetness = texture2D(sweatMap, vMapUv).r * sweatAmount;
        diffuseColor.rgb *= 1.0 - 0.18 * wetness;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.22, wetness);`,
      );
  };
  return amounts;
}

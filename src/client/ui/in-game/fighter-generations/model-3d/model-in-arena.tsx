import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { readIsPowerSaving } from "@/client/ui/power-saving";
import styles from "../../fight-arena/fight-scene.module.scss";
import { MissingArtAboveHead, standingHeight } from "../../fight-arena/fighter-figure";
import { describeMissingMomentArt } from "../../fight-arena/describe-missing-moment-art";
import type { CameraView, FighterInVenue } from "../../fight-arena/follow-fight";
import { readFlourish, type Flourish } from "../../fight-arena/read-flourish";
import { readVisibleCondition } from "../../fight-arena/read-visible-condition";
import type { FighterBody } from "@/shared-types/game/fighter-look";
import { chooseClips, chooseTurnToCamera } from "./choose-clips";
import type { FighterModel } from "./fighter-model";
import { modelPictureArea as area } from "./model-measurements";
import { readModelVersion, type ModelName } from "./model-files";
import { describeModelArea } from "./model-sprite";

const mostPixelsAcross = 700;

// One 3D fighter in the arena, on a canvas of their own between the drawings around them.
export function ModelInArena({
  model,
  modelName,
  body,
  fighterAtTime,
  camera,
  stepAcross,
}: {
  model: FighterModel;
  modelName: ModelName;
  body: FighterBody;
  fighterAtTime: FighterInVenue;
  camera: CameraView;
  stepAcross: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { x, y, scale, pose, mood, facing } = fighterAtTime;
  const height = standingHeight * scale;
  const viewLeft = camera.centreX - camera.width / 2;
  const viewTop = -camera.centreY - camera.height / 2;
  const share = (length: number, of: number) => `${((length / of) * 100).toFixed(3)}%`;
  const flourish = readFlourish(fighterAtTime);
  const missingArt = describeMissingMomentArt(fighterAtTime);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || canvas.clientWidth === 0) return;
    const sharpness = readIsPowerSaving() ? 1 : Math.min(2, window.devicePixelRatio);
    const width = Math.min(mostPixelsAcross, Math.round(canvas.clientWidth * sharpness));
    const pixelsHigh = Math.round((width * area.height) / area.width);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const picture = model.render({
      ...readVisibleCondition(fighterAtTime),
      body,
      clips: chooseClips(fighterAtTime, readModelVersion(modelName).animations),
      facing,
      turnedToCamera: chooseTurnToCamera(fighterAtTime),
      area: describeModelArea(area),
      width,
      height: pixelsHigh,
    });
    context.clearRect(0, 0, width, pixelsHigh);
    context.drawImage(picture, 0, 0);
  });

  return (
    <div
      className={styles.fighter}
      data-mood={pose === "knocked-out" ? undefined : mood}
      data-down={pose === "knocked-out" || undefined}
      data-skillful={flourish !== null || undefined}
    >
      {pose !== "knocked-out" && (
        <svg
          viewBox={[viewLeft, viewTop, camera.width, camera.height].join(" ")}
          className={styles.wholeLayer}
          aria-hidden="true"
        >
          <ellipse
            cx={x}
            cy={-y}
            rx={height * 0.29}
            ry={height * 0.069}
            fill="url(#fighter-shadow)"
          />
        </svg>
      )}
      <canvas
        ref={canvasRef}
        className={styles.figure}
        style={{
          position: "absolute",
          left: share(x + stepAcross + area.left * height - viewLeft, camera.width),
          top: share(-y + area.top * height - viewTop, camera.height),
          width: share(area.width * height, camera.width),
          height: share(area.height * height, camera.height),
          ...(flourish && describeFlourish(flourish, facing)),
        }}
      />
      {missingArt !== null && (
        <svg
          viewBox={[viewLeft, viewTop, camera.width, camera.height].join(" ")}
          className={styles.wholeLayer}
          aria-hidden="true"
        >
          <g transform={`translate(${x + stepAcross} ${-y}) scale(${scale})`}>
            <MissingArtAboveHead missingArt={missingArt} height={1} isNamed={false} />
          </g>
        </svg>
      )}
    </div>
  );
}

// Percentages in a transform are of the canvas itself.
function describeFlourish(
  { forwards, up, spin }: Flourish,
  facing: FighterInVenue["facing"],
): CSSProperties {
  const direction = facing === "right" ? 1 : -1;
  const across = (forwards * direction * 100) / area.width;
  const middleOfBody = { across: -area.left / area.width, down: (-0.5 - area.top) / area.height };
  return {
    transform: `translate(${across.toFixed(2)}%, ${((-up * 100) / area.height).toFixed(2)}%) rotate(${(spin * direction).toFixed(2)}deg)`,
    transformOrigin: `${(middleOfBody.across * 100).toFixed(2)}% ${(middleOfBody.down * 100).toFixed(2)}%`,
  };
}

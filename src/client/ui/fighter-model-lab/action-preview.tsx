import { useEffect, useRef } from "react";
import { freshCondition } from "@/client/ui/in-game/fighter-art/picture-fighter";
import {
  chooseClips,
  chooseTurnToCamera,
} from "@/client/ui/in-game/fighter-generations/model-3d/choose-clips";
import type { FighterModel } from "@/client/ui/in-game/fighter-generations/model-3d/fighter-model";
import {
  readModelVersion,
  type ModelName,
} from "@/client/ui/in-game/fighter-generations/model-3d/model-files";
import { modelPictureArea as area } from "@/client/ui/in-game/fighter-generations/model-3d/model-measurements";
import { describeModelArea } from "@/client/ui/in-game/fighter-generations/model-3d/model-sprite";
import type { FighterBody } from "@/shared-types/game/fighter-look";
import styles from "./fighter-model-lab.module.scss";
import { readActionMoment, type ModelAction } from "./list-model-actions";

const mostPixelsAcross = 500;

// The 3D fighter doing one thing over and over, chosen by the same rules as in the arena.
export function ActionPreview({
  model,
  modelName,
  body,
  action,
}: {
  model: FighterModel;
  modelName: ModelName;
  body: FighterBody;
  action: ModelAction;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let isVisible = false;
    let drawn = "";
    let frame = requestAnimationFrame(draw);
    // Only what is on screen is drawn, so that a phone can keep up.
    const watcher = new IntersectionObserver(([entry]) => (isVisible = entry.isIntersecting));
    watcher.observe(canvas);

    function draw(now: number): void {
      frame = requestAnimationFrame(draw);
      if (!isVisible || !canvas || !context) return;
      const sharpness = Math.min(2, window.devicePixelRatio);
      const width = Math.min(mostPixelsAcross, Math.round(canvas.clientWidth * sharpness));
      const height = Math.round((width * area.height) / area.width);
      const moment = readActionMoment(action, now);
      const clips = chooseClips(moment, readModelVersion(modelName).animations);
      const turnedToCamera = chooseTurnToCamera(moment);
      // Nothing moves during the pause, so it is not drawn again.
      const picture = JSON.stringify([clips, turnedToCamera, width]);
      if (width === 0 || picture === drawn) return;
      drawn = picture;
      canvas.width = width;
      canvas.height = height;
      context.drawImage(
        model.render({
          ...freshCondition,
          body,
          clips,
          facing: "right",
          turnedToCamera,
          area: describeModelArea(area),
          width,
          height,
        }),
        0,
        0,
      );
    }

    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [model, modelName, body, action]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.preview}
      style={{ aspectRatio: `${area.width} / ${area.height}` }}
      role="img"
      aria-label={action.name}
    />
  );
}

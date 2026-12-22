import { useEffect, useRef, useState } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import { createFlickeringLamp } from "@/client/ui/pre-game-look/flickering-lamp";
import { useRain } from "@/client/ui/pre-game-look/rain/use-rain";
import { passageLampOffPicture, passagePicture } from "./landing-page-pictures";
import { describePassageRain } from "./passage-rain-scene";
import styles from "./passage-scene.module.scss";

// The open way in to the club, on a wet night. It rains over the whole screen, wherever the artwork
// is on it.
export function PassageScene() {
  const { unlitPassageReference, lamp } = usePassageLamp();
  const { canvasReference, nearCanvasReference } = useRain(describePassageRain, lamp);

  return (
    <div className={styles.passageScene} aria-hidden="true">
      <div className={styles.artwork}>
        <div className={styles.pictures}>
          <GamePicture image={passagePicture} className={styles.passage} />
          <div ref={unlitPassageReference} className={styles.unlitPassage}>
            <GamePicture image={passageLampOffPicture} className={styles.passage} />
          </div>
        </div>
        <canvas ref={canvasReference} className={styles.rain} />
        <canvas ref={nearCanvasReference} className={styles.rain} />
      </div>
    </div>
  );
}

// The lamp only starts to flicker once both pictures can be shown.
function usePassageLamp() {
  const unlitPassageReference = useRef<HTMLDivElement>(null);
  const [lamp] = useState(createFlickeringLamp);

  useEffect(() => {
    let hasLeft = false;
    Promise.all([passagePicture, passageLampOffPicture].map(decodeImage))
      .then(() => {
        const unlitPassage = unlitPassageReference.current;
        if (!hasLeft && unlitPassage !== null) lamp.showOn(unlitPassage);
      })
      // The lamp stays lit without them.
      .catch(() => undefined);
    return () => {
      hasLeft = true;
    };
  }, [lamp]);

  return { unlitPassageReference, lamp };
}

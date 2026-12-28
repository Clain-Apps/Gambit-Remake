import { useState } from "react";
import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import { listFramesOfPose } from "@/client/ui/in-game/fighter-generations/drawn-2d/choose-fighter-frame";
import {
  drawnSprites,
  type DrawnGeneration,
} from "@/client/ui/in-game/fighter-generations/drawn-2d/read-drawn-sprite";
import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import type { FighterBody, FighterLook } from "@/shared-types/game/fighter-look";
import styles from "./fighter-model-lab.module.scss";
import { LabChoice } from "./lab-choice";
import {
  countStanceArt,
  createLabLook,
  hasStanceArt,
  shownBodies,
  stanceNames,
  stances,
} from "./list-stance-art";

const generationNames: Record<DrawnGeneration, string> = {
  "original-game": "Original game",
  "stick-figure": "Stick figure",
  "painted-men": "Painted men",
  ash: "Ash",
  rook: "Rook",
  "bald-man": "Bald man",
  layered: "Layered",
};

const usualBody: FighterBody = "strength-3-fitness-3";

// Every 2D way fighters have been drawn: the series of frames for each stance, and what is missing.
export function Drawn2dTab() {
  const [generation, setGeneration] = useState<DrawnGeneration>();
  const [body, setBody] = useState<FighterBody>(usualBody);

  return (
    <>
      <fieldset className={styles.grid}>
        <legend>Fighter model</legend>
        {(Object.keys(drawnSprites) as DrawnGeneration[]).map((name) => (
          <LabChoice
            key={name}
            group="generation"
            isChosen={generation === name}
            onChoose={() => {
              setGeneration(name);
              setBody(usualBody);
            }}
          >
            <Still look={createLabLook(name, usualBody)} frame="guard" />
            <strong>{generationNames[name]}</strong>
            <span>
              {countStanceArt(name, shownBodies)} of {stances.length * shownBodies.length}
            </span>
          </LabChoice>
        ))}
      </fieldset>
      {generation !== undefined && (
        <>
          <fieldset className={styles.grid}>
            <legend>Physique of {generationNames[generation]}</legend>
            {shownBodies.map((shownBody) => {
              const [, strength, , fitness] = shownBody.split("-");
              return (
                <LabChoice
                  key={shownBody}
                  group="body"
                  isChosen={body === shownBody}
                  onChoose={() => setBody(shownBody)}
                >
                  <strong>
                    Strength {strength}, fitness {fitness}
                  </strong>
                  <span>
                    {countStanceArt(generation, [shownBody])} of {stances.length}
                  </span>
                </LabChoice>
              );
            })}
          </fieldset>
          <ul className={styles.stances}>
            {stances.map((stance) => (
              <Stance key={stance} look={createLabLook(generation, body)} stance={stance} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Stance({ look, stance }: { look: FighterLook; stance: FighterPose }) {
  return (
    <li>
      <h2>{stanceNames[stance]}</h2>
      {hasStanceArt(look, stance) ? (
        <div className={styles.frames}>
          {listFramesOfPose(stance).map((frame) => (
            <Still key={frame} look={look} frame={frame} />
          ))}
        </div>
      ) : (
        <ArtPlaceholder name="No art" className={styles.noArt} />
      )}
    </li>
  );
}

function Still({ look, frame }: { look: FighterLook; frame: FighterFrame }) {
  const { box, picture } = readFighterSprite(look, frame);
  return (
    <svg
      className={styles.still}
      viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`}
      aria-hidden="true"
    >
      {picture}
    </svg>
  );
}

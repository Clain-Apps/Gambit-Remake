"use client";

import { useState, type ReactNode } from "react";
import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import { listFramesOfPose } from "@/client/ui/in-game/fight-arena/choose-fighter-frame";
import type { FighterFrame } from "@/client/ui/in-game/fighter-art/fighter-frames";
import { readFighterSprite } from "@/client/ui/in-game/fighter-generations/read-fighter-sprite";
import type { FighterPose } from "@/shared-types/game/fight-recording";
import {
  fighterGenerations,
  type FighterBody,
  type FighterGeneration,
  type FighterLook,
} from "@/shared-types/game/fighter-look";
import styles from "./fighter-model-lab.module.scss";
import {
  countStanceArt,
  createLabLook,
  hasStanceArt,
  shownBodies,
  stanceNames,
  stances,
} from "./list-stance-art";

const generationNames: Record<FighterGeneration, string> = {
  "original-game": "Original game",
  "stick-figure": "Stick figure",
  "painted-men": "Painted men",
  ash: "Ash",
  rook: "Rook",
  "bald-man": "Bald man",
  layered: "Layered",
  "blender-model": "Blender model",
};

const usualBody: FighterBody = "strength-3-fitness-3";

// For developing the game: every way fighters have been drawn, and which art each still lacks.
export function FighterModelLab() {
  const [generation, setGeneration] = useState<FighterGeneration>();
  const [body, setBody] = useState<FighterBody>(usualBody);

  return (
    <div className={styles.lab}>
      <DevPageHeader title="Fighter models" backTo="/dashboard" />
      <fieldset className={styles.grid}>
        <legend>Fighter model</legend>
        {fighterGenerations.map((name) => (
          <Choice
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
          </Choice>
        ))}
      </fieldset>
      {generation !== undefined && (
        <>
          <fieldset className={styles.grid}>
            <legend>Physique of {generationNames[generation]}</legend>
            {shownBodies.map((shownBody) => {
              const [, strength, , fitness] = shownBody.split("-");
              return (
                <Choice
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
                </Choice>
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
    </div>
  );
}

function Choice({
  group,
  isChosen,
  onChoose,
  children,
}: {
  group: string;
  isChosen: boolean;
  onChoose(): void;
  children: ReactNode;
}) {
  return (
    <label className={styles.choice}>
      <input type="radio" name={group} checked={isChosen} onChange={onChoose} />
      {children}
    </label>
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
        <ArtPlaceholder name="No model" className={styles.noModel} />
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

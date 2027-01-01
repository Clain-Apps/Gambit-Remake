import { useState } from "react";
import { WholeFighter } from "@/client/ui/in-game/fighter-art/whole-fighter";
import { useFighterModels } from "@/client/ui/in-game/fighter-generations/model-3d/load-fighter-model";
import { readModelName } from "@/client/ui/in-game/fighter-generations/model-3d/model-files";
import { blenderFighters, type FighterBody } from "@/shared-types/game/fighter-look";
import { ActionPreview } from "./action-preview";
import styles from "./fighter-model-lab.module.scss";
import { LabChoice } from "./lab-choice";
import { modelActions } from "./list-model-actions";
import { createLabLook, shownBodies } from "./list-stance-art";

// The latest first, each saved fighter, then each version they have replaced.
const characters = [
  ...blenderFighters.map((character) => ({
    generation: "blender-model" as const,
    character,
    name: character[0].toUpperCase() + character.slice(1),
  })),
  { generation: "blender-model-3", character: "jessy", name: "Blender fighter 3" },
  { generation: "blender-model-2", character: "jessy", name: "Blender fighter 2" },
  { generation: "blender-model-1", character: "jessy", name: "Blender fighter 1" },
] as const;

// Every 3D character in every physique, playing each of their animations.
export function Model3dTab() {
  const [character, setCharacter] = useState<(typeof characters)[number]>(characters[0]);
  const [body, setBody] = useState<FighterBody>("strength-3-fitness-3");
  // Every one in the list is drawn from a model.
  const modelName = readModelName({ ...character, body })!;
  const model = useFighterModels([modelName])[modelName];

  return (
    <>
      <fieldset className={styles.grid}>
        <legend>Character</legend>
        {characters.map((shown) => (
          <LabChoice
            key={shown.name}
            group="character"
            isChosen={character === shown}
            onChoose={() => setCharacter(shown)}
          >
            <WholeFighter
              look={createLabLook(shown.generation, "strength-3-fitness-3", shown.character)}
              frame="guard"
              className={styles.still}
            />
            <strong>{shown.name}</strong>
          </LabChoice>
        ))}
      </fieldset>
      <fieldset className={styles.grid}>
        <legend>Physique</legend>
        {shownBodies.map((shownBody) => {
          const [, strength, , fitness] = shownBody.split("-");
          return (
            <LabChoice
              key={shownBody}
              group="model-body"
              isChosen={body === shownBody}
              onChoose={() => setBody(shownBody)}
            >
              <WholeFighter
                look={createLabLook(character.generation, shownBody, character.character)}
                frame="guard"
                className={styles.still}
              />
              <strong>
                Strength {strength}, fitness {fitness}
              </strong>
            </LabChoice>
          );
        })}
      </fieldset>
      {model === undefined ? (
        <p role="status">Loading the 3D model…</p>
      ) : (
        <ul className={styles.actions}>
          {modelActions.map((action) => (
            <li key={action.name}>
              <h2>{action.name}</h2>
              <ActionPreview model={model} modelName={modelName} body={body} action={action} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

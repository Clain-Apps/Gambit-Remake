import { useEffect, useRef, useState, type ReactNode } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import { abilityDefinitions, abilityNames } from "@/shared-game-rules/ability-definitions";
import { isAbilityInMode } from "@/shared-game-rules/game-modes";
import {
  explainAbilityBlock,
  explainPerformerBlock,
  explainTargetBlock,
  type Block,
} from "@/shared-game-rules/explain-order-block";
import { describeDuration } from "@/shared-game-rules/long-jobs";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./ability-list.module.scss";
import { useOffice } from "./office-context";
import { abilityPictures } from "./pictures/ability-pictures";
import { RemedyButton } from "./remedy-button";

// Everything that can be ordered from here, as one tile each. Pressing a tile that cannot be used now
// says why underneath, and never gives an order.
export function AbilityList({
  names,
  performerId,
  targetId,
  isLargeGrid = false,
  lastTile,
}: {
  names: AbilityName[];
  performerId?: string;
  targetId?: string;
  // Rows of three big tiles.
  isLargeGrid?: boolean;
  lastTile?: ReactNode;
}) {
  const { gameView, openPage } = useOffice();
  const [explainedName, setExplainedName] = useState<AbilityName>();
  const explanationReference = useRef<HTMLDivElement>(null);
  const shownNames = names.filter((name) => isAbilityInMode(gameView.gameMode, name));
  // Worked out again on every update, so the reason goes away together with the block.
  const explainedBlock =
    explainedName === undefined ? null : findBlock(gameView, explainedName, performerId, targetId);

  useEffect(() => {
    if (explainedName !== undefined) {
      explanationReference.current?.scrollIntoView({ block: "nearest" });
    }
  }, [explainedName]);

  return (
    <div className={styles.abilities}>
      <ul className={styles.abilityTiles} data-large-grid={isLargeGrid || undefined}>
        {shownNames.map((abilityName) => {
          const { label, moneyCost } = abilityDefinitions[abilityName];
          const isBlocked = findBlock(gameView, abilityName, performerId, targetId) !== null;
          return (
            <li key={abilityName}>
              <button
                type="button"
                className={styles.abilityTile}
                aria-disabled={isBlocked}
                aria-expanded={isBlocked ? abilityName === explainedName : undefined}
                onClick={() => {
                  if (isBlocked) {
                    setExplainedName(abilityName === explainedName ? undefined : abilityName);
                  } else {
                    setExplainedName(undefined);
                    openPage({ name: "order", abilityName, performerId, targetId });
                  }
                }}
              >
                <GamePicture image={abilityPictures[abilityName]} className={styles.tilePicture} />
                <span className={styles.tileCaption}>
                  {targetId === undefined ? label : shortenLabel(label)}
                </span>
                <span className="visually-hidden">, costs ${moneyCost}</span>
              </button>
            </li>
          );
        })}
        {lastTile !== undefined && <li>{lastTile}</li>}
      </ul>
      <div ref={explanationReference} role="status">
        {explainedName !== undefined && explainedBlock !== null && (
          <p className={styles.explanation}>
            <strong>{abilityDefinitions[explainedName].label}</strong>: not now.{" "}
            {explainedBlock.reason} <RemedyButton block={explainedBlock} />
          </p>
        )}
      </div>
    </div>
  );
}

// Looks like the others, but only opens a page: it is never blocked, and orders nothing.
export function PageTile({
  image,
  caption,
  onOpen,
}: {
  image: GameImage;
  caption: string;
  onOpen(): void;
}) {
  return (
    <button type="button" className={styles.abilityTile} onClick={onOpen}>
      <GamePicture image={image} className={styles.tilePicture} />
      <span className={styles.tileCaption}>{caption}</span>
    </button>
  );
}

// On somebody's own card it is plain who the ability is aimed at: "Train Fighter" is just "Train".
function shortenLabel(label: string): string {
  return label.replace(/^Do | (Fighter|Manager)$/g, "");
}

function findBlock(
  gameView: PlayerGameView,
  abilityName: AbilityName,
  performerId?: string,
  targetId?: string,
): Block | null {
  return (
    // First, because a reason about this person is more useful than a general one.
    (targetId === undefined ? null : explainTargetBlock(gameView, abilityName, targetId)) ??
    (performerId === undefined
      ? null
      : explainPerformerBlock(gameView, abilityName, performerId)) ??
    explainAbilityBlock(gameView, abilityName)
  );
}

// What somebody of this profession can do, whether or not they work for you yet.
export function AbilityPreview({ names }: { names: AbilityName[] }) {
  return (
    <div className={styles.abilityPreview}>
      <h3>{names.length === 1 ? "Ability" : "Abilities"}</h3>
      <ul className={styles.previewList}>
        {names.map((abilityName) => (
          <li key={abilityName}>
            <GamePicture image={abilityPictures[abilityName]} className={styles.previewPicture} />
            <span>
              {abilityDefinitions[abilityName].label}
              <span className={styles.previewDuration}>{describeTimeAway(abilityName)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// How long each of these keeps somebody from doing anything else.
export function AbilityDurations({ names }: { names: AbilityName[] }) {
  return (
    <section className={styles.abilityDurations}>
      <h3>How long it takes</h3>
      <dl>
        {names.map((abilityName) => (
          <div key={abilityName}>
            <dt>{abilityDefinitions[abilityName].label}</dt>
            <dd>{describeTimeAway(abilityName)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function describeTimeAway(abilityName: AbilityName): string {
  return describeDuration(abilityName) ?? "1 week";
}

export function listAbilitiesForPerformer(isManager: boolean, profession?: string): AbilityName[] {
  return abilityNames.filter((name) => {
    const { canManagerPerform, professions } = abilityDefinitions[name];
    // Winning has its own page, and giving up is only offered to a manager without money.
    if (name.endsWith("-victory") || name === "give-up") return false;
    return isManager ? canManagerPerform : professions.some((other) => other === profession);
  });
}

export function listAbilitiesForFighter(isYours: boolean): AbilityName[] {
  return abilityNames.filter((name) => {
    const { targetKind } = abilityDefinitions[name];
    if (targetKind === null || targetKind === "rival") return false;
    return !targetKind.startsWith(isYours ? "other-fighter" : "own-fighter");
  });
}

export const abilitiesForRival: AbilityName[] = [
  "investigate-manager",
  "do-surveillance",
  "prosecute-manager",
];

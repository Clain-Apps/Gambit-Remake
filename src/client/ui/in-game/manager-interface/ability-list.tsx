import { abilityDefinitions, abilityNames } from "@/shared-game-rules/ability-definitions";
import {
  explainAbilityBlock,
  explainPerformerBlock,
  explainTargetBlock,
  type Block,
} from "@/shared-game-rules/explain-order-block";
import type { AbilityName } from "@/shared-types/game/order";
import type { PlayerGameView } from "@/shared-types/game/player-game-view";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { RemedyButton } from "./remedy-button";

// Everything that can be ordered from here. What cannot be done now says why instead of offering a
// button that does nothing.
export function AbilityList({
  names,
  performerId,
  targetId,
}: {
  names: AbilityName[];
  performerId?: string;
  targetId?: string;
}) {
  const { gameView, openPage } = useOffice();

  return (
    <ul className={styles.abilityList}>
      {names.map((abilityName) => {
        const { label, moneyCost } = abilityDefinitions[abilityName];
        const block = findBlock(gameView, abilityName, performerId, targetId);
        return (
          <li key={abilityName} data-blocked={block !== null || undefined}>
            {block === null ? (
              <button
                type="button"
                onClick={() => openPage({ name: "order", abilityName, performerId, targetId })}
              >
                {label} (${moneyCost})
              </button>
            ) : (
              <>
                <strong>{label}</strong>: not now. {block.reason} <RemedyButton block={block} />
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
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

export function listAbilitiesForPerformer(isManager: boolean, profession?: string): AbilityName[] {
  return abilityNames.filter((name) => {
    const { canManagerPerform, professions } = abilityDefinitions[name];
    // Winning and giving up have their own page.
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

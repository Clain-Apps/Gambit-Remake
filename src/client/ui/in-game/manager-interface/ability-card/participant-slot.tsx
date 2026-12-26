import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import type { PortraitName } from "@/shared-types/game/portrait";
import { FightsThisWeekMark } from "../fist-marks";
import styles from "./ability-card.module.scss";
import type { ParticipantRole, ResolvedParticipant } from "./resolve-participant";

const roleLabels: Record<ParticipantRole, string> = { source: "Source", target: "Target" };

// One side of the ability: a face, a way to choose one, or nobody. It is only a button when there is
// something to choose.
export function ParticipantSlot({
  role,
  participant: { optionIds },
  person,
  isDisabled,
  onChoose,
}: {
  role: ParticipantRole;
  participant: ResolvedParticipant;
  person: { id: string; name: string; portrait: PortraitName | null; details?: string } | undefined;
  isDisabled: boolean;
  onChoose(): void;
}) {
  const label = roleLabels[role];
  const canChoose = optionIds.length > 0;

  if (person === undefined) {
    return (
      <div className={styles.participant}>
        <h3>{label}</h3>
        {canChoose ? (
          <button
            type="button"
            className={styles.emptyFrame}
            data-role={role}
            disabled={isDisabled}
            onClick={onChoose}
          >
            <span className={styles.plus} aria-hidden="true">
              +
            </span>
            Select {role}
          </button>
        ) : (
          <span className={styles.emptyFrame} data-unavailable>
            Unavailable
          </span>
        )}
      </div>
    );
  }

  const face = <Portrait portrait={person.portrait} name={person.name} className={styles.face} />;
  return (
    <div className={styles.participant}>
      <h3>{label}</h3>
      {canChoose ? (
        <button
          type="button"
          className={styles.changeButton}
          data-role={role}
          disabled={isDisabled}
          aria-label={`Change ${role}, now ${person.name}`}
          onClick={onChoose}
        >
          {face}
          <span className={styles.changeHint}>Change</span>
        </button>
      ) : (
        face
      )}
      <FightsThisWeekMark fighterId={person.id} className={styles.participantMark} />
      <strong>{person.name}</strong>
      {person.details !== undefined && <span>{person.details}</span>}
    </div>
  );
}

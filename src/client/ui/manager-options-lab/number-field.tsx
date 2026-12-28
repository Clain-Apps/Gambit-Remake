import { labLimits } from "@/shared-types/manager-options-lab/lab-messages";
import styles from "./manager-options-lab.module.scss";

// A number that is sent when the typing is finished: on Enter, or on moving away.
export function NumberField({
  label,
  limit,
  value,
  onChange,
}: {
  label: string;
  limit: keyof typeof labLimits;
  value: number;
  onChange(value: number): void;
}) {
  const [least, most] = labLimits[limit];

  function send(input: HTMLInputElement): void {
    const typed = Math.round(Number(input.value));
    const allowed = Math.min(most, Math.max(least, Number.isFinite(typed) ? typed : value));
    input.value = String(allowed);
    if (allowed !== value) onChange(allowed);
  }

  return (
    <label className={styles.field}>
      {label}
      <input
        // Starts again when the game changes the number itself.
        key={value}
        type="number"
        min={least}
        max={most}
        defaultValue={value}
        onBlur={(event) => send(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === "Enter") send(event.currentTarget);
        }}
      />
    </label>
  );
}

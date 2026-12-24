import styles from "./back-button.module.scss";

export function BackButton({ disabled, onClick }: { disabled?: boolean; onClick(): void }) {
  return (
    <button type="button" className={styles.backButton} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 9 16" aria-hidden="true">
        <path
          d="M8 1 1 8l7 7"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Back
    </button>
  );
}

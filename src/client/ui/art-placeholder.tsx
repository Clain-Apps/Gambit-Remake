import styles from "./art-placeholder.module.scss";

// Holds the place of a picture or film that has not been made yet, and says which one.
export function ArtPlaceholder({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span
      className={`${styles.placeholder} ${className}`}
      role="img"
      aria-label={`${name} (to come)`}
    >
      <span aria-hidden="true">{name}</span>
    </span>
  );
}

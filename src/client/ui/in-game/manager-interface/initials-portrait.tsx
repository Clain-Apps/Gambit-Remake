import styles from "./manager-interface.module.scss";

// Nobody has a picture yet, so a record shows their initials where a portrait will go.
export function InitialsPortrait({ name, className = "" }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter((word) => word !== "")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <span className={`${styles.initialsPortrait} ${className}`} aria-hidden="true">
      {initials}
    </span>
  );
}

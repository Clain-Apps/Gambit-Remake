import styles from "./player-avatar.module.scss";

const neonColours = ["blue", "pink", "green", "violet"];

// The same name always gets the same colour, so a player can be followed from the list to the chat.
export function neonColourOf(playerName: string): string {
  const total = [...playerName].reduce(
    (sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 9973,
    7,
  );
  return neonColours[total % neonColours.length];
}

// A player's initial on a neon tile. Their name is always written beside it.
export function PlayerAvatar({ playerName }: { playerName: string }) {
  const [initial = "?"] = playerName.trim();
  return (
    <span className={styles.avatar} data-neon={neonColourOf(playerName)} aria-hidden="true">
      {initial}
    </span>
  );
}

import { ArtPlaceholder } from "@/client/ui/art-placeholder";
import styles from "./fist-marks.module.scss";
import { useOffice } from "./office-context";

// Shows at a glance that a fighter is in this week's fight. Draws nothing for anybody else.
export function FightsThisWeekMark({
  fighterId,
  className,
}: {
  fighterId: string;
  className?: string;
}) {
  const { weekFighters } = useOffice().gameView;
  if (!weekFighters.some(({ id }) => id === fighterId)) return null;
  return <FistMark meaning="fights this week" className={className} />;
}

// On your own injured fighters. The icon is still to come, so it is a marked empty slot.
export function InjuredMark({ fighterId, className }: { fighterId: string; className?: string }) {
  const { fighters } = useOffice().gameView.office;
  const fighter = fighters.find(({ id }) => id === fighterId);
  if (!fighter?.shape?.injuredUntilWeek) return null;
  return <ArtPlaceholder name="INJ" className={`${styles.injured} ${className ?? ""}`} />;
}

// For the monitor and the schedule, which already say who fights when: there it marks your own fighters.
export function YourFighterMark({ className }: { className?: string }) {
  return <FistMark meaning="your fighter" className={className} />;
}

// The fist from Gambit's logo as a small pink neon light. Whoever shows it decides how large it is.
function FistMark({ meaning, className = "" }: { meaning: string; className?: string }) {
  return (
    <span className={`${styles.mark} ${className}`}>
      <NeonFist />
      <span className="visually-hidden">, {meaning}</span>
    </span>
  );
}

function NeonFist() {
  return (
    <svg className={styles.fist} viewBox="108 78 296 356" fill="none" aria-hidden="true">
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M160 188C160 150 172 127 194 128 210 129 213 140 209 153L200 186" />
        <path d="M206 186 223 114C230 92 262 92 268 110 272 122 262 146 242 206" />
        <path d="M250 206 282 120C292 101 321 104 326 124 326 140 302 196 289 228 281 245 257 246 250 232" />
        <path d="M292 230 328 146C338 127 364 134 366 156 364 176 348 214 337 236 326 257 295 254 292 232" />
        <path d="M367 172C385 184 387 212 378 240 366 290 330 316 312 340L322 408Q322 416 313 416H193Q184 416 185 407L194 338C180 318 140 282 132 256 128 236 142 194 162 188H230C256 190 262 222 233 234L196 242C214 254 230 272 238 292" />
      </g>
    </svg>
  );
}

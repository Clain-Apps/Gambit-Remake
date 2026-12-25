import { GamePicture } from "@/client/ui/game-picture";
import { formatClock } from "@/client/ui/in-game/format-clock";
import { useOutOfTimeSound } from "@/client/ui/in-game/out-of-time-sound/use-out-of-time-sound";
import { Portrait } from "@/client/ui/in-game/portraits/portrait";
import { PublicityRating } from "@/client/ui/in-game/publicity-rating/publicity-rating";
import { calculateFightBonus } from "@/shared-game-rules/publicity-rules";
import { isBattleRoyale } from "@/shared-game-rules/fight-sizes";
import type {
  DisplayedManager,
  ManagerOptionsBoard as Board,
} from "@/shared-types/game/game-display-view";
import type { PortraitName } from "@/shared-types/game/portrait";
import { DisplayPanel, FittedList } from "./display-panel";
import { readyLampPictures } from "./display-pictures";
import styles from "./manager-options-board.module.scss";

const managersPerRow = 4;
const mostRowsOfManagers = 3;

// What the room sees while the managers are busy on their phones.
export function ManagerOptionsBoard({ board }: { board: Board }) {
  const { nextFight, jobSeekers, managers, secondsRemaining } = board;
  // For the whole room, so the phones leave it to this screen.
  useOutOfTimeSound(secondsRemaining, true);
  const fightBonus = calculateFightBonus(nextFight);
  const rowsOfManagers = Math.min(
    mostRowsOfManagers,
    Math.max(1, Math.ceil(managers.length / managersPerRow)),
  );

  return (
    <div className={styles.board}>
      <DisplayPanel
        title={`${isBattleRoyale(nextFight.length) ? "Battle royale" : "Next fight"}${
          fightBonus > 0 ? ` · pays +${fightBonus}%` : ""
        }`}
      >
        <FittedList numberOfItems={nextFight.length} columns={chooseColumns(nextFight.length)}>
          {nextFight.map(({ id, name, portrait, publicity }) => (
            <PersonRow key={id} portrait={portrait} words={name} publicity={publicity} />
          ))}
        </FittedList>
      </DisplayPanel>

      <DisplayPanel title="Job seekers">
        <FittedList numberOfItems={jobSeekers.length} columns={chooseColumns(jobSeekers.length)}>
          {jobSeekers.map(({ id, portrait, role }) => (
            <PersonRow key={id} portrait={portrait} words={role} />
          ))}
        </FittedList>
      </DisplayPanel>

      <footer className={styles.footer}>
        <DisplayPanel title="Managers">
          <FittedList
            numberOfItems={managers.length}
            columns={Math.max(1, Math.ceil(managers.length / rowsOfManagers))}
            className={styles.managers}
          >
            {managers.map((manager) => (
              <ManagerCell key={manager.id} manager={manager} />
            ))}
          </FittedList>
        </DisplayPanel>

        <DisplayPanel title="Time left">
          <time className={styles.timer}>{formatClock(secondsRemaining)}</time>
        </DisplayPanel>
      </footer>
    </div>
  );
}

// Never more than three, or the words would be too small to read from a sofa.
function chooseColumns(numberOfPeople: number): number {
  if (numberOfPeople <= 5) return 1;
  return numberOfPeople <= 12 ? 2 : 3;
}

function PersonRow({
  portrait,
  words,
  publicity,
}: {
  portrait: PortraitName | null;
  words: string;
  publicity?: number;
}) {
  return (
    <li className={styles.person}>
      <Portrait portrait={portrait} name={words} className={styles.face} />
      <span className={styles.words}>
        {words}
        {publicity !== undefined && publicity > 0 && (
          <PublicityRating publicity={publicity} className={styles.publicity} />
        )}
      </span>
    </li>
  );
}

function ManagerCell({ manager: { name, portrait, isReady } }: { manager: DisplayedManager }) {
  return (
    <li className={styles.manager}>
      <Portrait portrait={portrait} name={name} className={styles.face} />
      <span className={styles.words}>{name}</span>
      <GamePicture
        image={isReady ? readyLampPictures.on : readyLampPictures.off}
        alt={isReady ? "Ready" : "Waiting"}
        className={styles.lamp}
      />
    </li>
  );
}

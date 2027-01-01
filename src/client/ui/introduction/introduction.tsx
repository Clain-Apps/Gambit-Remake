import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { readServerTime } from "@/client/server-communications/server-clock";
import { GamePicture } from "@/client/ui/game-picture";
import { FightShow } from "@/client/ui/in-game/fight-arena/fight-show";
import { venuePictures } from "@/client/ui/in-game/fight-arena/venues/venue-pictures";
import { loadFighterModel } from "@/client/ui/in-game/fighter-generations/model-3d/load-fighter-model";
import { readModelName } from "@/client/ui/in-game/fighter-generations/model-3d/model-files";
import { NeonButton } from "@/client/ui/matchmaking-lobby/neon-button";
import {
  betSizeLabels,
  betSizes,
  calculateBetWinnings,
  calculateStake,
} from "@/shared-game-rules/betting-rules";
import type { BetSize } from "@/shared-types/game/manager-command";
import type { ManagerPortrait } from "@/shared-types/game/portrait";
import type { ReportedStep } from "@/shared-types/player-journey/journey-steps";
import { Portrait } from "../in-game/portraits/portrait";
import { FighterPair } from "./fighter-pair";
import {
  createFairFight,
  createOpeningFight,
  createOpeningPair,
  createPracticePair,
  createResearchPair,
  factNames,
  type FactName,
  type FightPair,
} from "./introduction-fights";
import styles from "./introduction.module.scss";
import { actionsPerWeek, learnFacts, type Curiosity } from "./research";

// What a manager starts a real game with.
const startingMoney = 750;
const countdownMilliseconds = 3000;
// Long enough to read who won.
const resultMilliseconds = 2500;

type Stage =
  | "who-you-are"
  | "blind-bet"
  | "blind-fight"
  | "blind-result"
  | "research"
  | "fight"
  | "result"
  | "knows-the-game";

type Bet = { fighterId: string; stake: number };
type KnownFacts = Record<string, FactName[]>;
type Playback = {
  recording: ReturnType<typeof createFairFight>;
  startedAtServerTime: number | null;
  millisecondsSinceStart: number;
  isPaused: boolean;
};

const curiosityLabels: Record<Curiosity, string> = {
  body: "How strong they are",
  mind: "How they think",
  record: "How often they win",
};

// The whole idea of the game in two bets: one blind, and one after research. Then as many more as
// somebody likes, which is also how to practise alone. It is played here, without the server.
export function Introduction({
  isPractice = false,
  manager,
  onChangeManager,
  seatNote,
  wayOnLabel,
  onStep,
  onFinish,
}: {
  // For somebody who knows the game: only the bets, one after another.
  isPractice?: boolean;
  // Missing until chance has dealt them one.
  manager: ManagerPortrait | undefined;
  onChangeManager(): void;
  // Who is waiting for them, when somebody is.
  seatNote?: ReactNode;
  // What the last button leads to.
  wayOnLabel: string;
  onStep(step: ReportedStep, detail?: string): void;
  onFinish(hasSkipped: boolean): void;
}) {
  const [stage, setStage] = useState<Stage>(isPractice ? "research" : "who-you-are");
  const [pair, setPair] = useState<FightPair>(isPractice ? createPracticePair : createOpeningPair);
  const [money, setMoney] = useState(startingMoney);
  const [bet, setBet] = useState<Bet | null>(null);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [knownFacts, setKnownFacts] = useState<KnownFacts>({});
  const [actionsLeft, setActionsLeft] = useState(actionsPerWeek);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [curiosity, setCuriosity] = useState<Curiosity | null>(null);
  const [fightNumber, setFightNumber] = useState(1);
  const headingReference = useRef<HTMLHeadingElement>(null);
  const isFightOn = playback !== null && (stage === "blind-fight" || stage === "fight");

  // Each screen starts being read from its heading.
  useEffect(() => headingReference.current?.focus(), [stage]);

  // The fighters are large files, so they are on their way while the player is still choosing.
  useEffect(() => {
    for (const { portrait } of pair) {
      const model = readModelName(portrait);
      // Without it the fight still plays, with simpler figures.
      if (model !== null) loadFighterModel(model).catch(() => undefined);
    }
  }, [pair]);

  const settleWhenOver = useEffectEvent(settle);
  useEffect(() => {
    if (playback === null || !isFightOn) return;
    const { durationMilliseconds } = playback.recording;
    const timer = setTimeout(
      () => settleWhenOver(),
      countdownMilliseconds + durationMilliseconds + resultMilliseconds,
    );
    return () => clearTimeout(timer);
  }, [playback, isFightOn]);

  function readOutcome(): { isWon: boolean; isDraw: boolean; change: number } {
    const winnerId = playback?.recording.winnerId ?? null;
    if (bet === null || winnerId === null) {
      return { isWon: false, isDraw: winnerId === null, change: 0 };
    }
    const isWon = winnerId === bet.fighterId;
    return {
      isWon,
      isDraw: false,
      change: isWon ? readWinnings(bet.stake) : -bet.stake,
    };
  }

  function startFight(recording: Playback["recording"], nextStage: Stage): void {
    const serverTime = readServerTime();
    setPlayback({
      recording,
      startedAtServerTime: serverTime === null ? null : serverTime + countdownMilliseconds,
      millisecondsSinceStart: -countdownMilliseconds,
      isPaused: false,
    });
    setStage(nextStage);
  }

  function betBlind(fighterId: string): void {
    const { pair: settledPair, recording } = createOpeningFight(pair, fighterId);
    setPair(settledPair);
    setBet({ fighterId, stake: calculateStake(money, "medium") });
    onStep("first-bet");
    startFight(recording, "blind-fight");
  }

  // The fight is over, or has been skipped.
  function settle(): void {
    const { change, isWon } = readOutcome();
    setMoney(money + change);
    if (stage === "blind-fight") {
      onStep("first-fight-watched");
      setStage("blind-result");
      return;
    }
    if (!isPractice && fightNumber === 2) {
      onStep("second-fight-watched", bet === null ? "sat out" : isWon ? "won" : "lost");
    }
    setStage("result");
  }

  function prepareNextFight(nextPair: FightPair): void {
    setPair(nextPair);
    setBet(null);
    setPickedId(null);
    setKnownFacts({});
    setActionsLeft(actionsPerWeek);
    setFightNumber(fightNumber + 1);
    setStage("research");
  }

  function answerLesson(answer: Curiosity): void {
    setCuriosity(answer);
    onStep("lesson-answered", answer);
    prepareNextFight(createResearchPair());
  }

  function research(fighterId: string): void {
    setKnownFacts({
      ...knownFacts,
      [fighterId]: learnFacts(knownFacts[fighterId] ?? [], curiosity),
    });
    setActionsLeft(actionsLeft - 1);
    onStep("researched");
  }

  function placeBet(size: BetSize | null): void {
    const isBetting = size !== null && pickedId !== null;
    setBet(isBetting ? { fighterId: pickedId, stake: calculateStake(money, size) } : null);
    const detail = isBetting ? `${size}, ${actionsPerWeek - actionsLeft} researched` : "sat out";
    onStep(!isPractice && fightNumber === 2 ? "second-bet" : "practice-bet", detail);
    startFight(createFairFight(pair), "fight");
  }

  if (isFightOn) {
    const backed = pair.find(({ id }) => id === bet?.fighterId);
    return (
      <div className={styles.introduction} data-landscape-fight="">
        <FightShow
          label="The fight"
          fight={playback}
          weekNumber={fightNumber}
          identities={pair}
          managers={manager === undefined ? [] : [{ id: "you", name: "You", portrait: manager }]}
          soundChoice={undefined}
        />
        <p className={styles.fightNote}>
          {backed === undefined
            ? "You sat this one out."
            : `${formatMoney(bet!.stake)} on ${backed.name}`}
        </p>
        <button type="button" className={styles.skipFight} onClick={settle}>
          Skip to the result
        </button>
      </div>
    );
  }

  const { isWon, isDraw, change } = readOutcome();
  const backed = pair.find(({ id }) => id === bet?.fighterId);
  const picked = pair.find(({ id }) => id === pickedId);
  const hasResearched = Object.keys(knownFacts).length > 0;

  return (
    <div className={styles.introduction}>
      <GamePicture image={venuePictures["under-the-alley"].room} className={styles.backdrop} />
      <header className={styles.topBar}>
        <p className={styles.money}>
          <span className="visually-hidden">Your money: </span>
          {formatMoney(money)}
        </p>
        {seatNote && (
          <p role="status" className={styles.seatNote}>
            {seatNote}
          </p>
        )}
        <button type="button" className={styles.skip} onClick={() => onFinish(!isPractice)}>
          {isPractice ? "Back" : "Skip"}
        </button>
      </header>

      <div className={styles.stage} key={`${stage}-${fightNumber}`}>
        {stage === "who-you-are" && (
          <>
            <h1 ref={headingReference} tabIndex={-1}>
              This is you
            </h1>
            <Portrait portrait={manager ?? null} name="You" className={styles.managerFace} />
            <p>
              You bet on fights nobody is supposed to know about. You have{" "}
              <strong>{formatMoney(startingMoney)}</strong>.
            </p>
            <div className={styles.choices}>
              <NeonButton colour="pink" onClick={() => setStage("blind-bet")}>
                See tonight’s fight
              </NeonButton>
              <button type="button" className={styles.quietButton} onClick={onChangeManager}>
                Be somebody else
              </button>
            </div>
          </>
        )}

        {stage === "blind-bet" && (
          <>
            <h1 ref={headingReference} tabIndex={-1}>
              Who wins?
            </h1>
            <p>
              You know nothing about either of them. Put{" "}
              <strong>{formatMoney(calculateStake(money, "medium"))}</strong> on one.
            </p>
            <FighterPair
              pair={pair}
              knownFacts={{}}
              renderAction={({ id, name }) => (
                <NeonButton colour="pink" onClick={() => betBlind(id)}>
                  Bet on {name}
                </NeonButton>
              )}
            />
          </>
        )}

        {stage === "blind-result" && backed !== undefined && (
          <>
            <h1 ref={headingReference} tabIndex={-1}>
              {backed.name} lost. So did your {formatMoney(-change)}.
            </h1>
            <p>Same build, but look what you could have found out. That was a guess, not a bet.</p>
            <FighterPair pair={pair} knownFacts={knowEverything(pair)} backedId={backed.id} />
            <h2>What would you want to know next time?</h2>
            <div className={styles.choices}>
              {(Object.keys(curiosityLabels) as Curiosity[]).map((answer) => (
                <NeonButton key={answer} colour="blue" onClick={() => answerLesson(answer)}>
                  {curiosityLabels[answer]}
                </NeonButton>
              ))}
            </div>
          </>
        )}

        {stage === "research" && (
          <>
            <h1 ref={headingReference} tabIndex={-1}>
              {picked === undefined
                ? hasResearched
                  ? "Who is the better bet?"
                  : "This time, look first"
                : `How sure are you about ${picked.name}?`}
            </h1>
            <p role="status">
              {actionsLeft > 0 ? (
                <>
                  <strong>{actionsLeft}</strong> {actionsLeft === 1 ? "action" : "actions"} left
                  before the fight. It is never enough to learn everything.
                </>
              ) : (
                "Out of actions. What you don’t know is the risk."
              )}
            </p>
            <FighterPair
              pair={pair}
              knownFacts={knownFacts}
              backedId={pickedId ?? undefined}
              renderAction={({ id, name }) => (
                <>
                  <button
                    type="button"
                    className={styles.quietButton}
                    disabled={actionsLeft === 0 || knownFacts[id]?.length === factNames.length}
                    aria-label={`Research ${name}`}
                    onClick={() => research(id)}
                  >
                    Research
                  </button>
                  <NeonButton
                    colour="pink"
                    aria-pressed={id === pickedId}
                    onClick={() => setPickedId(id)}
                  >
                    Back {name}
                  </NeonButton>
                </>
              )}
            />
            <div className={styles.stakes} role="group" aria-label="Your bet">
              {picked !== undefined &&
                betSizes.map((size) => {
                  const stake = calculateStake(money, size);
                  return (
                    <button
                      key={size}
                      type="button"
                      className={styles.stake}
                      onClick={() => placeBet(size)}
                    >
                      {betSizeLabels[size]}
                      <strong>{formatMoney(stake)}</strong>
                      <span>wins {formatMoney(readWinnings(stake))}</span>
                    </button>
                  );
                })}
              <button type="button" className={styles.stake} onClick={() => placeBet(null)}>
                No bet
                <strong>$0</strong>
                <span>just watch</span>
              </button>
            </div>
          </>
        )}

        {stage === "result" && (
          <>
            <h1 ref={headingReference} tabIndex={-1}>
              {describeResult()}
            </h1>
            <p>{describeLesson()}</p>
            <FighterPair pair={pair} knownFacts={knowEverything(pair)} backedId={bet?.fighterId} />
            <div className={styles.choices}>
              {!isPractice && fightNumber === 2 ? (
                <NeonButton colour="pink" onClick={() => setStage("knows-the-game")}>
                  Go on
                </NeonButton>
              ) : (
                <NeonButton colour="pink" onClick={() => prepareNextFight(createPracticePair())}>
                  Next fight
                </NeonButton>
              )}
              {(isPractice || fightNumber > 2) && (
                <button
                  type="button"
                  className={styles.quietButton}
                  onClick={() => onFinish(false)}
                >
                  {wayOnLabel}
                </button>
              )}
            </div>
          </>
        )}

        {stage === "knows-the-game" && (
          <>
            <h1 ref={headingReference} tabIndex={-1}>
              Now you know the game
            </h1>
            <ol className={styles.summary}>
              <li>
                <strong>Research</strong> turns a guess into a judgement.
              </li>
              <li>
                <strong>Bet</strong> as much as you are sure.
              </li>
              <li>
                <strong>Next, tilt the odds.</strong> Sign your own fighters and train them. Your
                rivals are doing the same.
              </li>
            </ol>
            <p>One way to win: manage the champion of the final tournament.</p>
            <div className={styles.choices}>
              <NeonButton colour="pink" onClick={() => onFinish(false)}>
                {wayOnLabel}
              </NeonButton>
              <button
                type="button"
                className={styles.quietButton}
                onClick={() => prepareNextFight(createPracticePair())}
              >
                Bet on another fight
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );

  function describeResult(): string {
    if (isDraw) return "A draw. Nobody is paid.";
    if (backed === undefined) return "You kept your money";
    return isWon ? `You won ${formatMoney(change)}` : `You lost ${formatMoney(-change)}`;
  }

  // Says what the result was worth, rather than only how it went.
  function describeLesson(): string {
    if (isDraw) return "Time ran out. It happens when neither can finish it.";
    if (backed === undefined) return "Not betting is a choice too, when you aren’t sure.";
    if (!hasResearched) {
      return isWon
        ? "You bet blind again, and got away with it. That is luck."
        : "You bet blind again. There was something to find out.";
    }
    const [first, second] = pair;
    const other = backed.id === first.id ? second : first;
    const isBetterOne = rate(backed) >= rate(other);
    if (isWon) {
      return isBetterOne
        ? "You looked, you judged, and you were right."
        : "The weaker one pulled it off. Don’t count on that.";
    }
    return isBetterOne
      ? "Good judgement, bad night. The better fighter usually wins, not always."
      : "The signs pointed the other way. What did you not look up?";
  }

  function rate({ facts }: FightPair[number]): number {
    return facts.strength + facts.fitness + facts.aggression / 2 + facts.intelligence;
  }
}

function knowEverything(pair: FightPair): KnownFacts {
  return Object.fromEntries(pair.map(({ id }) => [id, factNames]));
}

// What a real game pays for the same bet.
function readWinnings(stake: number): number {
  return calculateBetWinnings({
    stake,
    numberOfFighters: 2,
    fightBonus: 0,
    isOwnFighter: false,
  });
}

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-AU")}`;
}

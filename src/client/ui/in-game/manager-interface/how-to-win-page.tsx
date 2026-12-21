import { GamePicture } from "@/client/ui/game-picture";
import {
  abilityDefinitions,
  tournamentFighterCount,
  victoryAbilityNames,
} from "@/shared-game-rules/ability-definitions";
import { explainAbilityBlock } from "@/shared-game-rules/explain-order-block";
import type { Profession } from "@/shared-types/game/employee";
import type { ManagerOffice } from "@/shared-types/game/manager-office";
import styles from "./manager-interface.module.scss";
import { useOffice } from "./office-context";
import { PageTitle } from "./page-title";
import { abilityPictures } from "./pictures/ability-pictures";
import { RemedyButton } from "./remedy-button";

type VictoryAbilityName = (typeof victoryAbilityNames)[number];

export function HowToWinPage() {
  const { gameView } = useOffice();
  const { weekNumber, maximumWeekNumber } = gameView;

  return (
    <>
      <PageTitle>How to Win</PageTitle>
      <p>
        There are three separate ways to win. Pick any one: none of them leads to another. You also
        win if every other manager gives up.
      </p>
      <p>
        It is week {weekNumber}, and this match ends after week {maximumWeekNumber}. If nobody has
        won by then, it ends without a winner.
      </p>
      {victoryAbilityNames.map((abilityName) => (
        <VictoryRoute key={abilityName} abilityName={abilityName} />
      ))}
      <GiveUpSection />
    </>
  );
}

function VictoryRoute({ abilityName }: { abilityName: VictoryAbilityName }) {
  const { gameView, openPage } = useOffice();
  const { office, weekNumber } = gameView;
  const { label, effect, risk, moneyCost, availableFromWeek, requiredProfession } =
    abilityDefinitions[abilityName];
  const block = explainAbilityBlock(gameView, abilityName);
  const isAttempting = office.orders.some((order) => order.abilityName === abilityName);

  return (
    <section>
      <h3 className={styles.emblemHeading}>
        <GamePicture image={abilityPictures[abilityName]} className={styles.emblem} />
        {label}
      </h3>
      <p>{effect}</p>
      <p>{risk}</p>
      <ul>
        <li>
          From week {availableFromWeek}:{" "}
          {weekNumber >= (availableFromWeek ?? 0) ? "met" : "not yet"}
        </li>
        <li>
          Costs ${moneyCost} and 1 of your own time: you have ${office.money} and{" "}
          {office.personalTime.remaining} free
        </li>
        {requiredProfession !== undefined && (
          <li>
            At least one {requiredProfession} on your staff:{" "}
            {sumSkill(office, requiredProfession) > 0 ? "met" : "not yet"}
          </li>
        )}
        <li>{describeProgress(abilityName, office)}</li>
        <li>Decided when the manager options stage ends. You may attempt it once a week.</li>
      </ul>
      {isAttempting ? (
        <p>
          <strong>You are attempting this now.</strong>
        </p>
      ) : block === null ? (
        <button type="button" onClick={() => openPage({ name: "order", abilityName })}>
          Attempt a {label}
        </button>
      ) : (
        <p>
          <strong>Not available.</strong> {block.reason} <RemedyButton block={block} />
        </p>
      )}
    </section>
  );
}

// Only your own side. What rivals have is for you to find out.
function describeProgress(abilityName: VictoryAbilityName, office: ManagerOffice): string {
  switch (abilityName) {
    case "wealth-victory":
      return `Your total lawyer skill: ${sumSkill(office, "Lawyer")}`;
    case "sinister-victory":
      return `Your strength: ${sumSkill(office, "Thug") + 2 * sumSkill(office, "Hitman")}`;
    case "domination-victory":
      return `At least ${tournamentFighterCount} fighters under contract across all managers: ${office.hasEnoughFightersForTournament ? "met" : "not yet"}. You have ${office.fighters.filter(({ isYours }) => isYours).length}`;
  }
}

function sumSkill({ employees }: ManagerOffice, wantedProfession: Profession): number {
  return employees
    .filter(({ profession }) => profession === wantedProfession)
    .reduce((total, { skill }) => total + skill, 0);
}

function GiveUpSection() {
  const { gameView, openPage } = useOffice();
  const { effect, risk } = abilityDefinitions["give-up"];
  const block = explainAbilityBlock(gameView, "give-up");

  return (
    <section>
      <h3 className={styles.emblemHeading}>
        <GamePicture image={abilityPictures["give-up"]} className={styles.emblem} />
        Give Up
      </h3>
      <p>
        {effect} {risk}
      </p>
      {block === null ? (
        <button type="button" onClick={() => openPage({ name: "order", abilityName: "give-up" })}>
          Give up…
        </button>
      ) : (
        <p>
          <strong>Not available.</strong> {block.reason}
        </p>
      )}
    </section>
  );
}

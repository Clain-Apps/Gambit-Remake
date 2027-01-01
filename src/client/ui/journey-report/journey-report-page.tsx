import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import type {
  GroupProgress,
  JourneyReport,
  Tally,
} from "@/shared-types/player-journey/journey-report";
import styles from "./journey-report-page.module.scss";

// Fewer than this in each group, and a difference is more likely chance than anything else.
const enoughToCompare = 400;

// What works on new players, in counts and averages.
export function JourneyReportPage({ report }: { report: JourneyReport | null }) {
  return (
    <div className={styles.report}>
      <DevPageHeader title="Player journey" backTo="/dashboard" />
      {report === null ? (
        <p>There is no database here, so nothing is recorded.</p>
      ) : (
        <>
          <p>
            The last {report.days} days: {report.everybody.visits} visits by new players. Nobody is
            named here.
          </p>
          <h2>How far new players get</h2>
          <ProgressTable groups={[report.everybody]} />
          <h2>Which opening line works</h2>
          <p>
            Each newcomer sees one of these. About {enoughToCompare} visits for each are needed
            before a difference of a tenth means anything.
          </p>
          <ProgressTable groups={report.byHook} />
          <h2>Invited, or by themselves</h2>
          <ProgressTable groups={report.byArrival} />
          <h2>Phone or computer</h2>
          <ProgressTable groups={report.byScreen} />
          <div className={styles.tallies}>
            <TallyList title="Kinds of players" tally={report.kindsOfPlayers} />
            <TallyList title="What newcomers want to know" tally={report.lessonAnswers} />
            <TallyList title="Bets in real games" tally={report.betSizes} />
            <TallyList title="Orders in real games" tally={report.orders} />
          </div>
          {report.medianSecondsAway !== null && (
            <p>Somebody who looks away is usually back after {report.medianSecondsAway} seconds.</p>
          )}
        </>
      )}
    </div>
  );
}

// One row for each step, and one column for each group.
function ProgressTable({ groups }: { groups: GroupProgress[] }) {
  return (
    <div className={styles.tableFrame}>
      <table>
        <thead>
          <tr>
            <th scope="col">Step</th>
            {groups.map(({ label, visits }) => (
              <th key={label} scope="col">
                {label} <small>{visits} visits</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups[0].steps.map(({ step, label }, index) => (
            <tr key={step}>
              <th scope="row">{label}</th>
              {groups.map((group) => {
                const { visits, medianSeconds } = group.steps[index];
                const share = group.visits === 0 ? 0 : Math.round((visits / group.visits) * 100);
                return (
                  <td key={group.label}>
                    <span
                      className={styles.bar}
                      aria-hidden="true"
                      style={{ inlineSize: `${share}%` }}
                    />
                    <strong>{share}%</strong> {visits}
                    {medianSeconds !== null && medianSeconds > 0 && (
                      <small>after {medianSeconds} s</small>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TallyList({ title, tally }: { title: string; tally: Tally }) {
  return (
    <section>
      <h2>{title}</h2>
      {tally.length === 0 && <p>Nothing yet.</p>}
      <dl>
        {tally.map(({ label, count }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

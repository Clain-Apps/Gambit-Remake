import type { Block, Remedy } from "@/shared-game-rules/explain-order-block";
import { useOffice } from "./office-context";

const remedyLabels: Record<Remedy, string> = {
  "job-seekers": "See job seekers",
  "loan-shark": "See the loan shark",
  "my-team": "See your team",
};

// Opens somewhere that may help with what is blocked.
export function RemedyButton({ block }: { block: Block }) {
  const { openPage } = useOffice();
  const { remedy } = block;
  if (remedy === undefined) return null;
  return (
    <button type="button" data-emphasis="quiet" onClick={() => openPage({ name: remedy })}>
      {remedyLabels[remedy]}
    </button>
  );
}

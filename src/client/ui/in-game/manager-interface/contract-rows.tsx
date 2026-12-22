import type { Contract, RequestedContract } from "@/shared-types/game/contract";
import { describeOffer, describeTerms, describeTimeLeft } from "./contract-text";
import { useOffice } from "./office-context";
import styles from "./person-card.module.scss";

// What somebody earns with you, what they ask for, and what you have already offered them. Shows
// nothing for somebody whose contract is not yours to know.
export function ContractRows({
  personId,
  contract = null,
  requestedContract = null,
}: {
  personId: string;
  contract?: Contract | null;
  requestedContract?: RequestedContract | null;
}) {
  const { orders } = useOffice().gameView.office;
  const offer = describeOffer(orders, personId);

  return (
    <>
      {contract !== null && (
        <p className={styles.contractRow}>
          <strong>Active contract</strong>
          <span>
            ${contract.weeklyPay}/wk · {describeTimeLeft(contract)}
          </span>
        </p>
      )}
      {requestedContract !== null && (
        <p className={styles.contractRow}>
          <strong>Contract goal</strong>
          <span>{describeTerms(requestedContract)}</span>
        </p>
      )}
      {offer !== undefined && (
        <p className={styles.contractRow}>
          <strong>Offer pending</strong>
          <span>{offer} · awaiting answer</span>
        </p>
      )}
    </>
  );
}

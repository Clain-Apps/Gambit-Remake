import { useEffect, useRef, useState } from "react";
import type { InviteOutcome } from "@/shared-types/matchmaking-lobby/lobby-messages";
import type { PlayerProfile } from "@/shared-types/player-accounts/account-messages";

export type Invitation = { code: string; inviter: PlayerProfile };

// Follows the link somebody opened, as soon as the server knows who they are. Answers what came of it.
export function useInvitation(
  invitation: Invitation | undefined,
  isNamed: boolean,
  acceptInvite: (inviteCode: string) => Promise<InviteOutcome>,
): InviteOutcome | null {
  const [outcome, setOutcome] = useState<InviteOutcome | null>(null);
  const hasFollowed = useRef(false);

  useEffect(() => {
    if (invitation === undefined || !isNamed || hasFollowed.current) return;
    hasFollowed.current = true;
    void acceptInvite(invitation.code).then((answer) => {
      setOutcome(answer);
      // A refresh should not take them out of wherever they have gone since.
      window.history.replaceState(null, "", "/");
    });
  }, [invitation, isNamed, acceptInvite]);

  return outcome;
}

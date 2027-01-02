import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { LabDoor } from "@/client/ui/dev-dashboard/lab-door";
import { areLabsOpenToAll, isLabPassValid } from "@/server/developer-labs/lab-passes";
import { labPassCookie } from "@/shared-types/developer-labs/lab-door";

// Around what a lab page shows, in the page itself: a layout is not asked again on every visit. Nothing
// inside is sent to a browser without a pass.
export async function BehindLabDoor({ children }: { children: ReactNode }) {
  const pass = (await cookies()).get(labPassCookie)?.value;
  return areLabsOpenToAll() || isLabPassValid(pass) ? children : <LabDoor />;
}

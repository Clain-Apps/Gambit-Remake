import type { Metadata } from "next";
import { headers } from "next/headers";
import { cache } from "react";
import { Gambit } from "@/client/ui/gambit";
import { createDatabasePlayerRecords } from "@/server/player-accounts/database-player-records";
import { chooseHook, hooks } from "@/shared-types/player-journey/hooks";

type JoinPageProps = { params: Promise<{ inviteCode: string }> };

// Asked for by the preview and the page, and looked up once.
const findInviter = cache(async (inviteCode: string) => {
  try {
    return await createDatabasePlayerRecords()?.findInviter(inviteCode);
  } catch (error: unknown) {
    // The game can still be played without knowing who sent them.
    console.error("Could not look up an invite.", error);
    return undefined;
  }
});

// What a chat shows before anybody has opened the link: the first screen of the game.
export async function generateMetadata({ params }: JoinPageProps): Promise<Metadata> {
  const { inviteCode } = await params;
  const inviter = await findInviter(inviteCode);
  const hook = chooseHook(inviteCode);
  const title =
    inviter === undefined ? "There’s a seat for you" : `${inviter.name} saved you a seat`;
  const description = hooks[hook].headline;
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const image = { url: `/invite/${hook}.jpg`, width: 1200, height: 630, alt: description };

  return {
    metadataBase: new URL(`${protocol}://${host}`),
    title,
    description,
    openGraph: { type: "website", siteName: "Gambit", title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: { index: false },
  };
}

export default async function JoinPage({ params }: JoinPageProps) {
  const { inviteCode } = await params;
  const inviter = await findInviter(inviteCode);

  return (
    <main id="main">
      <Gambit
        invitation={
          inviter && {
            code: inviteCode,
            inviter: { name: inviter.name, manager: inviter.manager },
          }
        }
      />
    </main>
  );
}

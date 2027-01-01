import type { ClientSocket, ClientSockets } from "@/server/client-communications/client-socket";
import {
  checkNewPasskey,
  checkPasskeySignIn,
  createPasskeySetupOptions,
  createPasskeySignInOptions,
  readSite,
} from "./passkeys";
import type { PlayerRecords } from "./player-records";

// Lets one client save their profile with a passkey, or get it back with one.
export function handleAccountMessages(
  socket: ClientSocket,
  clientSockets: ClientSockets,
  playerId: string,
  keyFingerprint: string,
  playerRecords: PlayerRecords,
): void {
  const site = readSite(socket.handshake.headers);
  // What the passkey has to sign. Each is good for one answer.
  let setupChallenge: string | undefined;
  let signInChallenge: string | undefined;

  socket.on("startPasskeySetup", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      const profile = await playerRecords.findProfile(playerId);
      if (site === undefined || profile === undefined) return null;
      const options = await createPasskeySetupOptions(site, playerId, profile.name);
      setupChallenge = options.challenge;
      return options;
    });
  });

  socket.on("finishPasskeySetup", (response, onAnswer) => {
    const challenge = setupChallenge;
    setupChallenge = undefined;
    void answer(onAnswer, false, async () => {
      if (site === undefined || challenge === undefined) return false;
      const passkey = await checkNewPasskey(site, challenge, playerId, response);
      if (passkey === undefined) return false;
      await playerRecords.addPasskey(passkey);
      clientSockets.to(playerId).emit("profileStatusUpdated", "saved");
      return true;
    });
  });

  socket.on("startPasskeySignIn", (onAnswer) => {
    void answer(onAnswer, null, async () => {
      if (site === undefined) return null;
      const options = await createPasskeySignInOptions(site);
      signInChallenge = options.challenge;
      return options;
    });
  });

  socket.on("finishPasskeySignIn", (response, onAnswer) => {
    const challenge = signInChallenge;
    signInChallenge = undefined;
    void answer(onAnswer, null, async () => {
      if (site === undefined || challenge === undefined) return null;
      const passkey = await playerRecords.findPasskey(String(response?.id));
      if (passkey === undefined) return null;
      const counter = await checkPasskeySignIn(site, challenge, passkey, response);
      if (counter === undefined) return null;
      const profile = await playerRecords.findProfile(passkey.playerId);
      if (profile === undefined) return null;
      await playerRecords.updatePasskeyCounter(passkey.credentialId, counter);
      await playerRecords.linkBrowserKey(keyFingerprint, passkey.playerId);
      return profile;
    });
  });
}

// A client can send anything, so whatever goes wrong is answered as a failure.
async function answer<Answer>(
  onAnswer: unknown,
  failure: Answer,
  work: () => Promise<Answer>,
): Promise<void> {
  if (typeof onAnswer !== "function") return;
  try {
    onAnswer(await work());
  } catch (error: unknown) {
    console.error("A passkey request failed.", error);
    onAnswer(failure);
  }
}

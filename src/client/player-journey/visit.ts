import { createRandomId } from "@/client/server-communications/create-random-id";
import { chooseHook } from "@/shared-types/player-journey/hooks";
import type { VisitDescription } from "@/shared-types/player-journey/journey-steps";

const visitIdStorageKey = "gambit-visit";
const inviteCodeStorageKey = "gambit-invite";
const recordingStorageKey = "gambit-do-not-record";
const invitePath = /^\/join\/([a-z0-9]{1,16})$/;

// This sitting: the same until the tab is closed, however often the page is refreshed.
export function readVisit(): VisitDescription {
  const inviteCode = readInviteCode();
  const id = sessionStorage.getItem(visitIdStorageKey) ?? createRandomId();
  sessionStorage.setItem(visitIdStorageKey, id);
  return {
    id,
    screen: window.matchMedia("(pointer: coarse)").matches ? "phone" : "computer",
    arrival: inviteCode === null ? "by-themselves" : "invited",
    // An invite's own, so that the page carries on from the preview in the chat.
    hook: chooseHook(inviteCode ?? id),
    isInstalledApp: window.matchMedia("(display-mode: standalone)").matches,
  };
}

// Remembered, because the address changes once the invite has been followed.
function readInviteCode(): string | null {
  const inviteCode = invitePath.exec(window.location.pathname)?.[1];
  if (inviteCode !== undefined) sessionStorage.setItem(inviteCodeStorageKey, inviteCode);
  return inviteCode ?? sessionStorage.getItem(inviteCodeStorageKey);
}

// Recorded unless they have said no, which holds for everybody on this device.
export function readAllowsRecording(): boolean {
  return localStorage.getItem(recordingStorageKey) === null;
}

export function setAllowsRecording(allowsRecording: boolean): void {
  if (allowsRecording) localStorage.removeItem(recordingStorageKey);
  else localStorage.setItem(recordingStorageKey, "yes");
}

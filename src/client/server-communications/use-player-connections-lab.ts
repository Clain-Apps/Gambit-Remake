import { startAuthentication } from "@simplewebauthn/browser";
import type { PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/browser";
import { useEffect, useRef, useState } from "react";
import type {
  ConnectionsAnswer,
  LabSignInOutcome,
} from "@/shared-types/player-connections-lab/lab-messages";
import { connectToServer, type ServerSocket } from "./connect-to-server";
import { readBrowserKey } from "./remembered-client";

const refreshMilliseconds = 3000;

// A connection of its own, which is nobody's until an admin signs in on it. Asks afresh every few
// seconds.
export function usePlayerConnectionsLab(): {
  isConnected: boolean;
  // Undefined until the server has answered.
  answer: (ConnectionsAnswer & { readAt: number }) | undefined;
  // Null until signing in can be offered.
  signInOptions: PublicKeyCredentialRequestOptionsJSON | null;
  outcome: LabSignInOutcome | undefined;
  signIn(): Promise<void>;
} {
  const socketReference = useRef<ServerSocket>(null);
  const hasPrompted = useRef(false);
  const [isConnected, setIsConnected] = useState(false);
  const [answer, setAnswer] = useState<ConnectionsAnswer & { readAt: number }>();
  const [signInOptions, setSignInOptions] = useState<PublicKeyCredentialRequestOptionsJSON | null>(
    null,
  );
  const [outcome, setOutcome] = useState<LabSignInOutcome>();

  useEffect(() => {
    const socket = connectToServer(
      () => ({ isPlayerConnectionsLab: true, secretKey: readBrowserKey() }),
      setIsConnected,
    );
    socketReference.current = socket;
    return () => {
      socket.disconnect();
      socketReference.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isConnected) return;
    let isCurrent = true;
    function ask(): void {
      socketReference.current?.emit("readPlayerConnections", (latest) => {
        if (isCurrent) setAnswer({ ...latest, readAt: Date.now() });
      });
    }
    ask();
    const timer = window.setInterval(ask, refreshMilliseconds);
    return () => {
      isCurrent = false;
      window.clearInterval(timer);
    };
  }, [isConnected]);

  const isLocked = isConnected && answer?.status === "locked";

  useEffect(() => {
    if (!isLocked) return;
    // Asked for ahead of the press, so that the press itself can go straight to the device's prompt.
    socketReference.current?.emit("startLabSignIn", (options) => {
      setSignInOptions(options);
      // Prompts as the page opens. A browser that wants a press first refuses, and the button is there.
      if (options === null || hasPrompted.current) return;
      hasPrompted.current = true;
      void signInWith(options);
    });
  }, [isLocked]);

  async function signInWith(optionsJSON: PublicKeyCredentialRequestOptionsJSON): Promise<void> {
    setOutcome(undefined);
    try {
      const response = await startAuthentication({ optionsJSON });
      socketReference.current?.emit("finishLabSignIn", response, setOutcome);
    } catch {
      // They closed the prompt.
    }
    // The server takes one answer to each challenge.
    socketReference.current?.emit("startLabSignIn", setSignInOptions);
  }

  return {
    isConnected,
    answer,
    signInOptions,
    outcome,
    signIn: async () => {
      if (signInOptions !== null) await signInWith(signInOptions);
    },
  };
}

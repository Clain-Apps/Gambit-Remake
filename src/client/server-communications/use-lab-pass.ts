import { useEffect, useState } from "react";
import { labPassCookie } from "@/shared-types/developer-labs/lab-door";
import { connectToServer } from "./connect-to-server";
import { readBrowserKey } from "./remembered-client";

// Asks the server to let this browser into the labs, and keeps the pass it is given.
export function useLabPass(onLetIn: () => void): "asking" | "refused" {
  const [progress, setProgress] = useState<"asking" | "refused">("asking");

  useEffect(() => {
    const socket = connectToServer(
      () => ({ isLabDoor: true, secretKey: readBrowserKey() }),
      () => {},
    );
    socket.emit("askForLabPass", (pass) => {
      socket.disconnect();
      if (pass === null) return setProgress("refused");
      document.cookie = `${labPassCookie}=${pass}; path=/; max-age=3600; SameSite=Strict; Secure`;
      onLetIn();
    });
    return () => {
      socket.disconnect();
    };
  }, [onLetIn]);

  return progress;
}

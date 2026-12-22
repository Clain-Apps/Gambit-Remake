"use client";

import { useEffect } from "react";

// Needed for some phones to offer the app, and for it to open without a connection.
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Playing in the browser works without it, so a failure is not the player's problem.
    navigator.serviceWorker.register("/service-worker.js").catch(() => undefined);
  }, []);

  return null;
}

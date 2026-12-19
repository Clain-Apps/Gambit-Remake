export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { handleRealtimeConnections } = await import("@app-framework/realtime/server");
    const { createLobbyHost } = await import("@/server/client-communications/lobby-host");
    const { createLobbyConnectionHandler } =
      await import("@/server/client-communications/handle-lobby-connection");
    handleRealtimeConnections(createLobbyConnectionHandler(createLobbyHost()));
  }
}

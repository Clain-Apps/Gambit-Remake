export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { handleRealtimeConnections } = await import("@app-framework/realtime/server");
    const { createLobbyHost } = await import("@/server/client-communications/lobby/lobby-host");
    const { createActiveGames } =
      await import("@/server/client-communications/active-games/active-games");
    const { createPlayerConnectionHandler } =
      await import("@/server/client-communications/handle-player-connection");
    handleRealtimeConnections(
      createPlayerConnectionHandler(createLobbyHost(), createActiveGames()),
    );
  }
}

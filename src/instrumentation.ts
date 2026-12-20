// Next.js runs this once when the server process starts.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startServer } = await import("@/server/server");
    startServer();
  }
}

// Answers whether the server has restarted since this page first connected to it.
export function createServerRestartCheck(): (serverStartId: string) => boolean {
  let firstServerStartId: string | undefined;

  return function hasServerRestarted(serverStartId: string): boolean {
    firstServerStartId ??= serverStartId;
    return serverStartId !== firstServerStartId;
  };
}

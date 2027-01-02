// Who is connected at this moment. Nothing here is written down.
export type ConnectedPage = {
  playerId: string;
  name?: string;
  deviceFingerprint: string;
  userAgent?: string;
  ipAddress: string;
  connectedAt: Date;
};

export type ConnectedPlayers = {
  // Returns how to take it off again.
  add(page: ConnectedPage): () => void;
  list(): ConnectedPage[];
};

export function createConnectedPlayers(): ConnectedPlayers {
  const pages = new Set<ConnectedPage>();
  return {
    add(page) {
      pages.add(page);
      return () => void pages.delete(page);
    },
    list: () => [...pages],
  };
}

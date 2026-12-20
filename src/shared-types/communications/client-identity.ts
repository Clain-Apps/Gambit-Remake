// What a browser tells the server about itself each time it connects.
export type ClientIdentity = {
  // Proves which client this is, so it is never sent to any other client.
  secretKey: string;
  // Missing until the client has set their name.
  playerName?: string;
};

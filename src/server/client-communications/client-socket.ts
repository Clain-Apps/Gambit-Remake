import type { RealtimeServer, RealtimeSocket } from "@app-framework/realtime/server";
import type { MessagesToClient, MessagesToServer } from "@/shared-types/communications/messages";

// One browser tab's connection.
export type ClientSocket = RealtimeSocket<MessagesToServer, MessagesToClient>;

// Every connection. `emit` reaches every client, and `to(clientId).emit` reaches one client.
export type ClientSockets = RealtimeServer<MessagesToServer, MessagesToClient>;

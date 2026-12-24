import type { ChatMessage } from "@/shared-types/matchmaking-lobby/lobby-messages";

const globalChatHistoryLimit = 100;

// The server passes chat messages on without keeping them. Each page remembers what it has heard since
// it was opened, so refreshing starts an empty chat.
export function addChatMessage(globalChat: ChatMessage[], chatMessage: ChatMessage): ChatMessage[] {
  return [...globalChat, chatMessage].slice(-globalChatHistoryLimit);
}

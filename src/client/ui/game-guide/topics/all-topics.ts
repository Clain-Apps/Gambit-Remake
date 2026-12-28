import type { GameMode } from "@/shared-types/game/game-mode";
import type { Topic } from "../topic";
import { courtAndWinningTopics } from "./court-and-winning-topics";
import { fighterTopics } from "./fighter-topics";
import { fightingTopics } from "./fighting-topics";
import { moneyTopics } from "./money-topics";
import { orderTopics } from "./order-topics";
import { overviewTopics } from "./overview-topics";
import { simpleModeTopics } from "./simple-mode-topics";
import { staffTopics } from "./staff-topics";

// Each area of the game keeps its topics in its own file. Here they all stand side by side.
export const topicGroups = [
  overviewTopics,
  fighterTopics,
  fightingTopics,
  moneyTopics,
  staffTopics,
  orderTopics,
  courtAndWinningTopics,
];

export const topics = {
  ...overviewTopics,
  ...fighterTopics,
  ...fightingTopics,
  ...moneyTopics,
  ...staffTopics,
  ...orderTopics,
  ...courtAndWinningTopics,
};

export type TopicId = keyof typeof topics;

// Fails to compile when a topic lists a child that does not exist.
const checkedTopics: Record<TopicId, Topic<TopicId>> = topics;

export const rootTopicId = "how-the-game-works" satisfies TopicId;

export function readTopic(topicId: TopicId, gameMode: GameMode = "advanced"): Topic<TopicId> {
  const topic = checkedTopics[topicId];
  if (gameMode === "advanced") return topic;
  // Its children are ids of topics, which the guide's tests hold them to.
  return { ...topic, ...simpleModeTopics[topicId] } as Topic<TopicId>;
}

export function isTopicInMode(topicId: TopicId, gameMode: GameMode): boolean {
  return gameMode === "advanced" || simpleModeTopics[topicId] !== null;
}

// Where a reader can go next. Related topics link to each other both ways, so whatever is already on
// the trail is left out. That way a trail never goes round in circles, and always comes to an end.
export function listOnwardTopicIds(
  trail: readonly TopicId[],
  gameMode: GameMode = "advanced",
): TopicId[] {
  const { children = [] } = readTopic(trail[trail.length - 1], gameMode);
  return children.filter((childId) => !trail.includes(childId) && isTopicInMode(childId, gameMode));
}

import type { Topic } from "../topic";
import { courtAndWinningTopics } from "./court-and-winning-topics";
import { fighterTopics } from "./fighter-topics";
import { fightingTopics } from "./fighting-topics";
import { moneyTopics } from "./money-topics";
import { orderTopics } from "./order-topics";
import { overviewTopics } from "./overview-topics";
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

export function readTopic(topicId: TopicId): Topic<TopicId> {
  return checkedTopics[topicId];
}

// Where a reader can go next. Related topics link to each other both ways, so whatever is already on
// the trail is left out. That way a trail never goes round in circles, and always comes to an end.
export function listOnwardTopicIds(trail: readonly TopicId[]): TopicId[] {
  const { children = [] } = readTopic(trail[trail.length - 1]);
  return children.filter((childId) => !trail.includes(childId));
}

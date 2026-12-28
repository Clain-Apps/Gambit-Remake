// One thing a player can read about. Topics are not nested: they all stand side by side, and each names
// the ones that go into more detail. So a topic can be reached from several others.
export type Topic<ChildId extends string = string> = {
  title: string;
  // The whole of it, simplified, in a sentence or two.
  summary: string;
  // What a player should not miss at this level. Finer detail belongs in a child.
  points?: readonly string[];
  children?: readonly ChildId[];
};

// What keeps a level from turning into a wall of text. game-guide.test.ts holds every topic to them.
export const topicLimits = {
  titleLength: 32,
  summaryLength: 220,
  pointLength: 220,
  points: 6,
  children: 12,
};

// Keeps the ids of the children exact, so that all-topics.ts can check that each one exists.
export function defineTopics<const Topics extends Record<string, Topic>>(topics: Topics): Topics {
  return topics;
}

import { describe, expect, it } from "vitest";
import { topicLimits } from "./topic";
import {
  listOnwardTopicIds,
  readTopic,
  rootTopicId,
  topicGroups,
  topics,
  type TopicId,
} from "./topics/all-topics";

// The rules that keep the guide from turning into a tangle as topics are added. That every child
// exists is checked by the compiler, in topics/all-topics.ts.
const topicIds = Object.keys(topics) as TopicId[];

function listChildren(topicId: TopicId): readonly TopicId[] {
  return readTopic(topicId).children ?? [];
}

function findReachable(topicId: TopicId, found = new Set<TopicId>()): Set<TopicId> {
  for (const childId of listChildren(topicId)) {
    if (found.has(childId)) continue;
    found.add(childId);
    findReachable(childId, found);
  }
  return found;
}

describe("the game guide", () => {
  it("has each topic in one file only", () => {
    const numberWritten = topicGroups.flatMap((group) => Object.keys(group)).length;
    expect(numberWritten).toBe(topicIds.length);
  });

  it("can be drilled into from the top to every topic", () => {
    const reachable = findReachable(rootTopicId);
    expect(topicIds.filter((id) => id !== rootTopicId && !reachable.has(id))).toEqual([]);
  });

  it("never offers a way back round to somewhere already passed", () => {
    expect(listOnwardTopicIds([rootTopicId, "fighters", "aggression", "rampage"])).not.toContain(
      "aggression",
    );
  });

  it("gives every topic its own title", () => {
    const titles = topicIds.map((id) => readTopic(id).title);
    expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([]);
  });

  it.each(topicIds)("keeps %s short enough to be read", (topicId) => {
    const { title, summary, points = [], children = [] } = readTopic(topicId);
    expect(title.length).toBeLessThanOrEqual(topicLimits.titleLength);
    expect(summary.length).toBeLessThanOrEqual(topicLimits.summaryLength);
    expect(points.length).toBeLessThanOrEqual(topicLimits.points);
    for (const point of points) expect(point.length).toBeLessThanOrEqual(topicLimits.pointLength);
    expect(children.length).toBeLessThanOrEqual(topicLimits.children);
    expect(new Set(children).size).toBe(children.length);
  });
});

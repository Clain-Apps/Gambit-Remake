import { describe, expect, it } from "vitest";
import { listOnwardTopicIds, readTopic, rootTopicId, type TopicId } from "./topics/all-topics";

// Everything a player of Simple mode can reach from the top of the guide.
function findSimpleTopics(trail: TopicId[] = [rootTopicId], found = new Set<TopicId>()) {
  found.add(trail[trail.length - 1]);
  for (const childId of listOnwardTopicIds(trail, "simple")) {
    if (!found.has(childId)) findSimpleTopics([...trail, childId], found);
  }
  return found;
}

const removedThings =
  /loan shark|lawyer|lawsuit|court|trial|jail|evidence|publicity|promot|dope|doping|poison|murder|surveillance|investigat|drug|hitman|talent scout|trainer|private agent|take a dive|sinister|wealth/i;

describe("the game guide in Simple mode", () => {
  it("never explains something that is not in the game", () => {
    const mentions = [...findSimpleTopics()].filter((topicId) => {
      const { title, summary, points = [] } = readTopic(topicId, "simple");
      return removedThings.test([title, summary, ...points].join(" "));
    });
    expect(mentions).toEqual([]);
  });
});

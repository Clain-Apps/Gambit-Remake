import { useContext, useEffect, useRef, useState } from "react";
import styles from "./game-guide.module.scss";
import { GuideGameMode } from "./guide-game-mode";
import { listOnwardTopicIds, readTopic, type TopicId } from "./topics/all-topics";

// How something works, wherever it is explained. It opens at the topic it is given, and goes one level
// further down with every link. The trail at the top leads back to any level above.
export function GameGuide(properties: {
  rootTopicId: TopicId;
  // Where whatever holds the guide is already headed with the topic's name.
  isRootTitleHidden?: boolean;
}) {
  // Another subject starts again from its own top.
  return <TopicTrail key={properties.rootTopicId} {...properties} />;
}

function TopicTrail({
  rootTopicId,
  isRootTitleHidden = false,
}: {
  rootTopicId: TopicId;
  isRootTitleHidden?: boolean;
}) {
  const gameMode = useContext(GuideGameMode);
  const [trail, setTrail] = useState<TopicId[]>([rootTopicId]);
  const titleReference = useRef<HTMLHeadingElement>(null);
  const hasMoved = useRef(false);
  const topicId = trail[trail.length - 1];
  const { title, summary, points = [] } = readTopic(topicId, gameMode);
  const onwardTopicIds = listOnwardTopicIds(trail, gameMode);
  const isRoot = trail.length === 1;

  // The link that was pressed has gone, so focus moves to what it opened.
  useEffect(() => {
    if (!hasMoved.current) return;
    titleReference.current?.focus({ preventScroll: true });
    titleReference.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [trail]);

  function goTo(newTrail: TopicId[]): void {
    hasMoved.current = true;
    setTrail(newTrail);
  }

  return (
    <section className={styles.guide} data-depth={isRoot ? "root" : "deeper"}>
      {!isRoot && (
        <nav aria-label="Where you are in the guide">
          <ol className={styles.breadcrumb}>
            {trail.map((id, level) => (
              <li key={id}>
                {level === trail.length - 1 ? (
                  <span aria-current="page">{readTopic(id).title}</span>
                ) : (
                  <button type="button" onClick={() => goTo(trail.slice(0, level + 1))}>
                    {readTopic(id).title}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <h3
        ref={titleReference}
        tabIndex={-1}
        className={isRoot && isRootTitleHidden ? "visually-hidden" : styles.title}
      >
        {title}
      </h3>
      <p className={styles.summary}>{summary}</p>
      {points.length > 0 && (
        <ul className={styles.points}>
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}
      {onwardTopicIds.length > 0 && (
        <ul className={styles.links} aria-label={`More about ${title}`}>
          {onwardTopicIds.map((childId) => (
            <li key={childId}>
              <button type="button" onClick={() => goTo([...trail, childId])}>
                {readTopic(childId).title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

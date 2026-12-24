"use client";

import { useState } from "react";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import { newsScenes } from "@/client/ui/in-game/pre-fight-news/news-scenes";
import { PreFightNews } from "@/client/ui/in-game/pre-fight-news/pre-fight-news";
import { fighterPortraits, type FighterPortrait } from "@/shared-types/game/portrait";
import type { NewsEvent } from "@/shared-types/game/newspaper";
import styles from "./news-lab.module.scss";

const newsEvents = Object.keys(newsScenes) as NewsEvent[];

// Prints a newspaper with any news about any of the painted fighters. The words are only filler: the
// server writes the real ones.
export function NewsLab() {
  const [portrait, setPortrait] = useState<FighterPortrait>("fighter-curls");
  const [chosenEvents, setChosenEvents] = useState<NewsEvent[]>(["guarded-from-assault"]);

  function toggleEvent(event: NewsEvent): void {
    const others = chosenEvents.filter((chosen) => chosen !== event);
    setChosenEvents(others.length === chosenEvents.length ? [...others, event] : others);
  }

  return (
    <div className={styles.lab}>
      <div className={styles.controls}>
        <DevPageHeader title="News lab" backTo="/dashboard" />
        <select
          aria-label="Fighter"
          value={portrait}
          onChange={({ target }) => setPortrait(target.value as FighterPortrait)}
        >
          {fighterPortraits.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        {newsEvents.map((event) => (
          <button
            key={event}
            type="button"
            aria-pressed={chosenEvents.includes(event)}
            onClick={() => toggleEvent(event)}
          >
            {event}
          </button>
        ))}
      </div>
      {chosenEvents.length > 0 && (
        <PreFightNews
          weekNumber={18}
          newspaper={{
            id: `${portrait} ${chosenEvents.join(" ")}`,
            headline: "Montgomery in the news",
            fighter: {
              id: "montgomery",
              name: "Montgomery",
              portrait,
              physique: { size: 2, tone: 2 },
            },
            reports: chosenEvents.map((event) => ({
              event,
              message:
                "A bodyguard wrestled a gun away before the attacker could fire at Montgomery.",
            })),
          }}
        />
      )}
    </div>
  );
}

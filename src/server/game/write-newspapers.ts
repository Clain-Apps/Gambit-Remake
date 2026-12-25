import {
  fighterNewsEvents,
  type FighterNewsEvent,
  type Newspaper,
} from "@/shared-types/game/newspaper";
import { calculateThisWeeksBonus, listFamousFighters } from "./fight-publicity";
import { findFighter } from "./find-in-game";
import type { Fighter, FighterNews, GameState } from "./game-state";
import { identifyFighter } from "./identify-people";

// Turns the week's news into newspapers, in the order things happened. Everything about one fighter
// shares a newspaper, and something that happened more than once is one report that says how often.
export function writeNewspapers(gameState: GameState): Newspaper[] {
  const { preFightNews, weekNumber } = gameState;
  const fighterNews = preFightNews.filter((news) => "fighterId" in news);
  const fightersInPrint = new Set<string>();

  const newspapers = preFightNews.flatMap((news, index): Newspaper[] => {
    const id = `week-${weekNumber}-news-${index}`;
    if (!("fighterId" in news)) {
      const { event, headline, message } = news;
      return [{ id, headline, fighter: null, reports: [{ event, message }] }];
    }
    const fighter = findFighter(gameState, news.fighterId);
    if (fighter === undefined || fightersInPrint.has(fighter.id)) return [];
    fightersInPrint.add(fighter.id);
    return [writeFighterNewspaper(id, fighter, fighterNews)];
  });
  return [...newspapers, ...writePublicityNewspaper(gameState)];
}

// The last thing everybody reads before the fight: what is at stake, and who to thank for it.
function writePublicityNewspaper(gameState: GameState): Newspaper[] {
  const famousFighters = listFamousFighters(gameState);
  if (famousFighters.length === 0) return [];
  const [mostFamous] = famousFighters;
  const isAlone = famousFighters.length === 1;
  const names = listInWords(
    famousFighters.map(({ name, publicity }) => `${name} (publicity ${publicity})`),
  );
  return [
    {
      id: `week-${gameState.weekNumber}-publicity`,
      headline: `${mostFamous.name} draws the crowds`,
      fighter: identifyFighter(mostFamous),
      reports: [
        {
          event: "fight-promoted",
          message: `${names} ${isAlone ? "has" : "have"} raised the stakes. This fight pays ${calculateThisWeeksBonus(gameState)}% more, whoever wins.`,
        },
      ],
    },
  ];
}

function listInWords(words: string[]): string {
  if (words.length < 2) return words.join();
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

function writeFighterNewspaper(
  id: string,
  fighter: Fighter,
  fighterNews: FighterNews[],
): Newspaper {
  const timesHappened = new Map<FighterNewsEvent, number>();
  for (const { event, fighterId } of fighterNews) {
    if (fighterId === fighter.id) timesHappened.set(event, (timesHappened.get(event) ?? 0) + 1);
  }
  const mainEvent = fighterNewsEvents.find((event) => timesHappened.has(event))!;
  return {
    id,
    headline: writeHeadline(mainEvent, fighter.name),
    fighter: identifyFighter(fighter),
    reports: [...timesHappened].map(([event, times]) => ({
      event,
      message: writeMessage(event, fighter.name, times),
    })),
  };
}

function writeHeadline(event: FighterNewsEvent, name: string): string {
  const headlines: Record<FighterNewsEvent, string> = {
    "fighter-murdered": `${name} found dead`,
    "fighter-died-from-poison": `Poison claims ${name}`,
    "fighter-died-of-overdose": `Tributes for ${name}`,
    "fighter-assaulted": `${name} attacked`,
    "fighter-hurt-in-training": `${name} hurt in training`,
    "fighter-hallucinating": `${name} sees double`,
    "fighter-sick": `${name} falls ill`,
    "guarded-from-murder": "Guard disarms gunman",
    "guarded-from-poison": "Guard spots poison",
    "guarded-from-assault": "Guard blocks attack",
    "fighter-doped": `${name} doped up`,
    "fighter-trained": `${name} training hard`,
  };
  return headlines[event];
}

function writeMessage(event: FighterNewsEvent, name: string, times: number): string {
  const isRepeated = times > 1;
  const count = writeNumber(times);
  switch (event) {
    case "fighter-murdered":
      return `Police are investigating the murder of ${name} outside the arena.`;
    case "fighter-died-from-poison":
      return `${name} died after drinking from a tainted glass.`;
    case "fighter-died-of-overdose":
      return `The gym fell silent today after news broke that ${name} died of an overdose.`;
    case "fighter-assaulted":
      return `An assault in a back alley has left ${name} injured.`;
    case "fighter-hurt-in-training":
      return `${name} limped out of the gym after one session too many, and fights injured.`;
    case "fighter-hallucinating":
      return `${name} reported seeing faces in the walls of the dressing room. Poisoning is suspected.`;
    case "fighter-sick":
      return `${name} was seen doubled over in the dressing room. Poisoning is suspected.`;
    case "guarded-from-murder":
      return isRepeated
        ? `Guns were wrestled away from ${count} attackers before they could fire at ${name}.`
        : `A bodyguard wrestled a gun away before the attacker could fire at ${name}.`;
    case "guarded-from-poison":
      return isRepeated
        ? `Guards intercepted ${count} poisoned drinks before ${name} took a sip.`
        : `A guard intercepted a poisoned drink before ${name} took a sip.`;
    case "guarded-from-assault":
      return isRepeated
        ? `Guards stepped in and stopped ${count} separate attacks on ${name}.`
        : `A bodyguard stepped in and caught a punch aimed at ${name}.`;
    case "fighter-doped":
      return isRepeated
        ? `${name} is suspected of taking performance enhancers ${count} times this week.`
        : `${name} is under the influence of performance enhancers.`;
    case "fighter-trained":
      return isRepeated
        ? `${capitalise(count)} sessions on the heavy bag have paid off for ${name}.`
        : `A session on the heavy bag has paid off for ${name}.`;
  }
}

function writeNumber(number: number): string {
  return ["no", "one", "two", "three", "four", "five", "six"][number] ?? String(number);
}

function capitalise(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

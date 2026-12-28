import { defineTopics } from "../topic";

// The top of the guide, and how a week goes.
export const overviewTopics = defineTopics({
  "how-the-game-works": {
    title: "How the Game Works",
    summary:
      "You manage fighters, bet on fights and outwit rival managers. Each week you give orders and bet, then everybody watches the same fight. The first manager to pull off a victory wins.",
    children: ["a-week", "fighters", "fighting", "money", "staff", "orders", "court", "winning"],
  },
  "a-week": {
    title: "A Week",
    summary: "Your options, then the news, then the fight, then the bills.",
    points: [
      "Your options: bet, hire and give orders until everybody is ready or the time is up.",
      "The news tells everybody what happened, and then the fight starts.",
      "Afterwards bets are paid, trials are held, and wages and loans fall due.",
    ],
    children: ["order-timing", "schedule", "betting", "long-jobs"],
  },
  "order-timing": {
    title: "When Orders Happen",
    summary: "Each order says when it takes effect, and it cannot be taken back.",
    points: [
      "Right away: research, investigation, guards and lawsuits.",
      "Before the fight: training, doping, promotion, attacks, dives and surveillance.",
      "At the end of the week: contract offers and drug sales.",
    ],
  },
  schedule: {
    title: "The Schedule",
    summary:
      "Who fights in the coming weeks, and everything else with a date: trials, victory attempts and long jobs.",
    points: [
      "Train hard while your fighter's next fight is weeks away, and stop in time for them to recover.",
      "Some weeks are battle royales, with far more fighters and far bigger pay.",
    ],
    children: ["training", "publicity"],
  },
});

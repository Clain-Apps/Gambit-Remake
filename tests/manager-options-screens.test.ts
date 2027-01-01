import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AbilityCard } from "@/client/ui/in-game/manager-interface/ability-card/ability-card";
import type { ParticipantRole } from "@/client/ui/in-game/manager-interface/ability-card/resolve-participant";
import { professionTopicIds } from "@/client/ui/game-guide/topics/staff-topics";
import { readTopic } from "@/client/ui/game-guide/topics/all-topics";
import { EvidencePage } from "@/client/ui/in-game/manager-interface/evidence-page";
import { FighterPage } from "@/client/ui/in-game/manager-interface/fighter-page";
import { JobSeekersPage } from "@/client/ui/in-game/manager-interface/job-seekers-page";
import { HowToWinPage } from "@/client/ui/in-game/manager-interface/how-to-win-page";
import { ManagerInterface } from "@/client/ui/in-game/manager-interface/manager-interface";
import { OfficeContext } from "@/client/ui/in-game/manager-interface/office-context";
import {
  findPageForPerson,
  readPageTitle,
} from "@/client/ui/in-game/manager-interface/office-page";
import { KnownFightersPage } from "@/client/ui/in-game/manager-interface/known-fighters-page";
import { LoanSharkPage } from "@/client/ui/in-game/manager-interface/loan-shark-page";
import { MyActionsPage } from "@/client/ui/in-game/manager-interface/my-actions-page";
import { OtherManagersPage } from "@/client/ui/in-game/manager-interface/other-managers-page";
import { ProfessionalPage } from "@/client/ui/in-game/manager-interface/professional-page";
import { RivalPage } from "@/client/ui/in-game/manager-interface/rival-page";
import { SchedulePage } from "@/client/ui/in-game/manager-interface/schedule-page";
import { StaffPage } from "@/client/ui/in-game/manager-interface/staff-page";
import { abilityDefinitions, abilityNames } from "@/shared-game-rules/ability-definitions";
import type { AbilityName } from "@/shared-types/game/order";
import { createPlayerGameView } from "@/server/game/create-player-game-view";
import { resolveOrdersBeforeFight } from "@/server/game/week-loop/resolve-orders-stages";
import {
  addFighterToFight,
  createTestGame,
  giveEvidenceForTest,
  giveOrder,
  hireForTest,
  signFighterForTest,
  type TestGame,
} from "@/server/game/game-for-tests";

// These draw the real screens from what the server really sends Alice. They live outside src because
// they need both the client and the server.
function readText(markup: string): string {
  return markup
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll(/\s+/g, " ")
    .trim();
}

function drawPage({ gameState, alice }: TestGame, page: ReactNode): string {
  const office = {
    gameView: createPlayerGameView(gameState, alice.id),
    openPage() {},
    openPageNames: [],
    turnedPages: { newspaper: 0, clipboard: 0 },
    turnToPage() {},
    returnToDesk() {},
    leaveForFighter() {},
    sendDecision: async () => ({ isAccepted: true }) as const,
  };
  return renderToStaticMarkup(createElement(OfficeContext, { value: office }, page));
}

// The guide has links of its own, which are no part of what a card lets a player do.
function removeGuide(markup: string): string {
  return markup.replaceAll(/<section class="[^"]*" data-depth.*?<\/section>/g, "");
}

function drawHome({ gameState, alice }: TestGame): string {
  return renderToStaticMarkup(
    createElement(ManagerInterface, {
      gameView: createPlayerGameView(gameState, alice.id),
      onSetReady() {},
      onSendCommand: async () => ({ isAccepted: true }) as const,
    }),
  );
}

it.each([
  [0, "wallet"],
  [20, "notes"],
  [500, "bundles"],
  [2000, "pile"],
  [5000, "briefcase"],
  [10000, "safe"],
] as const)("shows $%i on the phone with the matching desk cash", (money, cash) => {
  const game = createTestGame();
  game.alice.money = money;
  const markup = drawHome(game);
  expect(markup).toContain("Phone, cash $" + money + ", message history");
  expect(markup).toContain(`data-cash="${cash}"`);
});
it("shows a smoking rival only after they are ready", () => {
  const game = createTestGame();
  expect(drawHome(game)).not.toContain('alt="Bob: ready"');
  game.bob.isReady = true;
  expect(drawHome(game)).toContain('alt="Bob: ready"');
});
// The tile's button, up to its caption.
function findTile(markup: string, caption: string): string {
  const tiles = markup.match(/<button[^>]*aria-disabled[^>]*>.*?<\/button>/g) ?? [];
  return tiles.find((tile) => readText(tile).startsWith(`${caption} , costs`)) ?? "";
}

function findProfessionalJobSeeker({ gameState, alice }: TestGame) {
  const { jobSeekers } = createPlayerGameView(gameState, alice.id).office;
  const candidate = jobSeekers.find(({ kind }) => kind === "professional");
  if (candidate === undefined) throw new Error("Nobody is looking for work.");
  return candidate;
}

function findSubmitButton(markup: string): string {
  return markup.match(/<button type="submit"[^>]*>[^<]*/)?.[0] ?? "";
}

describe("home view", () => {
  it.each([2, 4, 10])("offers three bets on each of %i fighters", (fighterCount) => {
    const game = createTestGame();
    for (let number = 3; number <= fighterCount; number += 1) {
      addFighterToFight(game.gameState, `Fighter${number}`);
    }
    const markup = drawHome(game);
    expect(markup.match(/ bet on /g)).toHaveLength(fighterCount * 3);
    expect(markup).toContain('aria-label="Place medium bet on Seth, about $225"');
  });

  it("shows the way to evidence only when there is some", () => {
    const game = createTestGame();
    expect(readText(drawHome(game))).not.toContain("Evidence");
    giveEvidenceForTest(game.alice, game.bob);
    expect(readText(drawHome(game))).toContain("Evidence (1)");
    expect(readText(drawPage(game, createElement(EvidencePage)))).toContain("Seen in the act.");
  });

  it("offers to cancel only the bet you have", () => {
    const game = createTestGame();
    expect(drawHome(game)).not.toContain('aria-label="Cancel');
    const [, seth] = game.gameState.weekFighters;
    game.alice.bet = { fighterId: seth.id, size: "medium" };
    const markup = drawHome(game);
    expect(markup.match(/aria-label="Cancel/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Cancel medium bet on Seth, about $225"');
    expect(markup).toContain('aria-label="Change to large bet on Seth, about $375"');
  });

  it("lists job seekers by trade and pay, and fighters by name, on the desk, and opens them only from the hand", () => {
    const game = createTestGame();
    const { jobSeekers } = createPlayerGameView(game.gameState, game.alice.id).office;
    const onDesk = drawHome(game).match(/aria-label="Classifieds".*?<\/ul>/)?.[0] ?? "";
    const inHand = drawPage(game, createElement(JobSeekersPage));
    for (const jobSeeker of jobSeekers) {
      const words =
        jobSeeker.kind === "fighter"
          ? `Fighter ${jobSeeker.name}`
          : `${jobSeeker.name}, ${jobSeeker.profession}`;
      const listing = `${words} $${jobSeeker.requestedContract.weeklyPay} a week`;
      expect(readText(onDesk)).toContain(listing);
      expect(readText(inHand)).toContain(listing);
    }
    expect(onDesk).not.toContain("<button");
    expect(inHand.match(/<button/g)).toHaveLength(jobSeekers.length);
  });

  it("turns the page only when there are more job seekers than printed lines", () => {
    const game = createTestGame();
    const [first] = game.gameState.jobSeekers;
    game.gameState.jobSeekers = Array.from({ length: 9 }, (_, index) => ({
      ...first,
      id: `${first.id}-${index}`,
    }));
    expect(readText(drawPage(game, createElement(JobSeekersPage)))).toContain("Turn page 1/2");
  });

  it("shows your staff on the clipboard, and who of them is available", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Jake", "Trainer");
    expect(readText(drawHome(game))).toMatch(/Jake , Trainer , available/);
    expect(readText(drawPage(game, createElement(StaffPage)))).toContain("Jake , Trainer");
    game.alice.employees[0].actionPoints = 0;
    expect(readText(drawHome(game))).toMatch(/Jake , Trainer , busy/);
  });

  it("lists your own fighters on the clipboard, before the staff", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Jake", "Trainer");
    signFighterForTest(game.alice, game.gameState.weekFighters[1]);
    const text = readText(drawPage(game, createElement(StaffPage)));
    expect(text).toMatch(/Seth , Fighter , fights this week Jake , Trainer/);
    expect(text).not.toContain("Robert");
  });

  it("leaves the clipboard blank without staff", () => {
    expect(drawHome(createTestGame())).toMatch(/aria-label="Staff"><\/ul>/);
  });
});

describe("fighter record", () => {
  it("tells a known zero, an older fact and an unknown apart", () => {
    const game = createTestGame();
    const seth = game.gameState.weekFighters[1];
    game.gameState.weekNumber = 3;
    game.alice.fighterFacts.set(seth.id, { aggression: { value: 0, observedInWeek: 1 } });
    const markup = drawPage(game, createElement(FighterPage, { fighterId: seth.id }));
    expect(readText(markup)).toMatch(/Aggression 0 seen in wk 1/);
    expect(readText(markup)).toContain("Strength ? unknown");
    expect(readText(markup)).toMatch(/Seth , fights this week .*Fights \? unknown/);
    expect(readText(markup)).toContain("Publicity 0 seen in wk 3");
    expect(readText(markup)).not.toContain("Next fight");
  });
});

describe("person cards", () => {
  it("keeps every action on a fighter in sight, and marks the ones that are blocked", () => {
    const game = createTestGame();
    const sethId = game.gameState.weekFighters[1].id;
    const markup = drawPage(game, createElement(FighterPage, { fighterId: sethId }));
    expect(findTile(markup, "Research")).toContain('aria-disabled="false"');
    expect(findTile(markup, "Murder")).toContain('aria-disabled="true"');
    expect(readText(markup)).not.toContain("Victory");
  });

  it("blocks what costs money when there is none, and nothing else", () => {
    const game = createTestGame();
    game.alice.money = 0;
    const candidate = findProfessionalJobSeeker(game);
    const sethId = game.gameState.weekFighters[1].id;
    const fighterCard = drawPage(game, createElement(FighterPage, { fighterId: sethId }));
    expect(findTile(fighterCard, "Research")).toContain('aria-disabled="true"');
    const candidateCard = drawPage(
      game,
      createElement(ProfessionalPage, { professionalId: candidate.id }),
    );
    expect(findTile(candidateCard, "Offer Contract")).toContain('aria-disabled="false"');
  });

  it("previews a candidate's abilities without offering them, and shows a pending offer", () => {
    const game = createTestGame();
    const candidate = findProfessionalJobSeeker(game);
    const card = createElement(ProfessionalPage, { professionalId: candidate.id });
    const before = drawPage(game, card);
    expect(removeGuide(before).match(/<button/g)).toHaveLength(1);
    expect(readText(before)).toContain("Contract goal");
    expect(readText(before)).not.toContain("Offer pending");

    giveOrder(game.gameState, game.alice, "offer-contract", {
      targetId: candidate.id,
      weeklyPay: 33,
    });
    const after = drawPage(game, card);
    expect(readText(after)).toContain("Offer pending $33/wk");
    expect(findTile(after, "Offer Contract")).toContain('aria-disabled="true"');
  });

  it.each(["Lawyer", "Hitman", "Trainer"] as const)(
    "explains what a %s does, before and after hiring",
    (profession) => {
      const game = createTestGame();
      const candidate = findProfessionalJobSeeker(game);
      game.gameState.jobSeekers = game.gameState.jobSeekers.map((jobSeeker) =>
        jobSeeker.id === candidate.id && jobSeeker.kind === "professional"
          ? { ...jobSeeker, profession }
          : jobSeeker,
      );
      const { summary } = readTopic(professionTopicIds[profession]);
      const candidateCard = drawPage(
        game,
        createElement(ProfessionalPage, { professionalId: candidate.id }),
      );
      expect(readText(candidateCard)).toContain(summary);

      const employeeId = hireForTest(game.alice, "Lee", profession);
      const employeeCard = drawPage(
        game,
        createElement(ProfessionalPage, { professionalId: employeeId }),
      );
      expect(readText(employeeCard)).toContain(summary);
    },
  );

  it("shows an employee's contract and their own abilities", () => {
    const game = createTestGame();
    const leeId = hireForTest(game.alice, "Lee", "Lawyer");
    const markup = drawPage(game, createElement(ProfessionalPage, { professionalId: leeId }));
    expect(readText(markup)).toContain("Active contract $10/wk · 3 weeks left");
    expect(readText(markup)).toContain("Available");
    expect(removeGuide(markup).match(/<button/g)).toHaveLength(1);
    expect(findTile(markup, "Prosecute Manager")).toContain('aria-disabled="true"');
  });

  it("shows only what was learned about a rival, and links the people in it", () => {
    const game = createTestGame();
    const [, seth] = game.gameState.weekFighters;
    game.bob.money = 4321;
    const card = createElement(RivalPage, { rivalId: game.bob.id });
    const unknown = readText(drawPage(game, card));
    expect(unknown).toContain("Money ? unknown");
    expect(unknown).not.toContain("4321");

    game.alice.rivalFacts.set(game.bob.id, {
      fighters: {
        value: [{ id: seth.id, name: seth.name, portrait: null }],
        observedInWeek: 1,
      },
    });
    const markup = drawPage(game, card);
    expect(readText(markup)).toContain("Fighters 1 seen in wk 1");
    expect(markup).toMatch(/<button[^>]*>.*?Seth<\/button>/);
  });

  it("takes no actions against a rival who has given up", () => {
    const game = createTestGame();
    game.bob.hasGivenUp = true;
    const markup = drawPage(game, createElement(RivalPage, { rivalId: game.bob.id }));
    expect(readText(markup)).toContain("Has given up");
    expect(markup).not.toContain("<button");
  });

  it("opens the same card for a person from every list", () => {
    const game = createTestGame();
    const leeId = hireForTest(game.alice, "Lee", "Lawyer");
    const gameView = createPlayerGameView(game.gameState, game.alice.id);
    const sethId = game.gameState.weekFighters[1].id;
    expect(findPageForPerson(gameView, { kind: "fighter", id: sethId })).toEqual({
      name: "fighter",
      fighterId: sethId,
    });
    expect(findPageForPerson(gameView, { kind: "professional", id: leeId })).toEqual({
      name: "professional",
      professionalId: leeId,
    });
    expect(readPageTitle(gameView, { name: "professional", professionalId: leeId })).toBe("Lee");
  });
});

describe("ability card", () => {
  function drawAbility(
    game: TestGame,
    abilityName: AbilityName,
    details: {
      initialPerformerId?: string;
      initialTargetId?: string;
      roleBeingChosen?: ParticipantRole;
    } = {},
  ): string {
    return drawPage(
      game,
      createElement(AbilityCard, {
        abilityName,
        roleBeingChosen: null,
        onChooseRole() {},
        ...details,
      }),
    );
  }

  it("keeps both people who were already known, with nothing left to choose", () => {
    const game = createTestGame();
    const jakeId = hireForTest(game.alice, "Jake", "Trainer");
    signFighterForTest(game.alice, game.gameState.weekFighters[1]);
    const sethId = game.gameState.weekFighters[1].id;
    const markup = drawAbility(game, "train-fighter", {
      initialPerformerId: jakeId,
      initialTargetId: sethId,
    });
    expect(findSubmitButton(markup)).toContain("Confirm: Train Seth with Jake");
    expect(findSubmitButton(markup)).not.toContain("disabled");
    expect(markup).not.toContain("data-role");
    expect(readText(markup)).toContain("Jake adds +2 points");
    expect(readText(markup)).toContain("$5 · Jake spends 1 action · Before fight");
  });

  it("never chooses between several people, and lists nobody on the card itself", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Jake", "Trainer");
    signFighterForTest(game.alice, game.gameState.weekFighters[1]);
    const sethId = game.gameState.weekFighters[1].id;
    const markup = drawAbility(game, "train-fighter", { initialTargetId: sethId });
    expect(findSubmitButton(markup)).toContain("disabled");
    expect(readText(markup)).toContain("Select a source.");
    expect(readText(markup)).not.toContain("Jake");
    expect(markup).toMatch(/<button[^>]*data-role="source"/);
    expect(markup).not.toMatch(/type="radio"|<select/);
  });

  it("fills in the manager when they are the only one who can do it", () => {
    const game = createTestGame();
    signFighterForTest(game.alice, game.gameState.weekFighters[1]);
    const sethId = game.gameState.weekFighters[1].id;
    const markup = drawAbility(game, "train-fighter", { initialTargetId: sethId });
    expect(findSubmitButton(markup)).toContain("Train Seth yourself");
    expect(findSubmitButton(markup)).not.toContain("disabled");
    expect(readText(markup)).toContain("You add +1 point");
  });

  it("explains a source that nobody can fill", () => {
    const game = createTestGame();
    const sethId = game.gameState.weekFighters[1].id;
    const text = readText(drawAbility(game, "guard-fighter", { initialTargetId: sethId }));
    expect(text).toContain("Source Unavailable");
    expect(text).toContain("You have no Thug.");
  });

  it("sends the only private agent to watch a rival opened from the album", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Adam", "Private Agent");
    const markup = drawAbility(game, "do-surveillance", { initialTargetId: game.bob.id });
    expect(findSubmitButton(markup)).toContain("Watch Bob with Adam");
    expect(findSubmitButton(markup)).not.toContain("disabled");
    expect(readText(markup)).toContain("Adam 60%");
  });

  it("skips people who are busy, and lists only those who are free", () => {
    const game = createTestGame();
    const sethId = game.gameState.weekFighters[1].id;
    const vicId = hireForTest(game.alice, "Vic", "Thug", 1);
    hireForTest(game.alice, "Tim", "Thug", 3);
    const both = drawAbility(game, "guard-fighter", {
      initialTargetId: sethId,
      roleBeingChosen: "source",
    });
    expect(readText(both)).toBe(
      "Select source Guard Fighter · Seth V Vic Thug · Skill 1 1 of 1 action free T Tim Thug · Skill 3 1 of 1 action free",
    );
    giveOrder(game.gameState, game.alice, "guard-fighter", {
      performerId: vicId,
      targetId: sethId,
    });
    const markup = drawAbility(game, "guard-fighter", { initialTargetId: sethId });
    expect(findSubmitButton(markup)).toContain("Guard Seth with Tim");
  });

  it("counts targets the same way: none, one or several", () => {
    const game = createTestGame();
    const priyaId = hireForTest(game.alice, "Priya", "Promoter");
    const details = { initialPerformerId: priyaId };
    expect(readText(drawAbility(game, "promote-fighter", details))).toContain("Target Unavailable");

    const [robert, seth] = game.gameState.weekFighters;
    signFighterForTest(game.alice, seth);
    expect(findSubmitButton(drawAbility(game, "promote-fighter", details))).toContain(
      "Promote Seth with Priya",
    );
    signFighterForTest(game.alice, robert);
    expect(readText(drawAbility(game, "promote-fighter", details))).toContain("Select a target.");
  });

  it("puts a missing target down to money when that is the real problem", () => {
    const game = createTestGame();
    game.alice.money = 0;
    for (const fighter of game.gameState.weekFighters) signFighterForTest(game.alice, fighter);
    const text = readText(drawAbility(game, "train-fighter"));
    expect(text).toContain("It costs $5 and you have $0.");
    expect(text).toContain("Select target");
  });

  it("has no target for an order without one", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Dave", "Drug Dealer", 1);
    const markup = drawAbility(game, "sell-drugs");
    expect(readText(markup)).not.toContain("Target");
    expect(readText(markup)).toContain("Dealer with skill 1 $700 ($300 profit)");
    expect(readText(markup)).toContain("Back at the end of Week 2");
    expect(findSubmitButton(markup)).not.toContain("disabled");
  });

  it("starts an offer at the asking pay", () => {
    const game = createTestGame();
    const candidate = findProfessionalJobSeeker(game);
    const markup = drawAbility(game, "offer-contract", { initialTargetId: candidate.id });
    expect(markup).toContain(`value="${candidate.requestedContract.weeklyPay}"`);
    expect(markup).toMatch(/>Send offer</);
    expect(readText(markup)).toContain("You meet 6 of 6 possible 100% chance");
    expect(readText(markup)).toContain("$0 now");
  });

  it("asks for evidence before a lawsuit, and never chooses it", () => {
    const game = createTestGame();
    game.alice.money = 1000;
    const leeId = hireForTest(game.alice, "Lee", "Lawyer");
    giveEvidenceForTest(game.alice, game.bob);
    const markup = drawAbility(game, "prosecute-manager", { initialPerformerId: leeId });
    expect(readText(markup)).toContain("Seen in the act.");
    expect(markup).not.toMatch(/checked/);
    expect(readText(markup)).toContain("Choose at least one piece of evidence.");
    expect(findSubmitButton(markup)).toContain("disabled");
  });

  it("looks the same whether or not a rival guards the fighter", () => {
    const game = createTestGame();
    hireForTest(game.alice, "Tim", "Thug");
    const bruceId = hireForTest(game.bob, "Bruce", "Thug", 3);
    const sethId = game.gameState.weekFighters[1].id;
    const before = drawAbility(game, "assault-fighter", { initialTargetId: sethId });
    const answer = giveOrder(game.gameState, game.bob, "guard-fighter", {
      performerId: bruceId,
      targetId: sethId,
    });
    expect(answer.isAccepted).toBe(true);
    expect(drawAbility(game, "assault-fighter", { initialTargetId: sethId })).toBe(before);
    expect(readText(before)).toContain(
      "If unguarded 70% If total guard skill is 1 20% If total guard skill is 2 15%",
    );
  });

  it.each(abilityNames)("can be drawn for %s before anybody is chosen", (abilityName) => {
    const text = readText(drawAbility(createTestGame(), abilityName));
    expect(text).toContain(abilityDefinitions[abilityName].summary);
    expect(text).not.toMatch(/undefined|NaN|Infinity|placeholder/);
  });
});

describe("how to win", () => {
  function drawSign(game: TestGame): string {
    return readText(drawPage(game, createElement(HowToWinPage)));
  }

  it("says once when the three ways open, and leads to each while it is locked", () => {
    const markup = drawPage(createTestGame(), createElement(HowToWinPage));
    const text = readText(markup);
    expect(text).toContain("Week 1 · Opens week 12");
    expect(text).toContain("Wealth $8,000 + Lawyer");
    expect(text).toContain("Sinister $4,000 + Hitman");
    expect(text).toMatch(/Domination \$4,000 .*last fighter standing\. Locked/);
    // Only the three ways: giving up is no way to win.
    expect(removeGuide(markup).match(/<button/g)).toHaveLength(3);
    expect(markup).not.toContain("disabled");
  });

  it("tells ready, locked and submitted apart", () => {
    const game = createTestGame();
    game.gameState.weekNumber = 15;
    game.alice.money = 12_000;
    hireForTest(game.alice, "Lee", "Lawyer");
    expect(drawSign(game)).toMatch(/Open now Wealth .* Ready Sinister .* Locked/);
    giveOrder(game.gameState, game.alice, "wealth-victory");
    expect(drawSign(game)).toMatch(/Wealth .* Submitted Sinister/);
    const drawSchedule = () => readText(drawPage(game, createElement(SchedulePage)));
    expect(drawSchedule().match(/Your Wealth Victory is decided/g)).toHaveLength(1);
    resolveOrdersBeforeFight(game.gameState);
    expect(drawSign(game)).toMatch(/Wealth .* Decided in week 18 Sinister/);
    expect(drawSchedule().match(/Your Wealth Victory is decided/g)).toHaveLength(1);
  });
});

describe("albums", () => {
  const manyNames = Array.from({ length: 33 }, (_, index) => `Fighter${100 + index}`);

  function drawFighters(numberOfFighters: number): string {
    const game = createTestGame();
    game.gameState.fighters = [];
    for (const name of manyNames.slice(0, numberOfFighters)) {
      signFighterForTest(game.alice, addFighterToFight(game.gameState, name));
    }
    return drawPage(game, createElement(KnownFightersPage));
  }

  it("lists every fighter by name, yours among the others", () => {
    const text = readText(drawPage(createTestGame(), createElement(KnownFightersPage)));
    expect(text.indexOf("Robert")).toBeGreaterThan(-1);
    expect(text.indexOf("Robert")).toBeLessThan(text.indexOf("Seth"));
  });

  it("puts your fighters first and marks them, and then everybody else by name", () => {
    const game = createTestGame();
    signFighterForTest(game.alice, addFighterToFight(game.gameState, "Zed"));
    signFighterForTest(game.alice, addFighterToFight(game.gameState, "Yan"));
    const text = readText(drawPage(game, createElement(KnownFightersPage)));
    expect(text).toMatch(/Yan , your fighter .*Zed , your fighter .*Robert .*Seth/);
    expect(text.match(/your fighter/g)).toHaveLength(2);
  });

  it("fits a whole roster on the two pages, and turns the page only beyond that", () => {
    const fullAlbum = drawFighters(30);
    expect(fullAlbum.match(/<li>/g)).toHaveLength(30);
    expect(readText(fullAlbum)).not.toContain("Turn page");
    expect(readText(drawFighters(33))).toContain("Turn page 1/2");
  });

  it("leaves you out of the other managers", () => {
    const text = readText(drawPage(createTestGame(), createElement(OtherManagersPage)));
    expect(text).toContain("Bob");
    expect(text).not.toContain("Alice");
  });
});

describe("my actions", () => {
  it("offers to give up only without any money", () => {
    const game = createTestGame();
    expect(readText(drawPage(game, createElement(MyActionsPage)))).not.toContain("Give Up");
    game.alice.money = 0;
    expect(readText(drawPage(game, createElement(MyActionsPage)))).toContain("Give Up");
  });

  it("leads to How to Win from a tile that is never blocked", () => {
    const game = createTestGame();
    game.alice.money = 0;
    const markup = drawPage(game, createElement(MyActionsPage));
    const text = readText(markup);
    expect(text).toMatch(/My time \d \/ \d free Cash \$0/);
    expect(text).toContain("No orders yet.");
    expect(markup).toMatch(/<button type="button" class="[^"]*">(?:(?!<\/button>).)*Try to Win/);
  });
});

it("shows publicity on the betting screen only for a fighter who has any", () => {
  const game = createTestGame();
  expect(drawHome(game)).not.toContain("publicity");
  game.gameState.weekFighters[0].publicity = 2;
  expect(readText(drawHome(game)).match(/publicity \d of 5/g)).toEqual(["publicity 2 of 5"]);
});

it("marks only your own fighter on the betting screen", () => {
  const game = createTestGame();
  signFighterForTest(game.alice, game.gameState.weekFighters[0]);
  signFighterForTest(game.bob, game.gameState.weekFighters[1]);
  expect(drawHome(game).match(/, your fighter/g)).toHaveLength(1);
});

describe("fight schedule", () => {
  it("shows who fights in the next four weeks, and leaves out this week", () => {
    const game = createTestGame();
    const { weekFighters, upcomingFights } = game.gameState;
    weekFighters.forEach((fighter, index) => (fighter.name = `This week ${index}`));
    const [mia] = upcomingFights[0].fighters;
    Object.assign(mia, { name: "Mia", publicity: 3 });
    const text = readText(drawPage(game, createElement(SchedulePage)));
    expect(text.match(/Week \d+/g)).toEqual(["Week 2", "Week 3", "Week 4", "Week 5"]);
    expect(text).toContain("publicity 3 of 5");
    for (const { fighters } of upcomingFights) {
      for (const { name } of fighters) expect(text).toContain(name);
    }
    expect(text).not.toContain("This week");
  });
});

describe("long jobs and personal offers", () => {
  it("put everything with a date on the schedule", () => {
    const game = createTestGame();
    const { gameState, alice, bob } = game;
    alice.money = 5000;
    giveEvidenceForTest(alice, bob);
    const agentId = hireForTest(alice, "Adam", "Private Agent");
    const lawyerId = hireForTest(alice, "Larry", "Lawyer");
    giveOrder(gameState, alice, "do-surveillance", { performerId: agentId, targetId: bob.id });
    giveOrder(gameState, alice, "prosecute-manager", {
      performerId: lawyerId,
      targetId: bob.id,
      evidenceIds: ["evidence-1"],
    });
    const text = readText(drawPage(game, createElement(SchedulePage)));
    expect(text).toMatch(/Week 3 Adam stops following Bob/);
    expect(text).toMatch(/Week 4 Trial: you against Bob/);
    const card = drawPage(game, createElement(ProfessionalPage, { professionalId: agentId }));
    expect(readText(card)).toContain(
      "Adam is already busy with Do Surveillance (Bob), until the end of week 3. Crimes caught so far: 0.",
    );
    expect(readText(card)).toContain("Do Surveillance 3 weeks");
  });

  it("say on the card what it costs to keep somebody for the job", () => {
    const game = createTestGame();
    const agentId = hireForTest(game.alice, "Adam", "Private Agent");
    game.alice.employees[0].contract = { weeklyPay: 40, weeksRemaining: 1 };
    const card = createElement(AbilityCard, {
      abilityName: "do-surveillance",
      initialPerformerId: agentId,
      initialTargetId: game.bob.id,
      roleBeingChosen: null,
      onChooseRole() {},
    });
    const text = readText(drawPage(game, card));
    expect(text).toContain("$115 · Adam spends 1 action · 3 weeks");
    expect(text).toContain("$40 of this keeps Adam for 1 week longer");
  });

  it.each([true, false])("offer one button to accept somebody (staying: %s)", (isStaying) => {
    const game = createTestGame();
    const id = hireForTest(game.alice, "Larry", "Lawyer");
    const [larry] = game.alice.employees;
    game.alice.personalOffers = [
      { ...larry, requestedContract: { weeklyPay: 40, numberOfWeeks: 3 }, isStaying },
    ];
    if (!isStaying) game.alice.employees = [];
    const markup = drawPage(game, createElement(ProfessionalPage, { professionalId: id }));
    expect(readText(markup)).toContain("$40 a week, for 3 weeks");
    expect(markup.match(/>Accept</g)).toHaveLength(1);
  });
});

describe("loan shark", () => {
  function drawLoan(weeksOverdue: number, paidBackThisWeek = 0, isNew = false): string {
    const game = createTestGame();
    game.alice.loan = { debt: 200, paidBackThisWeek, isNew, weeksOverdue };
    return readText(drawPage(game, createElement(LoanSharkPage)));
  }

  it("only lends while nothing is owed", () => {
    const text = readText(drawPage(createTestGame(), createElement(LoanSharkPage)));
    expect(text).toContain("$500 limit 10% weekly $50 minimum");
    expect(text).toContain("Borrow $100");
    expect(text).not.toContain("Pay back");
  });

  it("gets angrier with every missed payment, until this week is paid", () => {
    expect(drawLoan(0)).toContain("Enjoying the breathing room?");
    expect(drawLoan(1)).toContain("Where’s yours?");
    expect(drawLoan(2)).toContain("Now your fighters pay.");
    expect(drawLoan(1, 50)).toContain("That’s this week covered.");
  });

  it("asks for the payment first, and never in the first week", () => {
    expect(drawLoan(0)).toContain("You owe $200 $50 due $300 credit left");
    expect(drawLoan(0)).toContain("Pay back $50");
    expect(drawLoan(0, 0, true)).toContain(
      "Nothing to pay this week. When it ends, I add $20 interest.",
    );
  });
});

describe("lawsuits", () => {
  it("says when a trial is, and offers to add new evidence to your own lawsuit", () => {
    const game = createTestGame();
    const { gameState, alice, bob } = game;
    giveEvidenceForTest(alice, bob);
    giveEvidenceForTest(alice, bob);
    const evidence = alice.evidence.splice(0, 1);
    gameState.lawsuits = [
      { id: "own", prosecutorId: alice.id, accusedId: bob.id, trialWeek: 4, evidence },
      { id: "his", prosecutorId: bob.id, accusedId: alice.id, trialWeek: 3, evidence },
    ];
    const text = readText(drawPage(game, createElement(EvidencePage)));
    expect(text).toContain("Bob is suing you. The trial is at the end of week 3.");
    expect(text).toContain("Your lawsuit goes to trial at the end of week 4.");
    expect(text.match(/Add to the lawsuit/g)).toHaveLength(1);
  });
});

# Our Promise to Players

What Gambit may know about its players, what it owes them for it, and how both change as the game goes
from a private test to a product on sale. Players read the short version at `/our-promise`
(`src/client/ui/our-promise/our-promise.tsx`). A change here that a player would care about changes that
page in the same change.

This is the project's own standard. It is not legal advice, and the points marked **Legal check** need a
lawyer before the game is public.

## The oath

People lend the game their attention and some knowledge of themselves, and cannot see what is done with
either. So the game is their trustee:

1. **Care.** Use what we know to make the game better for that player, never against them.
2. **Honesty.** Say what is kept, in words a tired person understands, before it matters.
3. **Restraint.** Keep what answers a question we have. Wanting to know everything is not a question.
4. **Freedom.** Saying no never makes the game worse. Leaving is as easy as joining.
5. **Safety.** Guard what we hold as if it were our own. If it leaks, tell the people it is about.
6. **Answerability.** The owner answers for this promise, whoever or whatever wrote the code.

## What is never done, at any stage

- Selling or sharing what is known about a player, or advertising to them with it.
- Recording what somebody types, says or shows: chat, names of others, camera or microphone.
- Learning what somebody does outside Gambit. Looking away is noted only as how long.
- Using what is known to keep somebody playing when they want to stop, or to find who can be pushed
  into paying.
- Asking for a permission before the player wants the thing that needs it.
- Showing one named person's history to anybody else.

## What is recorded

The aim is to see as much of how people use Gambit as helps, so that each player can be met as who they
are, and so that averages show what works. That is a great deal, and it all happens inside the game:

| What                                                                 | Why                                         | Kept                 |
| -------------------------------------------------------------------- | ------------------------------------------- | -------------------- |
| Name, manager, games finished and won                                | To know a player again and meet their level | Until they delete it |
| Device description, language, last IP address, key fingerprint       | To know them without a password             | Until they delete it |
| Passkeys: public half, authenticator model, synced or not, last use  | To know them, and to fix sign-in faults     | Until they delete it |
| Each visit: phone or computer, invited or not, which opening line    | To compare ways in                          | 180 days             |
| Each step: screens reached, bets, orders, answers, when and how long | To see where the game confuses or bores     | 180 days             |
| How long they looked away                                            | To see when attention is lost               | 180 days             |

`shared-types/player-journey/journey-steps.ts` is the full list of steps. The server refuses any other.

## Asking for consent

Set by the owner on 1 January 2027, after meeting a sign-up form that asked for a name, an address, a
password and three ticks before it had given anything.

- **One thing at a time**, at the moment it makes sense in the flow of the game. Never a wall of boxes.
- **The least consent that does the job.** If something works without asking, do not ask. If the law
  needs a yes, ask in one sentence, and say what it gives the player.
- **A no is an answer.** The thing stays available where it was, and the game does not bring it up again.
- **How firmly to ask depends on the player.** Never during a fight or a decision. Quietly while they
  wait. Plainly when they reach for the thing that needs it.

### What information is worth asking for

Ordered by what it is worth against what it costs the player. Before the game collects anything new, it
gets a line here.

| Information                         | Worth to the game                         | Cost to the player               | When                                 | Now       |
| ----------------------------------- | ----------------------------------------- | -------------------------------- | ------------------------------------ | --------- |
| Steps, bets, orders, how long       | High: shows what confuses and what works  | None to give; a promise to keep  | Always, unless they say no           | Kept      |
| Name and manager                    | High: others see who they are             | One word                         | To sit down with others              | Kept      |
| Phone or computer, language         | Medium: the right layout, later the words | None                             | On arrival                           | Kept      |
| Looking away, and for how long      | Medium: shows when attention is lost      | None to give; can feel watched   | On arrival, unless they say no       | Kept      |
| IP address                          | Medium: helps know a player again         | None to give; can feel watched   | On arrival                           | Kept      |
| Who invited whom                    | High: friends bring friends               | None                             | When a link is followed              | Kept      |
| Passkey                             | High: nobody loses their profile          | One touch                        | Offered while they wait              | Offered   |
| Installed app                       | Medium: a tap away                        | A few taps                       | Offered while they wait              | Offered   |
| Notifications                       | Medium: "your game is starting"           | One permission                   | When they wait for a friend's game   | Not asked |
| Seeing, hearing and motion settings | High for those who need them              | None: the device says some of it | Followed on arrival, and in settings | In part   |
| Proof of being an adult             | Only if a law or a shop requires it       | A check with a provider          | Not decided                          | Not asked |
| Email address                       | Low while passkeys work                   | Typing, and worry about spam     | Only to recover a profile, if ever   | Not asked |
| Microphone, camera                  | Only for talking to each other            | High                             | When they start talking              | Not asked |
| Date of birth, real name, place     | Low: the proof above answers it better    | High                             | Never                                | Not asked |

## Who it is for

Gambit is a game for adults: gambling, crime and violence are what it is about, and no
mode leaves them all out. During the private test only adults are invited. How an age limit is set and applied
has to be settled before anybody with the link can play. **Legal check**

A version for children is an idea for later, not part of the plan: see [Kids mode](Game%20Modes%20&%20Monetisation.md#kids-mode-a-future-idea).

## What a player can do, by themselves

- Play without agreeing to anything but the rules of the game.
- Stop the recording of how they play, with one switch.
- Delete everything. A saved profile asks for its passkey, so that nobody else can.

Both are behind your name at the top of the screen, under "Your privacy". Backups of the database may hold deleted records
until the backups are replaced. They are used only for repair.

## The stages

Each stage keeps everything the one before it required.

|                       | 1. Private test (now)                                | 2. Public test                                           | 3. On sale                                 |
| --------------------- | ---------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------ |
| **Who**               | Friends, invited by the owner                        | Anybody with the link                                    | Anybody, and some pay                      |
| **Recording**         | On, said on the front door, with a switch to stop it | Asked first where the law wants consent. **Legal check** | The same, and looked at again each year    |
| **Seeing reports**    | Averages only, at an address that is not advertised  | Behind a sign-in                                         | The same, with a record of who looked      |
| **Seeing one player** | The owner, in a lab their passkey opens              | Only to fix a fault, and noted                           | On the player's request, and noted         |
| **Being asked**       | Delete by themselves                                 | Also a copy of what is held, and an address to write to  | Answered within the time the law sets      |
| **If it leaks**       | The owner tells everybody affected                   | A written plan, rehearsed once. **Legal check**          | The same, and the regulator where required |
| **Changes**           | Told in person                                       | Shown in the game before they apply                      | The same                                   |
| **Children**          | Not invited. Adults only                             | An age limit is set and applied. **Legal check**         | The same                                   |

The lab is `/player-connections-lab`: who is connected, and each player's name, devices, IP addresses
and passkeys, to check that people are recognised correctly and to spot one person with two records. It
changes nothing. Online it opens only to a passkey of an admin
(`src/server/player-accounts/admin-players.ts`), who is the owner.

A stage begins only when its whole column is true. Stage 2 is not ready: reports have no sign-in, nobody
can ask for a copy, and there is no address to write to.

### To settle before stage 2

Checked by search on 2 January 2027, from summaries rather than the official texts. A lawyer has to
confirm each before it is relied on.

- **Gambling.** Gambit has made-up money and no way to cash it in, but betting is what it is about.
  Australia's classification rules rate
  [simulated gambling](https://www.classification.gov.au/classification-ratings/new-classifications-for-gambling-content-video-games)
  R 18+, and its
  [online safety codes](https://www.esafety.gov.au/sites/default/files/2026-09/Online-Safety-Codes-and-Standards-Regulatory-Guidance-September2026.pdf),
  in force since March 2026, ask such a service to check age and do not accept a player's own word.
  Either check ages through a provider, keep the game invited, or take the betting out. **Legal check**
- **Consent to record.** In the European Union, noting how somebody plays needs a yes first. Before
  anybody there is invited, the switch has to start off. **Legal check**
- **Children.** The game is not for them, but a phone gets handed around. What may be recorded about a
  child, and how they may be persuaded, is limited by law. **Legal check**
- **Which laws apply** follows where the players are, not where the server is.

## Comparing ways of doing things

Showing different people different versions is allowed, when:

- every version is honest and one we would be content to give to everybody;
- it compares how well something is explained or enjoyed, not how far somebody can be pushed;
- the loser is removed once the answer is clear.

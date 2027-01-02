# Public Release Design

What Gambit must be before anybody with the link can play it: for adults only, lawful, hard to cheat
and hard to tamper with. **Proposed on 2 January 2027. Nothing here is built unless it says so.**

**Built on 2 January 2027:** online, the game is shut to new players, by `isOpenToNewPlayers` in
`src/server/server.ts`. Only somebody already known on the device, or with a passkey, gets in or may use
it as a game display. When the server cannot tell, nobody gets in. The developer labs' own addresses are
still open to anybody.

No design can promise that nothing unlawful ever happens. This one aims for two things: every rule has
a named check, and anything that cannot be checked **fails closed**, so the game stays shut.

It is not legal advice. The rules below were read from search summaries, not the official texts, so a
lawyer confirms each before release.

## The four decisions everything follows from

1. **Australia only at first.** Each further country brings its own age, gambling, privacy and safety
   law. Others are added one at a time, after the same work.
2. **Nothing that bets, fights or chats is shown before an age check.**
3. **Made-up money stays worthless.** It is never sold, won as a prize, traded, gifted or turned into
   anything of value.
4. **No typed chat at launch.** Players send ready-made phrases. Free text brings moderation and
   reporting duties that one person cannot meet around the clock.

## The journey

### First visit, about a minute

| Step | The player sees                                                  | What the game learns            |
| ---- | ---------------------------------------------------------------- | ------------------------------- |
| 1    | What Gambit is, "Adults only", who invited them. No gameplay     | Country, from the IP address    |
| 2    | One screen: the terms, what is kept, and a play-notes switch     | Their yes, and which version    |
| 3    | "Show you're an adult": a selfie estimate, or ID if it is unsure | Only "over 18", when and by who |
| 4    | "Keep this as yours": one touch makes a passkey                  | A public key                    |
| 5    | "What do they call you?", then the tutorial or the friend's game | A name                          |

- The age check is done by an accredited provider. Gambit never receives the picture or the document.
- The selfie estimate passes only somebody it puts well over 18 (the provider's recommended margin,
  around 25). Anybody close shows ID instead.
- The invite is held through every step, so they still land beside their friend.
- Somebody who does not pass sees a plain goodbye and a way to try with ID. No profile is made.

### Coming back

One touch of the passkey, then straight to their game or lobby. Nothing else is asked until the terms
change or the age check is due to be repeated.

A saved name on an unlocked device is **no longer enough to get in**. This replaces the trusted device:
otherwise a child handed the phone plays as the adult who was checked.

### Other ways in

| Who                 | Journey                                                                          |
| ------------------- | -------------------------------------------------------------------------------- |
| New device          | Their passkey, from the phone or password keeper. No second age check            |
| Every passkey lost  | A new age check and a new profile. The old one is not handed over on a guess     |
| Shared device       | Each person has their own profile and passkey                                    |
| Game display        | Shows a code; an adult in the lobby scans it. A display can no longer just watch |
| Outside Australia   | Told it is not open there yet                                                    |
| Leaving             | Delete everything, or download a copy, from the profile                          |
| Reporting something | A button on every player and game, and a contact address that needs no account   |
| Taking a break      | Sets a pause that the game holds them to                                         |
| Admin               | A passkey every time, and every look at a player is logged                       |

### Catering to the player

Learn from what they do in the game: where to start them, Simple or Advanced, which hints to stop
showing. Follow the device's motion, contrast and text size settings. Everything learned can be seen,
reset and switched off. It is never used to keep somebody playing, to set odds for them, or to sell.

## The rules and their checks

| Rule                                                                                                                                                                   | What Gambit does                                                                       | Check before release                    | Now                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------ |
| [Simulated gambling is R 18+](https://www.classification.gov.au/classification-ratings/new-classifications-for-gambling-content-video-games)                           | Gets the game classified R 18+, or written advice that it need not be                  | Certificate or advice on file           | Not done                       |
| [Age-restricted material codes](https://www.esafety.gov.au/industry/codes/register-online-industry-codes-standards): age assurance, not self-declaration               | Steps 1 and 3 above                                                                    | No gameplay reachable unchecked, tested | 18+ notice only                |
| eSafety codes and standard for games where people communicate: terms, reporting, complaints                                                                            | Ready-made phrases, name filter, report and block, terms enforced, a complaints record | Lawyer names the category Gambit is in  | Open typed chat, none of these |
| [Interactive Gambling Act](https://www.legislation.gov.au/C2004A00851/latest): no real-money or valuable-prize gambling                                                | Decision 3. Paying for a mode is allowed only after advice                             | No way to buy or cash out, tested       | Nothing sold                   |
| [Privacy](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/age-assurance-technologies-and-privacy-obligations) | Follows the Australian Privacy Principles even if small enough to be exempt            | Privacy impact assessment written       | Promise and deletion built     |
| Consumer law: claims are true                                                                                                                                          | The privacy page says only what tests show                                             | Page checked against the code           | Checked by hand                |
| Disability discrimination                                                                                                                                              | WCAG 2.2 AA, including an age check that works without a camera                        | Audit with a screen reader and keyboard | Not audited                    |
| Copyright and licences                                                                                                                                                 | Owns or may use every picture, model, sound and font                                   | A list with each source                 | Not listed                     |
| Somebody to answer for it                                                                                                                                              | A company or insurance, a contact address, terms of use                                | Published                               | None                           |

The [Children's Online Privacy Code](https://www.allens.com.au/insights-news/insights/2026/12/the-childrens-online-privacy-code-is-here-what-it-means-for-online-services/)
starts in December 2027. A small adults-only game is probably outside it; it matters for the under-18
mode. European and British law stay out of reach only while the game is not offered there.

## Keeping the project incorruptible

| Weakness found on 2 January 2027                                              | Fix                                                                | Where                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------- |
| `main` is unprotected, and any push goes live without waiting for tests       | Protect `main`; deploy only after checks pass and the owner agrees | This, and App-Framework |
| The deploy logs in to the server as `root`, with a key a moving workflow uses | A user per app with only what it needs; pin the workflow version   | App-Framework           |
| The public repository shows how everything works                              | Fine if no secret is in it: add secret scanning to keep it so      | GitHub                  |
| Developer labs are open to anybody, and show fights and betting               | Admin only in production                                           | This                    |
| Fights and draws use `Math.random`, which is guessable in principle           | The system's secure random source                                  | This                    |
| No tested restore of backups, no written plan for a leak                      | Restore one; write and rehearse the plan                           | App-Framework           |
| No limit on how fast one connection may send                                  | Limits on names, phrases, games and sign-in tries                  | This                    |

## Release gate

The public site stays closed until every box is ticked, by a setting that defaults to closed. Each box
records who checked it and when.

- [ ] A lawyer has confirmed the rules table, and the classification question is answered
- [ ] Age provider chosen, contracted and tested, including its failure: the game stays shut
- [ ] Country limit, passkey entry, paired displays and ready-made phrases built
- [ ] Reporting, complaints, terms, contact address and deletion with download
- [ ] Every weakness above fixed
- [ ] An outside security test, and its findings fixed

## An under-18 mode, later

A separate game built from the same parts, not this one with things hidden. It aims to pass as **PG or
lower with room to spare**: no betting of any kind, no drugs, murder or threats, no blood, no typed or
free chat, no play notes, and an adult's permission before anything is kept. It gets its own
classification, privacy review and release gate. See
[Kids mode](Game%20Modes%20&%20Monetisation.md#kids-mode-a-future-idea).

## What is not yet known

- Whether a free game on its own website needs classification, and how to get it for one.
- Which category Gambit falls in under the eSafety codes, with and without chat.
- Which age providers will take on a project this size, and what they charge.

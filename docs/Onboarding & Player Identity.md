# Onboarding & Player Identity

**Built:** player records, saving a profile with a passkey, and the save icon (1 January 2027).
**Not built:** telling new from experienced players, the lobby redesign and likely matches.

## Goals

- A new player sees one clear step at a time, with everything else put aside.
- An experienced player gets straight to playing.
- The game recognises a returning player, on the same phone or another one.
- Getting in stays as quick as it is now: a name and nothing else. Saving a profile is offered on the
  side, only while the player is waiting, and never gets in the way.

## Who the player is to the game

| Kind        | Meaning                                   | What they see                          |
| ----------- | ----------------------------------------- | -------------------------------------- |
| Unknown     | No record matches them                    | The name box, then the steps           |
| New         | Has a record, but has not finished a game | The steps, starting where they stopped |
| Experienced | Has finished a game, or skipped the steps | Everything, straight away              |

## What a web app can and cannot learn

| Wanted                     | Possible?                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| Phone's unique ID (IMEI)   | No. No permission a web app can ask for gives it.                                        |
| The player's phone number  | No, not without the player typing it in and the game paying to send them a code.         |
| Phone model                | Android: usually. iPhone: only that it is an iPhone.                                     |
| IP address and rough place | Yes, but weak: mobile carriers share addresses, and friends in one room share one Wi-Fi. |
| Camera, microphone, place  | Each needs permission, and none says who somebody is.                                    |
| Vibration                  | Android only, and needs no permission.                                                   |
| A key kept in the browser  | Yes, and the game does this now. Lost when the player clears it or changes phone.        |
| Passkey                    | Yes. One tap and Face ID or a fingerprint; no typing, no password, no account to create. |

Two things can make the same phone look like a stranger: Safari may clear what a site has kept after
seven days without a visit, and on an iPhone the installed app keeps its own storage, apart from
Safari's.

## Recognising a player

A **passkey** is the proposed way to save a profile. It is the one permission prompt that does the
job: the phone asks the player to confirm with their face or finger, and the passkey then follows
them to their other devices through Apple's or Google's password keeping. Google, Apple, Facebook or
Microsoft sign-in can be added later for anybody a passkey does not suit. Each of those needs setting
up with the company and hands the game personal details it then has to look after.

In order of trust:

1. The key the browser keeps. Certain.
2. A passkey. Certain.
3. A likely match: a similar name (ignoring capitals, spaces and emoji) together with the same
   phone model, language, time zone or address. **A hint only.**

A likely match must never hand over a profile by itself. Friends playing in one room share an address,
and often own the same phone, so typing a friend's name would take their profile. A likely match is
only used to suggest "Played before? Bring your profile back", which the player then proves with their
passkey.

## Where the offer appears

A small icon at the side, never a pop-up: in the lobby and the waiting room, in manager options, on
fight day and on the results. It opens only when pressed, and goes once the profile is saved. A later
refinement is to hold it back during a fight the player has bet on.

## The lobby

For a new player, one step to a screen:

1. **Name**, as now.
2. **Your manager**: the face they were dealt, large, with "Keep" and "Change".
3. **Play**: join a friend's game, or start one.
4. **Waiting room**: who is in, and Start or "Waiting for the host". Chat and the list of everybody
   online are closed until asked for.

For an experienced player, one screen with the games and "Create Game" first, and the manager, the
guide and the chat behind small buttons.

## What is kept

PostgreSQL through Prisma, from App-Framework's database module. For each player: their name and
manager, the fingerprint of each browser that is theirs, the public half of their passkeys, when they
were first and last seen, and the last IP address, device description and language. The IP address is
kept as it is. This is personal data: the save dialog says what is kept, and a way to have it deleted
is still to be built.

A passkey works only on the web address it was made on (`gambit-remake.clain.au`). Moving the game to
another address would lose them all.

## Order of building

1. Player records and passkeys. Built.
2. Count finished games, and redesign the lobby, from pictures of the screens agreed first.
3. Likely matches.

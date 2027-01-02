# Onboarding & Player Identity

**Built:** player records, many devices to a person and many people to a device, saving a profile with a
passkey, joining a second device, and the player's name in the bar at the top (1 January 2027).
**Also built:** telling new from experienced players, the ways in, and deleting a profile. See
[Player Journey](Player%20Journey.md).
**Not built:** the lobby redesign.

## Direction

The path from an invite to understanding the game is in [Player Journey](Player%20Journey.md).

Set by the owner on 1 January 2027. The player's experience comes first: getting to what they want to
be doing should feel like a story or a ride, not a setup. Every player gets the first-class treatment.

**What we give and what we need are kept apart.** The game never asks for something because the system
would like to have it. It asks at the moment the player wants the thing that needs it, and everything
works without it until then.

| The player wants to          | The game needs                  | Asked                        |
| ---------------------------- | ------------------------------- | ---------------------------- |
| Play, or rejoin after a drop | A name and the key in a browser | The name only                |
| Keep who they are            | A passkey                       | Offered while they wait      |
| Have it a tap away           | The installed app               | Offered while they wait      |
| Use voice or video           | Microphone or camera            | When they first use it       |
| Find friends                 | A friends list                  | When they first add somebody |

No feature that needs a date of birth or a second sign-in factor exists yet; each is asked for only by
the feature that needs it.

### Who arrives

| Arriving as                  | What they are after    | What they get first                    |
| ---------------------------- | ---------------------- | -------------------------------------- |
| A friend standing beside you | To join in, now        | Your lobby, after a name               |
| A friend sent a link         | To see what this is    | Who invited them, then the same        |
| A returning player           | To get back to it      | Straight in, their game or their lobby |
| Several people on one device | To be themselves       | "Who's playing?"                       |
| Somebody with no invitation  | To find out what it is | A look at the game before any question |

### The journey for each kind of player

Set on 2 January 2027 from a review of security and the law, which the owner asked to have the last
word. Nobody types a password, email address or date of birth.

| Who                                | What they do                   | What proves it is them               | What they can change             |
| ---------------------------------- | ------------------------------ | ------------------------------------ | -------------------------------- |
| New                                | Reads the 18+ line, gives name | Nothing yet: this browser's key      | Everything about this new record |
| Back on the same device, not saved | Taps their name                | This browser's key                   | The same, including delete       |
| Back on a trusted device, saved    | Taps their name                | This browser's key                   | Manager, volume, mode            |
| The same, changing their security  | Touches their passkey          | Face, fingerprint or device PIN      | Passkeys, stored data, delete    |
| Saved, on a new device             | "Is that you?", or signs in    | A passkey, which may be on a phone   | As above                         |
| Not saved, on a new device         | Answers yes on the old device  | The old device and a four-digit code | Joined into the older record     |
| Several people on one device       | Picks a name                   | Nothing: they trust each other       | Saved profiles keep their locks  |
| Says no to "Is that you?"          | Plays under the same name      | Nothing: a separate record           | Their own record only            |
| Game display                       | Chooses a game to watch        | Nothing: it has no profile           | Nothing                          |
| Admin                              | As a saved player              | A passkey for the connections lab    | The lab only reads               |
| Under 18                           | Must not play                  | Nothing stops them yet: see below    | Their guardian may ask to delete |

### Before the game is opened to anybody with the link

Betting with made-up money is likely "simulated gambling", which Australia restricts to adults, and
its online safety codes do not accept somebody saying their own age as a check. The 18+ line on the
front door is honest, but does not meet that. **Legal check**, and until then the game is for invited
adults. See [Our Promise to Players](Our%20Promise%20to%20Players.md).

### Accounts as a Framework module

Other applications need accounts too, so they belong in App-Framework as their own module beside
`database`, which it uses. An application can have a database without accounts.

- **Accounts module:** who somebody is, their devices and passkeys, joining devices, what they have
  agreed to, and deleting it all.
- **Gambit:** what it knows of them as a player: games played, skill, reaction time, being away from
  the game, trust, what they have unlocked.

## Goals

- A new player sees one clear step at a time, with everything else put aside.
- An experienced player gets straight to playing.
- The game recognises a returning player, on the same phone or another one.
- Getting in stays as quick as it is now: a name and nothing else. Saving a profile is offered on the
  side, only while the player is waiting, and never gets in the way.

## Who the player is to the game

| Kind        | Meaning                                  | What they see                       |
| ----------- | ---------------------------------------- | ----------------------------------- |
| Unknown     | No record matches them                   | The introduction, then the name box |
| New         | Has a name, but was never introduced     | The introduction, then the lobby    |
| Experienced | Has finished a game, or the introduction | Everything, straight away           |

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

One person has one profile, on any number of devices. One device can hold any number of people, told
apart by name, ignoring capitals, spaces, accents and emoji. Nobody has to sign up or answer anything
before playing.

1. **The device** is known by a key its browser keeps. With one person on it, they go straight in. With
   more, the front door asks "Who's playing?". Reconnecting to a running game asks nothing.
2. **A new name** on a device is a new person. So somebody who types a different name starts afresh.
3. **A passkey** proves who somebody is on a device that does not know them. It cannot be checked
   without a touch, so it is offered, not tried first: by the "I saved my profile" button, and in the
   name box on phones that suggest passkeys there.
4. **A name somebody has saved**, given on a device that does not know it, is asked about at once:
   "Frank, is that you?" Yes is proved with a passkey. No makes them an anonymous player of the same
   name with a record of their own, kept against this device's key and network. This device is not asked
   about that name again, and they can still save their profile. Several people may share a name.
5. **A likely match** is the same name seen on the same network, by somebody longer known who has no
   passkey (with one, step 4 covers it, and a yes without a touch could be talked out of them). The newcomer
   is asked, behind their name in the bar, "Played as Frank before?". The other device then shows "Is this
   you?" with the same four-digit code. Only a yes there joins the two, and the newcomer's record is
   folded into the older one. A no is remembered, and they are not asked again.

A name nobody saved with a passkey is not asked about at the front door, as there would be no way to
prove a yes. The likely match covers it.

A guess never hands over a profile by itself: friends in one room share a network, and may share a
name. Rough location from the IP address, and the phone's own location, are not used: the first needs a
lookup service, and the second a permission prompt.

### One person, one place at a time

A player plays on one page at a time, whichever device or tab it is in. Opening Gambit somewhere else
moves them there, with their game, and the page before says "You’re playing somewhere else" and lets go.
"Play here" moves them back. A page that was left never takes them back by itself, such as when a phone
wakes up. A game display is not a player, so it is not affected.

### Seeing who is who

Behind “User profile & settings”, a player sees their own passkeys, which one lets them in now, their
profile ID and this device's ID, and adds passkeys: on this device, on a phone by scanning a code, or
on a security key.

A device that has one of their passkeys is trusted: it shows all of that without asking. Whoever holds
the device, or picks that name on it, can therefore read the profile. Every change to it (adding or
deleting a passkey, deleting data) still asks for a passkey. A device without one only plays until it
is shown one. Two phones signed in to one password keeper share one
passkey. A text message is not a passkey and is not offered: it needs a paid sending service and the
player's phone number. A passkey can be deleted as long as another is left.

An admin profile (`player-accounts/admin-players.ts`) has two extra locks: another passkey can be added
only after showing one it has, and no newcomer is asked whether they are that admin.

A passkey shown anywhere counts for the connections lab too, for 30 minutes, so an admin is not asked
twice. It counts only on the browser it was shown on, and stops at once if somebody else plays there, the
browser is forgotten, or that passkey is deleted. Being on a remembered browser is never enough.

The other labs, behind the Dev button, open to any player known on the browser. The server does not send
them to anybody else.

The owner's lab, `/player-connections-lab`, which only an admin's passkey opens, lists every player in a table to sort and filter, and
scores pairs of records that might be one person (`player-accounts/find-merge-candidates.ts`, which
holds the numbers the lab shows). The score only points them out. It never joins anything.

### Passkeys and remembered browsers

The profile lists the two kinds of thing that let somebody in, apart, each with a picture:

|                        | What it can do                                  | How it is told apart                                                                                              | Taken away by |
| ---------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------- |
| **Passkey**            | Opens the profile and changes it                | Where it is kept, whether it is copied, when and from where it was added and last used, and the name they give it | Delete        |
| **Remembered browser** | Plays as them, and changes nothing that matters | Kind of device, browser, last played                                                                              | Forget        |

- Only what the authenticator or browser said is shown. What is not known says so: a browser does not
  tell a Motorola from a Samsung, so the player names them. "Which is which?" lights up the one they use.
- A forgotten browser is a stranger from then on, and any page open on it is closed. This holds even for
  the first device, whose ID is also the profile's. A passkey kept on it still works until it is deleted.
- Naming, deleting and forgetting each take a passkey.

### One person, several passkeys

A phone and a computer are two devices of one person, never two people. Any of their passkeys gets them
in: the phone's own, the phone's used from a computer by scanning a code, Windows Hello, or a security
key. Once signed in on a second device they can add a passkey there, for the same profile. Somebody who
saved a profile on each before knowing this can join the two, by showing both passkeys, if the names
are the same.

A passkey belongs in its owner's password keeper, so the dialog says not to save one on a borrowed
phone.

## Where the offer appears

Behind “User profile & settings”, in the bar at the top of every screen, never a pop-up. It opens only when
pressed, shows a dot when there is something to answer, and glints now and then while a profile is not
saved, but never during a fight or a film. The app and the player's privacy choices are behind it too,
and their settings: their manager, the volume, and the mode (Advanced or Simple) their games start in.
The volume and mode are kept on the device.

Under the button's words, beside their name, is the player's level of access:

| Level     | Who                                                  |
| --------- | ---------------------------------------------------- |
| Anonymous | Has not saved a profile. Only this device knows them |
| Standard  | Has saved a profile with a passkey                   |
| Admin     | The owner. Can open the player connections lab       |

A premium level does not exist yet, and is not shown until it does something. There is no child level:
Gambit is not a children's game. [Kids mode](Game%20Modes%20&%20Monetisation.md#kids-mode-a-future-idea) is an idea for later.

## The lobby

For a new player, one step to a screen:

1. **Name**, as now.
2. **Your manager**: the face they were dealt, large, with "Keep" and "Change".
3. **Play**: join a friend's game, or start one.
4. **Waiting room**: who is in, and Start or "Waiting for the host". Chat and the list of everybody
   online are closed until asked for.

For an experienced player, one screen with the games and "Create Game" first, and the manager and the chat
behind small buttons. The guide, Back and the profile have moved to the bar at the top.

## What is kept

PostgreSQL through Prisma, from App-Framework's database module. For each player: their name and
manager, the public half of their passkeys, and when they were first and last seen. For each device
they have used: the fingerprint of its browser's key, and its last IP address, description and
language. The IP address is
kept as it is. How they play is kept for 180 days. All of it is personal data: see
[Our Promise to Players](Our%20Promise%20to%20Players.md). They can delete it themselves.

A passkey works only on the web address it was made on (`gambit-remake.clain.au`). Moving the game to
another address would lose them all.

## Order of building

1. Player records and passkeys. Built.
2. Devices and likely matches. Built.
3. Count finished games, and introduce new players. Built.
4. Redesign the lobby, from pictures of the screens agreed first.

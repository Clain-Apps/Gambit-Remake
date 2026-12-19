# 8. Server and Multiplayer

Sources: `server.ts`, `game-host/`, `game-components/player.ts`, `game-components/connection-manager.ts`, `game.ts`.

## Lobby events (client to server)

| Event                                   | Purpose                                     |
| --------------------------------------- | ------------------------------------------- |
| `connectToHost` `{name, id}`            | Enter the lobby. A duplicate id is rejected |
| `create`, `cancel`, `start`             | Manage a game you created                   |
| `join`, `leave`, `readyToStart`         | Take part in a game being created           |
| `reJoin`                                | Return to an active game                    |
| `submitGlobalChat`                      | Lobby chat                                  |
| `testConnection`, `reset`, `disconnect` | Housekeeping                                |

- Game ids are random 6-digit numbers.
- Ready flags are shown, but the creator can start without them.
- Clients named exactly `Game Display` become displays, not players. There can be several.

## In-game events (client to server)

| Event                         | Purpose                                                  |
| ----------------------------- | -------------------------------------------------------- |
| `toggleReady`                 | Finished Turn                                            |
| `betOnFighter`                | Set or clear the bet                                     |
| `borrowMoney`, `payBackMoney` | Loan shark                                               |
| `abilityConfirmed`            | Use an ability: `{name, source, target, additionalData}` |
| `toggleDropPlayer`            | Vote to drop a disconnected player                       |

`additionalData` is the chosen evidence for a prosecution, or the offered contract. The server trusts all of it.

## Updates (server to client)

| Event                              | Sent                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `To Client From Server - Lobby Ui` | To everyone, after every lobby event. Connected clients, games being created, active games, chat       |
| `To Client From Server - Game Ui`  | To each player and display, on any change, every second in Manager Options, and every 60 ms in a fight |

**Game Ui** always contains the full state:

| Field                                                      | Contents                                                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `weekStage`                                                | Current stage                                                                                                      |
| `playerManagerUIState`                                     | For managers: own info, time left, job seekers, this week's fighters, queued abilities, others' ready state        |
| `displayManagerUIState`                                    | For displays: public version of the above, including bets                                                          |
| `fightUIState`                                             | Countdown, time left, result, every fighter's position, pose, spirit, energy and sounds, bets, known fighter stats |
| `preFightNewsUIState`                                      | Current news item                                                                                                  |
| `finalTournamentBoard`, `enoughFightersForFinalTournament` | Tournament                                                                                                         |
| `selectedVideo`                                            | Video to play                                                                                                      |
| `gameFinishedData`                                         | Post-game results                                                                                                  |
| `disconnectedPlayerVotes`, `hasGameDisplay`                | Connection state                                                                                                   |

`delayedExecutionAbilities` holds the queued abilities of **all** managers and is sent to every manager, so a player could read rivals' hidden plans in the browser. The same goes for the hidden fighter effects described in file 7.

## Disconnecting

1. A player or display drops: the game pauses, and everyone sees a "disconnected player" modal.
2. Each remaining connected player can vote to drop them. The vote must be unanimous.
3. If dropped: employees return to the pool, fighters become free, and the manager and player are removed.
4. If they reconnect with the same id, their new socket replaces the old one.
5. The game resumes when nobody is missing.
6. If every player is disconnected, the game is deleted after 30 seconds.

Gaps:

- The news stage cannot pause.
- Pausing in the middle of a fight is unreliable.
- A display that reconnects is not handled, so the game stays paused.

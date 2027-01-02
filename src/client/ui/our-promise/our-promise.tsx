import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import styles from "./our-promise.module.scss";

// The promise as players read it. "Our Promise to Players.md" holds the project to it: whatever changes
// there changes here in the same change.
export function OurPromise() {
  return (
    <div className={styles.ourPromise}>
      <DevPageHeader title="Our promise" backTo="/" />
      <p className={styles.lead}>
        You lend Gambit some of your attention, and a little information. This is what we owe you
        for it.
      </p>
      <ul>
        <li>Gambit is for adults. Do not play if you are under 18.</li>
        <li>You can play without an account, and without giving us anything but a name.</li>
        <li>We ask for something only when you want what it makes possible.</li>
        <li>We never sell or share what we know about you, and there is no advertising.</li>
        <li>Saying no never makes the game worse for you.</li>
        <li>You can have everything about you deleted, at any moment, by yourself.</li>
        <li>Your face and fingerprint stay on your phone. We never receive them.</li>
      </ul>

      <h2>What we keep</h2>
      <dl>
        <dt>Your profile</dt>
        <dd>Your name, your manager, how many games you have finished and won.</dd>
        <dt>Your devices</dt>
        <dd>
          What kind of phone or computer, its language and its last IP address. They let us know you
          again without a password.
        </dd>
        <dt>Your passkeys</dt>
        <dd>
          The public half of each, what kind of thing made it, and when and on what it was last
          used.
        </dd>
        <dt>How you play</dt>
        <dd>
          Which screens you reach, the bets and orders you make, how long things take, and when you
          look away. Not what you write in the chat, or any other app. We delete it after 180 days.
        </dd>
      </dl>

      <h2>Why</h2>
      <p>
        To know you when you come back, and to see where the game is confusing or dull so that we
        can fix it. Reports are about groups of players, and name nobody.
      </p>
      <p>
        The person who runs Gambit can also see who is connected and each player’s profile, behind
        their passkey, to check that players are recognised correctly.
      </p>

      <h2>Your choices</h2>
      <p>
        At the top of the screen, press “User profile &amp; settings” and open “Saved data &amp;
        privacy”. There you can stop us noting how you play, or delete everything. A saved profile
        asks for your face or fingerprint first, so that nobody else can delete it.
      </p>
      <p>
        Deleted records can stay in our backups until those are replaced. We only use backups to
        repair the game.
      </p>

      <h2>Shared devices</h2>
      <p>
        A browser you have played on remembers you, so anybody using it can play as you. If it also
        holds your passkey, they can see your profile. They cannot add, rename or remove a passkey,
        or delete your profile, without your face, fingerprint or device PIN. Your profile lists
        every such browser, and can forget any of them.
      </p>

      <h2>Where we are now</h2>
      <p>
        Gambit is being tested among friends. Before it opens to the public, this promise gets
        stricter, never looser, and you will be told when it changes.
      </p>
    </div>
  );
}

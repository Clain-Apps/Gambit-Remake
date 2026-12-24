import localFont from "next/font/local";
import {
  Anton,
  Barlow,
  Barlow_Condensed,
  Caveat,
  Courier_Prime,
  Figtree,
  Tinos,
  Zilla_Slab,
} from "next/font/google";

// Gambit's voices, self-hosted by Next.js. Each sets a CSS variable that globals.css uses.
// Heavy condensed type for headlines and signs.
const headlineFont = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-headline",
});

// The plain voice of the interface, drawn from road signs and number plates.
const interfaceFont = Barlow({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-interface",
});

// A slab serif for printed paperwork, case files and signs.
const printFont = Zilla_Slab({
  weight: ["500", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-print",
});

// A typewriter for filed facts and figures.
const typewriterFont = Courier_Prime({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-typewriter",
});

// The Herald's own type.
const newspaperFont = Tinos({
  weight: "700",
  subsets: ["latin"],
  variable: "--font-newspaper",
});

// What somebody wrote with a pen.
const handwritingFont = Caveat({
  weight: "700",
  subsets: ["latin"],
  variable: "--font-handwriting",
});

// A clean, rounded sans serif for the lobby's buttons, players and chat.
const lobbyFont = Figtree({
  subsets: ["latin"],
  variable: "--font-lobby",
});

// The interface's voice, condensed for the shared screen, where it is read from across the room.
const displayBoardFont = Barlow_Condensed({
  weight: "600",
  subsets: ["latin"],
  variable: "--font-display-board",
  preload: false,
});

// The lit digits of the shared screen's clock. It has only digits and a colon.
const timerFont = localFont({
  src: "./game-display/timer.woff",
  variable: "--font-timer",
  preload: false,
});

export const gambitFontVariables = [
  headlineFont,
  interfaceFont,
  printFont,
  typewriterFont,
  newspaperFont,
  handwritingFont,
  lobbyFont,
  displayBoardFont,
  timerFont,
]
  .map(({ variable }) => variable)
  .join(" ");

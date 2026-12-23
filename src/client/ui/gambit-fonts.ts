import { Anton, Barlow, Caveat, Courier_Prime, Figtree, Tinos, Zilla_Slab } from "next/font/google";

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

export const gambitFontVariables = [
  headlineFont,
  interfaceFont,
  printFont,
  typewriterFont,
  newspaperFont,
  handwritingFont,
  lobbyFont,
]
  .map(({ variable }) => variable)
  .join(" ");

import { Anton, Courier_Prime, Figtree, Zilla_Slab } from "next/font/google";

// Gambit's voices, self-hosted by Next.js. Each sets a CSS variable that globals.css uses.
// Heavy condensed type for headlines and signs.
const headlineFont = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-headline",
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

// A clean, friendly sans serif for the lobby's buttons, players and chat.
const interfaceFont = Figtree({
  subsets: ["latin"],
  variable: "--font-interface",
});

export const gambitFontVariables = [headlineFont, printFont, typewriterFont, interfaceFont]
  .map(({ variable }) => variable)
  .join(" ");

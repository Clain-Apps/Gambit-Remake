import { Anton, Barlow, Courier_Prime, Zilla_Slab } from "next/font/google";

// Gambit's four voices, self-hosted by Next.js. Each sets a CSS variable that globals.css uses.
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

export const gambitFontVariables = [headlineFont, interfaceFont, printFont, typewriterFont]
  .map(({ variable }) => variable)
  .join(" ");

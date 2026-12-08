import { Inter, Playfair_Display, Poppins } from "next/font/google";
import localFont from "next/font/local";

/**
 * Typefaces for the Layout Fixer posters, matched to the reference styles.
 * Bundled with the app so every student's device renders the same widths.
 */

export const posterPoppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poster-poppins",
  display: "swap",
});

export const posterInter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poster-inter",
  display: "swap",
});

export const posterPlayfair = Playfair_Display({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["400", "500"],
  variable: "--font-poster-playfair",
  display: "swap",
});

// Satoshi (Indian Type Foundry, free via Fontshare)
export const posterSatoshi = localFont({
  src: [
    { path: "./satoshi/Satoshi-Regular.otf", weight: "400", style: "normal" },
    { path: "./satoshi/Satoshi-Italic.otf", weight: "400", style: "italic" },
    { path: "./satoshi/Satoshi-Medium.otf", weight: "500", style: "normal" },
    { path: "./satoshi/Satoshi-Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-poster-satoshi",
  display: "swap",
});

export const POSTER_FONT_VARIABLES = [
  posterPoppins.variable,
  posterInter.variable,
  posterPlayfair.variable,
  posterSatoshi.variable,
].join(" ");

import {
  Anton,
  Bebas_Neue,
  DM_Serif_Display,
  Exo_2,
  Inter,
  Lato,
  League_Spartan,
  Manrope,
  Merriweather,
  Montserrat,
  Nunito,
  Open_Sans,
  Oswald,
  Playfair_Display,
  Poppins,
  Raleway,
  Righteous,
  Roboto,
  Source_Sans_3,
  Work_Sans,
} from "next/font/google";
import type { PairingFontId } from "@/lib/game-engine/font-pairing";

/**
 * The 20 Google Fonts from the "10 best Google font pairings" chart, bundled with the app
 * (self-hosted by next/font, so the game also works offline after the build).
 * A font file only downloads once some text actually uses it.
 */

const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });
const oswald = Oswald({ subsets: ["latin"], display: "swap" });
const openSans = Open_Sans({ subsets: ["latin"], display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600", "800"], display: "swap" });
const inter = Inter({ subsets: ["latin"], display: "swap" });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400", display: "swap" });
const raleway = Raleway({ subsets: ["latin"], display: "swap" });
const anton = Anton({ subsets: ["latin"], weight: "400", display: "swap" });
const roboto = Roboto({ subsets: ["latin"], display: "swap" });
const leagueSpartan = League_Spartan({ subsets: ["latin"], display: "swap" });
const manrope = Manrope({ subsets: ["latin"], display: "swap" });
const righteous = Righteous({ subsets: ["latin"], weight: "400", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], display: "swap" });
const merriweather = Merriweather({ subsets: ["latin"], display: "swap" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], display: "swap" });
const exo2 = Exo_2({ subsets: ["latin"], display: "swap" });
const workSans = Work_Sans({ subsets: ["latin"], display: "swap" });

/** CSS font-family value for each font. */
export const PAIRING_FONT_FAMILY: Record<PairingFontId, string> = {
  "bebas-neue": bebas.style.fontFamily,
  montserrat: montserrat.style.fontFamily,
  "playfair-display": playfair.style.fontFamily,
  lato: lato.style.fontFamily,
  oswald: oswald.style.fontFamily,
  "open-sans": openSans.style.fontFamily,
  poppins: poppins.style.fontFamily,
  inter: inter.style.fontFamily,
  "dm-serif-display": dmSerif.style.fontFamily,
  raleway: raleway.style.fontFamily,
  anton: anton.style.fontFamily,
  roboto: roboto.style.fontFamily,
  "league-spartan": leagueSpartan.style.fontFamily,
  manrope: manrope.style.fontFamily,
  righteous: righteous.style.fontFamily,
  nunito: nunito.style.fontFamily,
  merriweather: merriweather.style.fontFamily,
  "source-sans-3": sourceSans.style.fontFamily,
  "exo-2": exo2.style.fontFamily,
  "work-sans": workSans.style.fontFamily,
};

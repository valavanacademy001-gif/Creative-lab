import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Creative Lab™ by Valavan Academy",
  description:
    "Train Your Brain. Unlock Your Creativity. An interactive gamified creative learning platform by Valavan Academy.",
  // PWA manifest/service worker are skipped in the GitHub Pages demo
  manifest: process.env.NEXT_PUBLIC_STATIC_DEMO === "1" ? undefined : "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Creative Lab™",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F5F5",
};

const THEME_INIT_SCRIPT = `
try {
  var t = localStorage.getItem('creative-lab-theme');
  var dark = t === 'dark';
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}

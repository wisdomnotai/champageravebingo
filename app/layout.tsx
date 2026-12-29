import type { Metadata, Viewport } from "next";
import { Baloo_2, Caveat } from "next/font/google";
import "./globals.css";

// Rounded, chunky game font. Same variable name as before, so every page picks it up.
const display = Baloo_2({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const hand = Caveat({
  subsets: ["latin"],
  variable: "--font-hand",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PingoGames | Party games to play live with your friends",
    template: "%s | PingoGames",
  },
  description:
    "Bingo, raffle draws, quiz battles and truth or dare. Open a room, send the link and play live with your friends from any phone. Free, no app, no sign-up.",
  applicationName: "PingoGames",
  openGraph: {
    title: "PingoGames | Pull up. Play loud. Win together.",
    description: "Open a room, send the link and let the games begin.",
    siteName: "PingoGames",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#170B3B",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${hand.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
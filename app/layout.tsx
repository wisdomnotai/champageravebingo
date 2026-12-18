import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Caveat } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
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
  themeColor: "#1B0E38",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${display.variable} ${hand.variable}`}>
      <body className="bg-[#1B0E38] antialiased">{children}</body>
    </html>
  );
}
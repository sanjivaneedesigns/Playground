import type { Metadata, Viewport } from "next";
import { Gloock, Hanken_Grotesk, Playfair_Display } from "next/font/google";
import "./globals.css";

const display = Gloock({ variable: "--font-gloock", weight: "400", subsets: ["latin"] });
const body = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });
const lettering = Playfair_Display({ variable: "--font-playfair", weight: "800", style: "italic", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sanjivanee Designs: websites that help you win clients",
  description:
    "I create websites that help you win clients. Easy to find on search and AI, memorable for visitors. Copy, design, build and launch.",
  // Remove when the site goes live.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f7f6df" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${lettering.variable}`}>
      <body>{children}</body>
    </html>
  );
}

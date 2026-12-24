import type { Metadata, Viewport } from "next";
import { Bebas_Neue, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const display = Bebas_Neue({ variable: "--font-bebas", weight: "400", subsets: ["latin"] });
const body = IBM_Plex_Sans({ variable: "--font-plex", weight: ["400", "600"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Sanjivanee Designs: websites that help you win clients", template: "%s | Sanjivanee Designs" },
  description:
    "I create websites that help you win clients. Easy to find on search and AI, memorable for visitors. Copy, design, build and launch.",
  // Remove when the site goes live.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1d1c1c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}

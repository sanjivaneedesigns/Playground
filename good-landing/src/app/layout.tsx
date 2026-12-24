import type { Metadata, Viewport } from "next";
import { Albert_Sans, Fraunces } from "next/font/google";
import "./globals.css";

const albert = Albert_Sans({ variable: "--font-albert", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sanjivanee Designs: websites that help you win clients",
  description:
    "I create websites that help you win clients. Easy to find on search and AI, memorable for visitors. Copy, design, build and launch.",
  // Remove when the site goes live.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ebe5d4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${albert.variable} ${fraunces.variable}`}>
      <body>{children}</body>
    </html>
  );
}

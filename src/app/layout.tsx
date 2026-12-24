import type { Metadata, Viewport } from "next";
import { Sometype_Mono } from "next/font/google";
import "./globals.css";

const mono = Sometype_Mono({ variable: "--font-sometype", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sanjivanee Designs: websites that help you win clients",
  description:
    "I create websites that help you win clients. Easy to find on search and AI, memorable for visitors. Copy, design, build and launch.",
  // Remove when the site goes live.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#fbfbf8" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={mono.variable}>
      <body>{children}</body>
    </html>
  );
}

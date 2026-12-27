import type { Metadata, Viewport } from "next";
import { Andika, Caprasimo } from "next/font/google";
import Landing from "@/components/landing/Landing";

// The front page's own two faces: Caprasimo for what is printed large, Andika, drawn for
// children learning to read, for everything else.
const caprasimo = Caprasimo({ variable: "--font-caprasimo", subsets: ["latin"], weight: "400" });
const andika = Andika({ variable: "--font-andika", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "StorySyncHQ — Read-along books, made again",
  description:
    "StorySync makes read-along books again: your pictures, your voice, a melody underneath and a sound when the page turns. It works in the browser.",
};

export const viewport: Viewport = {
  themeColor: "#f8c63a",
  // the page's drawing is measured in screen widths, so it stays clear of a notch as a whole
  viewportFit: "auto",
};

export default function Home() {
  return <Landing className={`${caprasimo.variable} ${andika.variable}`} />;
}

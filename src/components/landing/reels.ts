"use client";

import * as React from "react";
import { still } from "./library";
import { useLibraryItself } from "./LibraryPage";

/** A ref for a cassette that runs with the story: the hubs turn, and the tape winds from left to right. */
export function useReels() {
  const { deck } = useLibraryItself();
  return React.useCallback(
    (cassette: SVGSVGElement | null) => {
      if (!cassette) return;
      const { style } = cassette;
      return deck.on("tick", () => {
        const wound = deck.time / deck.total;
        if (!still()) style.setProperty("--spin", ((-deck.time * 140) % 360).toFixed(2));
        style.setProperty("--left", (0.72 - 0.4 * wound).toFixed(4));
        style.setProperty("--right", (0.32 + 0.4 * wound).toFixed(4));
      });
    },
    [deck],
  );
}

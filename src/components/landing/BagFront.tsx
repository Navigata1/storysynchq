"use client";

/** The pocket on the front of the bag: pack the demo tape for real, and see what each part weighs. */
import * as React from "react";
import Link from "next/link";
import { useStory } from "./LibraryPage";
import type { Unpacked } from "./unpack";

const weight = (n?: number) => (n === undefined ? "" : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

const CHECKED = "Packed, opened and checked just now, in this browser, by the same code the app uses.";

function verdict({ report }: Unpacked): string {
  const wrong = report.filter((line) => line.level === "FAIL").length;
  if (wrong) return `The app's checker found ${wrong} ${wrong > 1 ? "problems" : "problem"}.`;
  const notes = report.filter((line) => line.level === "WARN").map((line) => line.text);
  if (!notes.length) return `${CHECKED} Everything is there.`;
  // the demo is read by a computer, so nobody could give permission
  if (notes.every((text) => text.includes("voiceConsent is empty")))
    return `${CHECKED} Everything is there. The checker left one note: no person has said yes to their voice being used. That is right for this story, because a computer read it.`;
  return `${CHECKED} Everything is there. The checker left a note: ${notes.join("; ")}.`;
}

export function BagFront({ source }: { source: string }) {
  const { pages } = useStory();
  const [state, setState] = React.useState<"packed" | "opening" | "failed" | Unpacked>("packed");
  const weights = typeof state === "object" ? state.weights : undefined;

  const open = async () => {
    if (state === "opening") return;
    setState("opening");
    try {
      const { unpack } = await import("./unpack");
      setState(await unpack());
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="front">
      <div className="front__say">
        <p>It is an ordinary ZIP: a text file called manifest.json, and a folder called assets with the pictures and the readings in it.</p>
        <button className="key key--white" type="button" onClick={open}>Unpack the real one</button>
        <div className="front__do">
          <Link className="plain" href="/protocol">Read the format</Link>
          <a className="plain" href={source} target="_blank" rel="noopener noreferrer">See the source</a>
        </div>
      </div>
      <div className="front__list">
        <table>
          <tbody>
            <tr><th scope="row">The slip</th><td>manifest.json</td><td>{weight(weights?.slip)}</td></tr>
            <tr><th scope="row">The book</th><td>{pages.filter((page) => page.art).length} pictures</td><td>{weight(weights?.book)}</td></tr>
            <tr><th scope="row">The tape</th><td>{pages.length} readings</td><td>{weight(weights?.tape)}</td></tr>
            <tr><th scope="row">The whole bag</th><td /><td>{weight(weights?.bag)}</td></tr>
          </tbody>
        </table>
        <p role="status">
          {state === "packed" && "Unpack it to see what each part weighs."}
          {state === "opening" && "Packing the story and opening it again."}
          {state === "failed" && "It could not be unpacked just now. Load the page again and try once more. The format page shows how one is put together."}
          {typeof state === "object" && verdict(state)}
        </p>
      </div>
    </div>
  );
}

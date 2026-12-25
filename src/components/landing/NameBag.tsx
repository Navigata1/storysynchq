"use client";

/** The empty bag at the end of the rail. Write a name on it, and a tape with that name slips into its pocket. */
import * as React from "react";
import { useSwing } from "./swing";

/** Longer names are written smaller, then over two lines, and over three where the bag is narrow. */
function fit(paper: HTMLTextAreaElement): void {
  const { style } = paper;
  style.height = style.minHeight = "0";
  style.setProperty("--fit", "1");
  const full = parseFloat(getComputedStyle(paper).fontSize);
  const fits = (size: number, lines: number) => {
    style.setProperty("--fit", String(size / full));
    return paper.scrollWidth <= paper.clientWidth && paper.scrollHeight <= size * 1.15 * lines + 14; // 12 of it is padding
  };
  // lines, and the smallest letters allowed before the next line is; one very long word is broken last of all
  const tries: [lines: number, least: number, wrap: string][] = [[1, full * 0.72, ""], [2, 16, ""], [3, 11, ""], [3, 11, "anywhere"]];
  fitting: for (const [lines, least, wrap] of tries) {
    style.overflowWrap = wrap;
    for (let size = lines < 3 ? full : full * 0.72; size >= least; size--) if (fits(size, lines)) break fitting;
  }
  style.minHeight = "";
  style.height = `${paper.scrollHeight + 3}px`; // and the line it stands on
}

/** Break a name near its middle, at a space. */
function halves(name: string): string[] {
  const gaps = [...name.matchAll(/ /g)].map((gap) => gap.index);
  if (name.length < 22 || !gaps.length) return [name];
  const at = gaps.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a));
  return [name.slice(0, at), name.slice(at + 1)];
}

export function NameBag() {
  const { swing, ref, onPointerMove } = useSwing();
  const paper = React.useRef<HTMLTextAreaElement>(null);
  const label = React.useRef<SVGTextElement>(null);
  const [named, setNamed] = React.useState(false);
  /** The name on the tape. It stays there while the tape leaves an emptied bag. */
  const [name, setName] = React.useState("");
  const lines = halves(name);

  React.useLayoutEffect(() => {
    const text = label.current;
    if (!text || !name) return;
    const most = text.children.length > 1 ? 15 : 26;
    text.style.fontSize = `${most}px`;
    const wide = Math.max(...[...text.children].map((line) => (line as SVGTSpanElement).getComputedTextLength()));
    text.style.fontSize = `${Math.min(most, (most * 196) / wide)}px`;
  }, [name]);

  React.useEffect(() => {
    const refit = () => void (paper.current?.value && fit(paper.current));
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, []);

  return (
    <div className={`hang${named ? " is-named" : ""}`} style={{ "--handle": "#d63e23" } as React.CSSProperties} ref={ref} onPointerMove={onPointerMove}>
      <svg viewBox="0 0 360 548" aria-hidden="true">
        <use href="#bag-back" />
        <g className="mine">
          <svg x="36" y="412" width="174" height="111" viewBox="0 0 300 191">
            <use href="#cassette" />
            <text className="art-tape-title" x="149" y="46" textAnchor="middle" ref={label}>
              {lines.map((line, i) => <tspan key={i} x="149" y={lines.length > 1 ? 36 + 14 * i : 46}>{line}</tspan>)}
            </text>
          </svg>
        </g>
        <use href="#bag-front" />
      </svg>
      <div className="name">
        <label htmlFor="who">A story by</label>
        <textarea
          id="who"
          rows={1}
          maxLength={60}
          placeholder="your name"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          ref={paper}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // a name is not a letter: Enter puts the pen down
            e.currentTarget.blur();
          }}
          onInput={(e) => {
            const written = e.currentTarget;
            if (written.value.includes("\n")) written.value = written.value.replace(/\s*\n\s*/g, " ");
            const next = written.value.trim().replace(/\s+/g, " ");
            swing.nudge(5);
            fit(written);
            setNamed(next !== "");
            if (next) setName(next);
          }}
        />
      </div>
    </div>
  );
}

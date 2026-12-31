import * as React from "react";
import { still } from "./library";

/** A bag on a hook: pushed, it swings and comes to rest. `--a` on the element is its angle in degrees. */
class Swing {
  element: HTMLElement | null = null;
  private angle = 0;
  private speed = 0;
  private last = 0;
  private frame = 0;

  hang(element: HTMLElement): () => void {
    this.element = element;
    // where the rail slides, everything on it sways
    const rail = element.closest(".bags");
    let at = rail?.scrollLeft ?? 0;
    const slide = () => {
      const to = rail?.scrollLeft ?? 0;
      this.push((to - at) * 0.35);
      at = to;
    };
    rail?.addEventListener("scroll", slide, { passive: true });
    return () => {
      rail?.removeEventListener("scroll", slide);
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.element = null;
    };
  }

  push(by: number): void {
    if (still()) return;
    this.speed = Math.max(-46, Math.min(46, this.speed + by));
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  /** A little more of the way it is already going. */
  nudge(by: number): void {
    this.push(this.speed > 0 ? by : -by);
  }

  private step = (now: number): void => {
    const dt = Math.max(0, Math.min(0.032, (now - this.last) / 1000)); // the frame clock can start behind
    this.last = now;
    this.speed += (-42 * this.angle - 2.6 * this.speed) * dt;
    this.angle += this.speed * dt;
    const resting = Math.abs(this.angle) < 0.03 && Math.abs(this.speed) < 0.3;
    if (resting) this.angle = this.speed = 0;
    this.element?.style.setProperty("--a", this.angle.toFixed(3));
    this.frame = resting ? 0 : requestAnimationFrame(this.step);
  };
}

/** Hang something: it moves when a pointer brushes past it, or when it is pushed. */
export function useSwing() {
  const [swing] = React.useState(() => new Swing());
  const ref = React.useCallback((element: HTMLElement | null) => (element ? swing.hang(element) : undefined), [swing]);
  const onPointerMove = (e: React.PointerEvent) => swing.push(-(e.movementX || 0) * 0.55);
  return { swing, ref, onPointerMove };
}

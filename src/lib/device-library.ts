/**
 * This device's tape library (localStorage `ssync-library`), the part one-tap deletion needs.
 * Its own module so the Read Room sweeps a pulled-out tape off this device before, and
 * whether or not, it can fetch the cloud library code (mission P5, P4-R3-01): a child's voice
 * must leave this device even offline (PRIVACY.md rule 2). `cloud-storage.ts` uses it too.
 */

export const LIBRARY_KEY = "ssync-library";

/** Thrown when this browser refuses to write the swept library back. */
export class DeviceSweepError extends Error {
  constructor() {
    super("This browser would not let the tape be removed from this device.");
    this.name = "DeviceSweepError";
  }
}

/**
 * Whether this device's copy says its story never went to the cloud (`deviceOnly`, written by
 * cloud-storage.ts), so there is no cloud copy to delete. Read it before the sweep.
 */
export function isDeviceOnly(id: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const rows: unknown = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) || "[]");
    if (!Array.isArray(rows)) return false;
    const mine = (rows as ({ id?: unknown; deviceOnly?: unknown } | null)[]).filter((row) => row?.id === id);
    return mine.length > 0 && mine.every((row) => row?.deviceOnly === true);
  } catch {
    return false;
  }
}

/**
 * Remove every row with this id from this device's library. Returns whether any row was
 * there. An unreadable library has no rows to remove; a refused write throws.
 */
export function sweepDeviceCopy(id: string): boolean {
  if (typeof window === "undefined") return false;
  let rows: unknown;
  try {
    rows = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) || "[]");
  } catch {
    return false;
  }
  if (!Array.isArray(rows)) return false;
  const isIt = (row: unknown) => typeof row === "object" && row !== null && (row as { id?: unknown }).id === id;
  if (!rows.some(isIt)) return false;
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(rows.filter((row) => !isIt(row))));
  } catch {
    throw new DeviceSweepError();
  }
  return true;
}

/** What pulling a tape out did, for the Read Room to say exactly that. */
export type PullOutcome =
  /** every copy this device could reach is gone */
  | { kind: "gone" }
  /** gone from this device; the cloud half could not be done, so a cloud copy may remain */
  | { kind: "cloud-unreached"; why: string }
  /** gone from this device; the cloud answered but did not delete, so a cloud copy may remain */
  | { kind: "cloud-refused"; why: string }
  /** nothing was removed */
  | { kind: "kept"; why: string };

const reason = (err: unknown) => (err instanceof Error && err.message ? err.message : "Try again.");

/** A `CloudError` (cloud-storage.ts, not imported here) whose cloud did answer. */
const cloudAnswered = (err: unknown) =>
  ["auth", "permission", "notFound"].includes(String((err as { kind?: unknown } | null)?.kind));

/**
 * Pull tape `id` out (one-tap deletion, PRIVACY.md): this device's copy first, from code already
 * here, so a child's voice leaves this device even offline (P4-R3-01); then, when a cloud is
 * configured, `cloud` removes its link and its cloud row. `forgetHere` (its draft, its reading
 * places) runs once a copy is really gone: after a device sweep, or a cloud delete. A cloud-only
 * tape whose cloud cannot be reached keeps both (P6-R1-02).
 */
export async function pullTapeOut(
  id: string,
  steps: { forgetHere: () => void; cloud?: () => Promise<void> },
): Promise<PullOutcome> {
  const deviceOnly = isDeviceOnly(id);
  let swept: boolean;
  try {
    swept = sweepDeviceCopy(id);
  } catch (err) {
    return { kind: "kept", why: reason(err) };
  }
  if (steps.cloud && !deviceOnly) {
    try {
      await steps.cloud();
    } catch (err) {
      if (!swept) return { kind: "kept", why: reason(err) };
      steps.forgetHere();
      return { kind: cloudAnswered(err) ? "cloud-refused" : "cloud-unreached", why: reason(err) };
    }
  }
  steps.forgetHere();
  return { kind: "gone" };
}

/**
 * What the Read Room tells the grown-up after a pull-out that did not remove every copy, or
 * `null` when it did (the room then says "Pulled out."). Never claims a cloud copy exists: an
 * unreachable cloud is said as exactly that (P6-R1-02).
 */
export function pullOutcomeLine(outcome: PullOutcome): string | null {
  switch (outcome.kind) {
    case "gone":
      return null;
    case "cloud-unreached":
      return `Taken off this device. The cloud library could not be reached, so a cloud copy may still be there. ${outcome.why}`;
    case "cloud-refused":
      return `Taken off this device. The cloud library did not delete its copy, so one may still be there. ${outcome.why}`;
    case "kept":
      return `That tape is still on the shelf. ${outcome.why}`;
  }
}

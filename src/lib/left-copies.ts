/**
 * The copies a one-tap delete could not remove, and the words for them (PRIVACY.md rule 2).
 *
 * The Studio deletes a story everywhere. When a copy may be left (the cloud library was not
 * reached, refused, or nobody was signed in), its id is kept here so the delete can be tried
 * again, also after the browser was closed. Only ids and where the copy is: never a title, a
 * picture, a word or a voice. The Read Room's one-tape twin is `pullOutcomeLine`
 * (device-library.ts).
 */

import type { CloudErrorKind } from "./cloud-storage";

export interface LeftCopy {
  id: string;
  /** Which copy may be left: this browser's, or the cloud library's. */
  where: "device" | "cloud";
  /** Why, as far as it is known; "unknown" once read back from storage. */
  kind: CloudErrorKind;
}

export const LEFT_COPIES_KEY = "ssync-left-copies";

/** What was left by an earlier delete. Anything unreadable is nothing. */
export function loadLeftCopies(): LeftCopy[] {
  if (typeof window === "undefined") return [];
  try {
    const rows: unknown = JSON.parse(window.localStorage.getItem(LEFT_COPIES_KEY) || "[]");
    if (!Array.isArray(rows)) return [];
    return rows.flatMap((row): LeftCopy[] => {
      const { id, where } = (row ?? {}) as { id?: unknown; where?: unknown };
      if (typeof id !== "string" || !id) return [];
      return [{ id, where: where === "device" ? "device" : "cloud", kind: "unknown" }];
    });
  } catch {
    return [];
  }
}

/** Keep exactly these ids to try again; none removes the key. */
export function saveLeftCopies(left: readonly LeftCopy[]): void {
  if (typeof window === "undefined") return;
  try {
    if (left.length === 0) window.localStorage.removeItem(LEFT_COPIES_KEY);
    else {
      window.localStorage.setItem(
        LEFT_COPIES_KEY,
        JSON.stringify(left.map(({ id, where }) => ({ id, where }))),
      );
    }
  } catch {
    /* the open Studio still holds them until it is closed */
  }
}

export const ALL_DELETED = "Everything deleted.";
export const LEFT_FROM_BEFORE = "A story you deleted earlier may still have a copy left.";

/** The reason worth saying first is the one the grown-up can do something about. */
const CLOUD_REASONS: readonly [CloudErrorKind, string][] = [
  ["auth", "Nobody is signed in, so an online copy may still be there. Sign in to delete it."],
  ["network", "The online library could not be reached, so an online copy may still be there."],
  ["permission", "The online library refused the delete, so an online copy may still be there."],
  [
    "notFound",
    "The online library found nothing to delete for this sign-in, so an online copy may still be there under another one.",
  ],
];

/** Whether signing in is what the next try needs. */
export function needsSignIn(left: readonly LeftCopy[]): boolean {
  return left.some((copy) => copy.where === "cloud" && copy.kind === "auth");
}

/**
 * Why copies may be left, in plain words. Never claims that an online copy exists: a cloud
 * that did not answer cannot say so.
 */
export function leftCopiesLine(left: readonly LeftCopy[]): string {
  const lines: string[] = [];
  if (left.some((copy) => copy.where === "device")) {
    lines.push("This browser would not delete its copy, so one is still on this device.");
  }
  const cloud = left.filter((copy) => copy.where === "cloud");
  if (cloud.length > 0) {
    const known = CLOUD_REASONS.find(([kind]) => cloud.some((copy) => copy.kind === kind));
    lines.push(known?.[1] ?? "The online library did not delete it, so an online copy may still be there.");
  }
  return lines.join(" ");
}

/** What "delete everything" says: "Everything deleted." only when nothing may be left. */
export function deleteEverythingLine(left: readonly LeftCopy[]): string {
  if (left.length === 0) return ALL_DELETED;
  const line = leftCopiesLine(left);
  return left.some((copy) => copy.where === "device") ? line : `Everything on this device is deleted. ${line}`;
}

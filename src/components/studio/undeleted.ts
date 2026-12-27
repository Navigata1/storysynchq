/**
 * Saved copies "delete everything" could not remove yet, remembered so that they can be tried
 * again, also after the tab is closed. Ids and the reason only: never a title, a picture or a voice.
 */
import type { UndeletedCopy } from "@/lib/cloud-storage";

const KEY = "ssync-undeleted";

export function loadUndeleted(): UndeletedCopy[] {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(kept) ? kept.filter((c): c is UndeletedCopy => typeof c?.id === "string" && typeof c.kind === "string") : [];
  } catch {
    return [];
  }
}

export function keepUndeleted(copies: readonly UndeletedCopy[]): void {
  try {
    if (copies.length) window.localStorage.setItem(KEY, JSON.stringify(copies));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* the notice on screen still knows them */
  }
}

/** What the studio says while a copy may be left. Never that one exists when the cloud was merely not reached. */
export function undeletedLine(copies: readonly UndeletedCopy[]): string {
  const kinds = new Set(copies.map((c) => c.kind));
  if (kinds.has("device"))
    return "Not everything is deleted yet. A saved copy is still on this device, because the browser would not remove it. Try again.";
  if (kinds.has("auth"))
    return "Not everything is deleted yet. A copy may still be in the cloud library, because nobody is signed in. You can sign in when you finish a story; then try again.";
  if (kinds.has("network"))
    return "Not everything is deleted yet. A copy may still be in the cloud library, which could not be reached. Try again when you are online.";
  return "Not everything is deleted yet. A copy may still be in the cloud library, which refused to remove it. Try again.";
}

// Unified storage — Supabase when it is configured, localStorage otherwise.
//
// Two rules make the share loop work, and both live here:
//
//  1. **Typed failures.** A save can fail because nobody is signed in, because
//     row-level security refused the write, because the network is gone, or
//     because the device is out of room. Those are four different sentences to
//     a parent and only one of them is "storage is full". Every throw from this
//     module is a `CloudError` carrying a `kind`, so callers never have to
//     guess (docs/10x-plan.md gap G1).
//
//  2. **One row per story.** Publishing the same story twice UPDATES the row it
//     wrote the first time instead of orphaning a copy a later "delete
//     everything" would miss — a COPPA requirement, not a tidiness one
//     (PRIVACY.md rule 2).
//
// The localStorage fallback is a real implementation, not a stub: it mints
// unguessable share codes and resolves them, so `/read?story=<code>` opens the
// tape on the device that made it even with no cloud configured at all.

// The cloud client loads only when a cloud call is made (supabase-lazy.ts, mission P4).
import {
  getStorybookByShareCode,
  restShareClient,
  type ShareLookupClient,
  type SharedStorybookRow,
} from "./share-lookup";
import { cloudProject, isSupabaseConfigured, loadSupabase } from "./supabase-lazy";
import { mintShareCode, ShareCodeError } from "./share-code";
import { isDeviceOnly, LIBRARY_KEY, sweepDeviceCopy } from "./device-library";

export { LIBRARY_KEY };

export interface StoredBook {
  id: string;
  title: string;
  author: string;
  genre: string;
  ageRange: string;
  pageCount: number;
  description: string;
  thumbnail: string | null;
  createdAt: string;
  isPublic: boolean;
  ssyncData: object;
  shareCode?: string;
}

export type BookInput = Omit<StoredBook, "id" | "createdAt">;

/* --------------------------------------------------------------- errors */

/**
 * Why a storage call failed, in the only terms the UI needs:
 *   auth        — Supabase is configured but nobody is signed in
 *   permission  — signed in, but the row policy refused (RLS)
 *   quota       — the device has no room left (localStorage)
 *   network     — the request never got an answer
 *   notFound    — the id or share code does not exist
 *   device      — this browser would not remove the copy it holds
 *   unknown     — anything else; show the message, do not invent a cause
 */
export type CloudErrorKind =
  | "auth"
  | "permission"
  | "quota"
  | "network"
  | "notFound"
  | "device"
  | "unknown";

export class CloudError extends Error {
  readonly kind: CloudErrorKind;
  readonly detail?: string;

  constructor(kind: CloudErrorKind, message: string, detail?: string) {
    super(message);
    this.name = "CloudError";
    this.kind = kind;
    this.detail = detail;
  }
}

export function isCloudError(err: unknown): err is CloudError {
  return err instanceof CloudError;
}

/** Never guess: an unrecognised failure is "unknown", not "storage is full". */
export function cloudErrorKind(err: unknown): CloudErrorKind {
  return isCloudError(err) ? err.kind : "unknown";
}

function quotaError(err: unknown): boolean {
  const name = err instanceof DOMException ? err.name : "";
  return name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED";
}

/**
 * The cloud client module (`loadSupabase`), its fetch failing as a `CloudError`: a chunk that
 * would not load (offline, or a deploy replaced it) is the cloud being out of reach. The next
 * call fetches it again.
 */
async function cloudModule(what: string) {
  try {
    return await loadSupabase();
  } catch (err) {
    const detail = err instanceof Error ? err.message : "";
    throw new CloudError("network", `${what}: could not reach the cloud library.`, detail);
  }
}

/** Map a Supabase/Postgrest rejection onto a kind we can speak about. */
function fromSupabase(err: unknown, what: string): CloudError {
  const e = (err ?? {}) as { code?: string; status?: number; message?: string; name?: string };
  const message = typeof e.message === "string" ? e.message : "";
  const code = typeof e.code === "string" ? e.code : "";
  const status = typeof e.status === "number" ? e.status : 0;

  if (code === "42501" || /row-level security|permission denied|not authorized/i.test(message)) {
    return new CloudError("permission", `${what}: the cloud library refused this write.`, message);
  }
  if (status === 401 || status === 403 || /jwt|not authenticated|invalid token/i.test(message)) {
    return new CloudError("auth", `${what}: nobody is signed in.`, message);
  }
  if (code === "PGRST116" || status === 404) {
    return new CloudError("notFound", `${what}: nothing there.`, message);
  }
  if (e.name === "TypeError" || /fetch|network|failed to fetch/i.test(message)) {
    return new CloudError("network", `${what}: could not reach the cloud library.`, message);
  }
  return new CloudError("unknown", message || `${what}: that did not work.`, message);
}

/* ---------------------------------------------------------- local library */

interface LocalEntry extends StoredBook {
  /** Kept here in place of a cloud copy, which may still be there. */
  inCloud?: boolean;
  shareCode?: string;
}

function readLibrary(): LocalEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) || "[]");
    return Array.isArray(parsed) ? (parsed as LocalEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLibrary(entries: LocalEntry[], what: string): void {
  if (typeof window === "undefined") {
    throw new CloudError("unknown", `${what}: no browser storage here.`);
  }
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(entries));
  } catch (err) {
    if (quotaError(err)) {
      throw new CloudError(
        "quota",
        `${what}: this device is out of room. Download the .storysync file to keep the tape.`,
      );
    }
    throw new CloudError("unknown", `${what}: this browser would not save it.`);
  }
}

/**
 * A local story id. Ids are not links — the link is minted by `mintShareCode`,
 * which never weakens — so when this browser has no secure random source at
 * all, a non-secret id is fine here.
 */
function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    /* not a secure context (plain-http LAN address): fall through */
  }
  try {
    return `local-${mintShareCode()}`;
  } catch {
    return `local-${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
  }
}

/* ------------------------------------------------------------- row shape */

interface StorybookRow {
  id: string;
  title: string;
  author: string;
  genre: string;
  age_range: string;
  page_count: number;
  description: string;
  cover_image_url?: string | null;
  created_at: string;
  is_public: boolean;
  ssync_data: object;
}

function fromRow(row: StorybookRow, thumbnail: string | null = null): StoredBook {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    genre: row.genre,
    ageRange: row.age_range,
    pageCount: row.page_count,
    description: row.description,
    thumbnail: row.cover_image_url ?? thumbnail,
    createdAt: row.created_at,
    isPublic: row.is_public,
    ssyncData: row.ssync_data,
  };
}

/* ------------------------------------------------------------------ save */

/**
 * Save a story. Pass `existingId` (or a book already carrying an id) to UPDATE
 * that story instead of creating a second copy — re-publishing a tape must
 * never leave an orphan behind.
 */
export async function saveBook(
  userId: string,
  book: BookInput,
  existingId?: string | null,
): Promise<StoredBook> {
  if (existingId) return updateBook(existingId, userId, book);

  if (isSupabaseConfigured()) {
    const { getSession, saveStorybook } = await cloudModule("Saving your tape");
    const session = await getSession().catch(() => null);
    if (!session) {
      throw new CloudError(
        "auth",
        "The cloud library needs a signed-in grown-up before it will keep a copy.",
      );
    }
    try {
      const result = await saveStorybook({
        userId,
        title: book.title,
        author: book.author,
        genre: book.genre,
        ageRange: book.ageRange,
        description: book.description || "",
        pageCount: book.pageCount,
        isPublic: book.isPublic,
        ssyncData: book.ssyncData,
      });
      return fromRow(result as StorybookRow, book.thumbnail);
    } catch (err) {
      throw fromSupabase(err, "Saving your tape");
    }
  }

  const entry: LocalEntry = { ...book, id: newId(), createdAt: new Date().toISOString() };
  const library = readLibrary();
  library.unshift(entry);
  writeLibrary(library, "Saving your tape");
  return entry;
}

/**
 * Save to this device on purpose, whatever the cloud is doing.
 *
 * The honest path when Supabase is configured but nobody is signed in: the
 * story is kept, the parent is told the truth, and they can sign in (or just
 * download the tape) instead of being handed a lie about storage being full.
 * Upserts by id like `saveBook`, so re-publishing still leaves one copy.
 */
export function saveLocalBook(book: BookInput, existingId?: string | null): StoredBook {
  const library = readLibrary();
  const index = existingId ? library.findIndex((b) => b.id === existingId) : -1;
  const previous = index >= 0 ? library[index] : undefined;
  const entry: LocalEntry = {
    ...book,
    id: previous?.id ?? existingId ?? newId(),
    createdAt: previous?.createdAt ?? new Date().toISOString(),
    shareCode: previous?.shareCode,
    // an id from before that this device does not know came from the cloud
    inCloud: previous ? previous.inCloud : Boolean(existingId),
  };
  if (index >= 0) library[index] = entry;
  else library.unshift(entry);
  writeLibrary(library, "Saving your tape");
  return entry;
}

/** The update half of the upsert — exported because re-publish is a real verb. */
export async function updateBook(
  id: string,
  userId: string,
  book: BookInput,
): Promise<StoredBook> {
  if (isSupabaseConfigured()) {
    const { getSession, supabase } = await cloudModule("Updating your tape");
    const session = await getSession().catch(() => null);
    if (!session) {
      throw new CloudError(
        "auth",
        "The cloud library needs a signed-in grown-up before it will keep a copy.",
      );
    }
    if (!supabase) throw new CloudError("unknown", "The cloud library is not available.");
    const { data, error } = await supabase
      .from("storybooks")
      .update({
        title: book.title,
        author: book.author,
        genre: book.genre,
        age_range: book.ageRange,
        description: book.description || "",
        page_count: book.pageCount,
        is_public: book.isPublic,
        ssync_data: book.ssyncData,
      })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();
    if (error) throw fromSupabase(error, "Updating your tape");
    if (!data) throw new CloudError("notFound", "That tape is no longer in the cloud library.");
    return fromRow(data as StorybookRow, book.thumbnail);
  }

  const library = readLibrary();
  const index = library.findIndex((b) => b.id === id);
  const previous = index >= 0 ? library[index] : undefined;
  const entry: LocalEntry = {
    ...book,
    id,
    createdAt: previous?.createdAt ?? new Date().toISOString(),
    shareCode: previous?.shareCode,
  };
  if (index >= 0) library[index] = entry;
  else library.unshift(entry);
  writeLibrary(library, "Updating your tape");
  return entry;
}

/* ------------------------------------------------------------------ read */

export async function getBooks(userId: string): Promise<StoredBook[]> {
  if (isSupabaseConfigured()) {
    const { getUserStorybooks } = await cloudModule("Reading your tapes");
    const results = (await getUserStorybooks(userId)) as StorybookRow[];
    return results.map((r) => fromRow(r));
  }
  return readLibrary();
}

/**
 * Every share code ever minted is lowercase hex: 32 characters since T02, 16
 * before. Anything else cannot match one, so it is never sent to the cloud.
 */
const SHARE_CODE_SHAPE = /^[0-9a-f]+$/;

/**
 * The cloud half of a share link: the one story whose code matches exactly,
 * through the by-code lookup (`getStorybookByShareCode`). A string that cannot
 * be a code resolves to nothing without a request. A cloud failure is a
 * `CloudError`. Pass `client` only to stub the cloud in a test.
 */
export async function resolveShareCode(
  code: string,
  stub?: ShareLookupClient | null,
): Promise<StoredBook | null> {
  if (!SHARE_CODE_SHAPE.test(code)) return null;
  if (stub === null || (stub === undefined && !isSupabaseConfigured())) return null;
  // Not the cloud client: a share link resolves over two plain requests at most
  // (`share-lookup.ts`), so the Player it opens never waits on supabase-js.
  const project = cloudProject();
  const client = stub ?? (project ? restShareClient(project.url, project.anonKey) : null);
  if (!client) return null;
  let row: SharedStorybookRow | null;
  try {
    row = await getStorybookByShareCode(code, client);
  } catch (err) {
    throw fromSupabase(err, "Opening the tape");
  }
  // A link opens only a published story (migration 003 checks `is_public`;
  // before it, the read policy did), so the row need not carry the flag.
  return row ? fromRow({ ...row, is_public: true }) : null;
}

/**
 * Resolve a share code. The cloud path is `resolveShareCode`; the local path
 * matches the code minted by `shareBook` (and accepts a raw story id, because
 * older builds handed the id out as the code).
 */
export async function getSharedBook(code: string): Promise<StoredBook | null> {
  if (!code) return null;
  if (isSupabaseConfigured()) return resolveShareCode(code);
  const library = readLibrary();
  return library.find((b) => b.shareCode === code) ?? library.find((b) => b.id === code) ?? null;
}

/* ----------------------------------------------------------------- share */

/** No secure random source: say so, and never hand out a guessable link. */
const UNSAFE_LINK =
  "Making the link: this browser cannot make a private link safely. Download the .storysync file instead.";

/**
 * Mint the unlisted code that `/read?story=<code>` resolves. Both paths take it
 * from `mintShareCode` (128 bits, 32 hex). On this device a story that already
 * has a code keeps it, whatever its length, so a link already sent still works.
 */
export async function shareBook(storybookId: string): Promise<string> {
  if (isSupabaseConfigured()) {
    try {
      const { createShareLink } = await cloudModule("Making the link");
      const link = (await createShareLink(storybookId)) as { share_code: string };
      return link.share_code;
    } catch (err) {
      if (err instanceof ShareCodeError) throw new CloudError("unknown", UNSAFE_LINK);
      throw fromSupabase(err, "Making the link");
    }
  }

  const library = readLibrary();
  const index = library.findIndex((b) => b.id === storybookId);
  if (index < 0) throw new CloudError("notFound", "That tape is not on this device any more.");
  const existing = library[index].shareCode;
  if (existing) return existing;
  let code: string;
  try {
    code = mintShareCode();
  } catch (err) {
    if (err instanceof ShareCodeError) throw new CloudError("unknown", UNSAFE_LINK);
    throw err;
  }
  library[index] = { ...library[index], shareCode: code };
  writeLibrary(library, "Making the link");
  return code;
}

/* ---------------------------------------------------------------- delete */

/**
 * One tap wipes the story everywhere it was kept: the row (or local entry),
 * its pictures and narration inside `ssync_data`, and the share code that
 * pointed at it. There is no archive (PRIVACY.md rule 2).
 */
export async function deleteBook(id: string, onlyHere = isDeviceOnly(id)): Promise<void> {
  // Always sweep the on-device copy first, cloud or not: a tape the cloud
  // refused was kept here, and a leftover copy of a child's voice is not okay.
  try {
    sweepDeviceCopy(id);
  } catch {
    throw new CloudError("device", "Deleting the tape: this browser would not save it.");
  }

  if (isSupabaseConfigured()) {
    const { supabase, deleteStorybook, getSession } = await cloudModule("Deleting the tape");
    await deleteCloudCopy(id, onlyHere, {
      // Revoke the link first so a half-failed delete can never leave a live
      // code pointing at a child's voice.
      revokeLinks: async () => void (await supabase?.from("shared_links").delete().eq("storybook_id", id)),
      deleteRow: () => deleteStorybook(id),
      signedIn: async () => Boolean(await getSession()),
    });
  }
}

/** Every row's id is a UUID, so an id of another shape was never in the cloud. */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * The cloud half of a delete. It resolves only when no copy of this person's is left there. A
 * delete sent while nobody is signed in removes nothing and reports no error, so that is asked
 * about and said. `onlyHere`: the tape was never in the cloud, so nothing there is as it should be.
 */
export async function deleteCloudCopy(
  id: string,
  onlyHere: boolean,
  cloud: { revokeLinks: () => Promise<void>; deleteRow: () => Promise<number>; signedIn: () => Promise<boolean> },
): Promise<void> {
  if (!UUID.test(id)) return;
  await cloud.revokeLinks().catch(() => undefined); // the row takes its links along anyway
  let rows: number;
  try {
    rows = await cloud.deleteRow();
  } catch (err) {
    throw fromSupabase(err, "Deleting the tape");
  }
  if (rows > 0 || onlyHere) return;
  if (!(await cloud.signedIn().catch(() => false)))
    throw new CloudError("auth", "Deleting the tape: nobody is signed in.");
}

/** A copy that could not be deleted, and why. */
export interface UndeletedCopy {
  id: string;
  kind: CloudErrorKind;
  /** It was only ever on this device (`isDeviceOnly`); its copy here may be gone by the next try. */
  onlyHere?: boolean;
}

/**
 * Remove several copies (a story published more than once by an old build). One that fails never
 * blocks the next. Returns those that are left: empty means every copy is gone.
 */
export async function deleteBooks(
  copies: readonly (string | UndeletedCopy)[],
  remove: (id: string, onlyHere: boolean) => Promise<void> = deleteBook,
): Promise<UndeletedCopy[]> {
  const left: UndeletedCopy[] = [];
  for (const copy of copies) {
    const id = typeof copy === "string" ? copy : copy.id;
    const onlyHere = (typeof copy !== "string" && copy.onlyHere) || isDeviceOnly(id);
    try {
      await remove(id, onlyHere);
    } catch (err) {
      left.push({ id, kind: cloudErrorKind(err), onlyHere });
    }
  }
  return left;
}

export function isCloudEnabled(): boolean {
  return isSupabaseConfigured();
}

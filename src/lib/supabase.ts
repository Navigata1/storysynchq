import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { shareLinkRow } from "./share-code";
import {
  getStorybookByShareCode as lookupStorybookByShareCode,
  type ShareLookupClient,
  type SharedStorybookRow,
} from "./share-lookup";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export const isSupabaseConfigured = () => !!supabase;

// ── Auth ──

export async function signUp(email: string, password: string, name: string) {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getUser() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export function onAuthStateChange(callback: (event: string, session: unknown) => void) {
  if (!supabase) return { data: { subscription: { unsubscribe: () => {} } } };
  return supabase.auth.onAuthStateChange(callback);
}

// ── Profile ──

export async function getProfile(userId: string) {
  if (!supabase) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return data;
}

export async function updateProfile(userId: string, updates: { name?: string; avatar_url?: string }) {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.from("profiles").update(updates).eq("id", userId).select().single();
  if (error) throw error;
  return data;
}

// ── Storybooks ──

export async function saveStorybook(storybook: {
  userId: string;
  title: string;
  author: string;
  genre: string;
  ageRange: string;
  description: string;
  pageCount: number;
  isPublic: boolean;
  ssyncData: object;
}) {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.from("storybooks").insert({
    user_id: storybook.userId,
    title: storybook.title,
    author: storybook.author,
    genre: storybook.genre,
    age_range: storybook.ageRange,
    description: storybook.description,
    page_count: storybook.pageCount,
    is_public: storybook.isPublic,
    ssync_data: storybook.ssyncData,
  }).select().single();
  if (error) throw error;
  return data;
}

export async function getUserStorybooks(userId: string) {
  if (!supabase) return [];
  const { data } = await supabase
    .from("storybooks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return data || [];
}

/**
 * Delete one story's row and return how many rows went: 1, or 0 when row-level security let
 * nothing through or there was no such row. A delete that removes nothing is not an error to
 * Postgres, so the caller must read the count. `client` is passed only by tests.
 */
export async function deleteStorybook(id: string, client: SupabaseClient | null = supabase): Promise<number> {
  if (!client) throw new Error("Supabase not configured");
  const { data, error } = await client.from("storybooks").delete().eq("id", id).select("id");
  if (error) throw error;
  return data?.length ?? 0;
}

// ── A shared story, by its code ──
//
// The app never lists other people's stories; it reaches a shared one by its
// code and by nothing else (PRIVACY.md rule 4). Exact match, no length check:
// 64-bit codes made before codes were 128-bit keep resolving until their story
// is deleted.

export type { ShareLookupClient, SharedStorybookRow } from "./share-lookup";

/**
 * The one story a share code names, or `null` (see `share-lookup.ts`, where the
 * lookup lives so a share link can open without this client). Defaults to the
 * live client.
 */
export async function getStorybookByShareCode(
  code: string,
  client: ShareLookupClient | null = supabase as unknown as ShareLookupClient | null,
): Promise<SharedStorybookRow | null> {
  return lookupStorybookByShareCode(code, client);
}

/**
 * Insert a share link carrying an explicit 128-bit code (`shareLinkRow`), so
 * the link is 32 hex whatever the column default is (migration 001's is 64-bit).
 */
export async function createShareLink(storybookId: string) {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase
    .from("shared_links")
    .insert(shareLinkRow(storybookId))
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Storage ──
// No media upload helper on purpose: a Storage public URL (`getPublicUrl`) is
// world-readable by anyone who has it, outside the by-code share model
// (T02b; PRIVACY.md). Pictures and voices travel inside the story's own
// `ssync_data`, which reaches anyone but its owner only through the by-code
// lookup.

# StorySyncHQ Privacy Posture — COPPA First

The flagship user is a 4-year-old recording their voice over their own drawings.
A child's voice recording is **personal information under COPPA** (15 U.S.C. §§ 6501–6506).
That fact shapes the product, not just this document.

## The rules the app enforces

1. **Nothing leaves the device without a parent.** Creating, recording, and previewing a
   story all run entirely in the browser (state + localStorage). Saving to the cloud
   library or sharing a link is gated behind a **parental gate** — a neutral
   adult-verification screen (arithmetic challenge) that a pre-reader can't pass by
   tapping through. The gate is re-asked per session, not remembered forever.

2. **One-tap full deletion.** Deleting a story removes the story record, its share code,
   its images, and its narration audio — cloud row and local copies both. There is no
   soft-delete archive of children's voice data.

3. **Zero third-party trackers in the player.** The reader/player ships no analytics, no
   crash telemetry, no ad pixels, no external fonts-with-beacons. Diagnostics are local
   (browser console) only. Opt-in, PII-scrubbed crash reporting may come at beta — it will
   never be on by default.

4. **Unlisted, unguessable share links.** Share codes are random and unlisted. A shared
   story is reachable only by someone holding the link. The app opens a shared story only
   by looking up its exact share code, which returns that one story and nothing else, and
   it never asks the cloud for a list of share codes or stories. Share links can be revoked
   by deleting the story. Cloud links made before share codes became 128-bit used 64-bit
   codes; they keep working until the story is deleted, and every new link is 128-bit.

   **What "public" means on a published story.** A story you finish is stored with
   `is_public: true`, and that flag is easy to misread. It does not mean listed,
   browsable, indexed, or offered to anyone. It is what the cloud checks before it lets
   anyone but you open the story, so it is what allows the person holding your link — a
   grandparent on a phone, with no account and no app — to open the tape at all;
   without it the link resolves to nothing and the whole point of publishing is lost.
   The story is not shown in any public gallery, is not linked from anywhere, is not
   given to search engines, and its 128-bit share code is not guessable. Unlisted by
   URL, in other words: reachable by the people you hand the link to, invisible to
   everyone else, and revoked the moment you delete the story.

5. **Drafts are local.** Autosaved drafts (including any recorded narration) live in the
   browser's localStorage only, and the draft is wiped by the story-deletion action.

## What is stored where

| Data | Where | When | Deleted by |
|---|---|---|---|
| Story text, images, narration audio (draft) | Browser localStorage / memory | While creating | "Delete story" or clearing browser data |
| Story text, images, narration audio (saved) | Supabase (user's row) or localStorage fallback | Only after parental gate | "Delete story" (removes all assets + share code) |
| Share code | Supabase | Only after parental gate | Deleting the story |
| Page one, read aloud on the front page | this page's memory only: never stored, never sent | after "Record page one" is pressed and the browser is allowed the microphone | "Put the computer back", recording again, or leaving the page |
| Saved copies that could not be deleted yet (their ids and the reason; no title, picture or voice) | this browser's localStorage | when "delete everything" could not reach a copy | deleting them with "Try again", or clearing browser data |
| Account email | Supabase auth | On sign-up (an adult action) | Account deletion |
| Tapes sent to you: link code, title, maker, narrator, page count, length — never pictures, words or voices | this browser's localStorage | when you open someone else's link | 'Take it off this shelf', or clearing browser data |
| When you last looked at the shelf (one timestamp) | this browser's localStorage | each visit to /read | clearing browser data |
| Where you stopped in each tape (a page number) | this browser's localStorage | as you read | finishing the tape, pulling it out or deleting the story, taking it off the shelf, or clearing browser data |

## Phase 3 commitments (designed now, enforced then)

- Voice cloning will always require explicit, documented, revocable consent.
- Any telemetry will be opt-in and PII-scrubbed, never default-on.
- A written retention policy ships with accounts for schools (batch deployment).

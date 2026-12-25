/**
 * The Studio's "delete everything" says exactly what it did (PRIVACY.md rule 2, contract A17).
 *
 * Node-side: `deleteBooks` runs through the real supabase-js with a stand-in `fetch` that answers
 * like PostgREST, and each outcome is read as the words the Studio says (`deleteEverythingLine`):
 *
 *   cloud reached · cloud unreachable · delete refused · signed out · no cloud configured
 *
 * In the browser (the e2e build has no cloud): a copy this browser would not delete is never
 * called deleted, its id is kept, and "Try again" finishes the job.
 */

import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { deleteBook, deleteBooks, retryLeftCopies, saveLocalBook, type BookInput } from "../src/lib/cloud-storage";
import { LIBRARY_KEY, pullOutcomeLine, pullTapeOut } from "../src/lib/device-library";
import {
  ALL_DELETED,
  deleteEverythingLine,
  LEFT_COPIES_KEY,
  LEFT_FROM_BEFORE,
  leftCopiesLine,
  loadLeftCopies,
  needsSignIn,
  saveLeftCopies,
} from "../src/lib/left-copies";
import { deleteStorybook } from "../src/lib/supabase";
import { restoreDraft, seedStudioDraft } from "./fixtures/helpers";

const A = "0b7f6c3e-2a1d-4e59-8c70-9f4e3d2b1a60";
const B = "1c8f7d4f-3b2e-4f6a-9d81-a05f4e3c2b71";

/* ---------------------------------------------------------------- stand-ins */

/** A stand-in `window.localStorage` holding these library rows, for one test. */
async function onDevice(
  rows: object[],
  run: (device: { ids: () => string[]; store: Map<string, string>; refuse: (on: boolean) => void }) => Promise<void>,
) {
  const store = new Map<string, string>([[LIBRARY_KEY, JSON.stringify(rows)]]);
  let refusing = false;
  const g = globalThis as unknown as { window?: unknown };
  const before = g.window;
  g.window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (refusing) throw new Error("QuotaExceededError");
        store.set(k, v);
      },
      removeItem: (k: string) => void store.delete(k),
    },
  };
  try {
    await run({
      store,
      ids: () => (JSON.parse(store.get(LIBRARY_KEY) ?? "[]") as { id: string }[]).map((r) => r.id),
      refuse: (on) => (refusing = on),
    });
  } finally {
    if (before === undefined) delete g.window;
    else g.window = before;
  }
}

type Reply = { status: number; body: unknown } | "unreachable";

/** The real client over a stand-in PostgREST; `rows` answers each storybook delete by its id. */
function cloud(rows: (id: string) => Reply, signedIn = true) {
  const deletes: { table: string; id: string }[] = [];
  const session = {
    access_token: "test-token",
    refresh_token: "test-refresh",
    token_type: "bearer",
    expires_in: 36000,
    expires_at: Math.floor(Date.now() / 1000) + 36000,
    user: { id: "grown-up", aud: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "" },
  };
  const client = createClient("https://a2-test.supabase.co", "a2-test-anon-key", {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: {
        getItem: () => (signedIn ? JSON.stringify(session) : null),
        setItem: () => undefined,
        removeItem: () => undefined,
      },
    },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input instanceof Request ? input.url : input));
        expect(init?.method).toBe("DELETE");
        const table = url.pathname.split("/").pop()!;
        const id = (url.searchParams.get("id") ?? url.searchParams.get("storybook_id") ?? "").replace("eq.", "");
        deletes.push({ table, id });
        const reply = table === "storybooks" ? rows(id) : { status: 200, body: [] };
        if (reply === "unreachable") throw new TypeError("Failed to fetch");
        return new Response(JSON.stringify(reply.body), {
          status: reply.status,
          headers: { "content-type": "application/json" },
        });
      },
    },
  });
  return { cloud: { client, deleteStorybook }, asked: () => deletes.filter((d) => d.table === "storybooks").map((d) => d.id), deletes };
}

const gone = (id: string): Reply => ({ status: 200, body: [{ id }] });
const nothing = (): Reply => ({ status: 200, body: [] });
const refused = (): Reply => ({
  status: 403,
  body: { code: "42501", message: "permission denied for table storybooks", details: null, hint: null },
});

/* ------------------------------------------------------------ what was left */

test.describe("deleteBooks · what may be left, and what the Studio says", () => {
  test("cloud reached: link then row, nothing left, 'Everything deleted.'", async () => {
    await onDevice([{ id: A }, { id: "other" }], async (device) => {
      const c = cloud(gone);
      const left = await deleteBooks([A], c.cloud);
      expect(left).toEqual([]);
      expect(c.deletes).toEqual([
        { table: "shared_links", id: A },
        { table: "storybooks", id: A },
      ]);
      expect(device.ids()).toEqual(["other"]);
      expect(deleteEverythingLine(left)).toBe("Everything deleted.");
    });
  });

  test("cloud unreachable: the device copies go, every id is tried and kept", async () => {
    await onDevice([{ id: A }, { id: B }], async (device) => {
      const c = cloud(() => "unreachable");
      const left = await deleteBooks([A, B], c.cloud);
      expect(left).toEqual([
        { id: A, where: "cloud", kind: "network" },
        { id: B, where: "cloud", kind: "network" },
      ]);
      expect(device.ids()).toEqual([]);
      expect(deleteEverythingLine(left)).toBe(
        "Everything on this device is deleted. The online library could not be reached, so an online copy may still be there.",
      );
      expect(needsSignIn(left)).toBe(false);
    });
  });

  test("delete refused for one copy: the other still goes, only the refused id is kept", async () => {
    await onDevice([{ id: A }, { id: B }], async (device) => {
      const c = cloud((id) => (id === A ? refused() : gone(id)));
      const left = await deleteBooks([A, B], c.cloud);
      expect(c.asked()).toEqual([A, B]);
      expect(left).toEqual([{ id: A, where: "cloud", kind: "permission" }]);
      expect(device.ids()).toEqual([]);
      expect(deleteEverythingLine(left)).toBe(
        "Everything on this device is deleted. The online library refused the delete, so an online copy may still be there.",
      );
    });
  });

  test("signed out: zero rows is not a delete, and signing in is the next step", async () => {
    await onDevice([{ id: A }], async (device) => {
      const c = cloud(nothing, false);
      const left = await deleteBooks([A], c.cloud);
      expect(left).toEqual([{ id: A, where: "cloud", kind: "auth" }]);
      expect(device.ids()).toEqual([]);
      expect(needsSignIn(left)).toBe(true);
      expect(deleteEverythingLine(left)).toBe(
        "Everything on this device is deleted. Nobody is signed in, so an online copy may still be there. Sign in to delete it.",
      );
    });
  });

  test("signed in but zero rows: still not a delete", async () => {
    await onDevice([], async () => {
      const left = await deleteBooks([A], cloud(nothing).cloud);
      expect(left).toEqual([{ id: A, where: "cloud", kind: "notFound" }]);
      expect(deleteEverythingLine(left)).not.toContain(ALL_DELETED);
      expect(deleteEverythingLine(left)).toContain("may still be there");
    });
  });

  test("no cloud configured: the device copy is every copy, 'Everything deleted.'", async () => {
    await onDevice([{ id: A }], async (device) => {
      for (const stub of [null, undefined]) expect(await deleteBooks([A], stub)).toEqual([]);
      expect(device.ids()).toEqual([]);
      expect(deleteEverythingLine([])).toBe("Everything deleted.");
    });
  });

  test("a tape only ever kept on this device is not asked of the cloud, even signed out", async () => {
    await onDevice([], async (device) => {
      const book: BookInput = {
        title: "T",
        author: "",
        genre: "",
        ageRange: "",
        pageCount: 1,
        description: "",
        thumbnail: null,
        isPublic: true,
        ssyncData: {},
      };
      const here = saveLocalBook(book).id;
      expect(saveLocalBook(book, here).id, "re-published here").toBe(here);
      // A cloud tape kept here because the cloud refused its update: its online copy is real.
      saveLocalBook(book, A);
      const c = cloud(nothing, false);
      const left = await deleteBooks([here, A], c.cloud);
      expect(c.asked()).toEqual([A]);
      expect(left.map((l) => l.id)).toEqual([A]);
      expect(device.ids()).toEqual([]);
    });
  });

  test("this browser will not delete its copy: the cloud is still asked, and nothing says deleted", async () => {
    await onDevice([{ id: A }], async (device) => {
      device.refuse(true);
      const c = cloud(gone);
      const left = await deleteBooks([A], c.cloud);
      expect(c.asked()).toEqual([A]);
      expect(left).toEqual([{ id: A, where: "device", kind: "unknown" }]);
      expect(deleteEverythingLine(left)).toBe(
        "This browser would not delete its copy, so one is still on this device.",
      );
      // the retry sweeps this device only: the online copy is already gone
      device.refuse(false);
      const again = cloud(nothing);
      expect(await retryLeftCopies(left, again.cloud)).toEqual([]);
      expect(again.asked()).toEqual([]);
      expect(device.ids()).toEqual([]);
    });
  });
});

test.describe("left copies · kept to try again", () => {
  test("ids survive a reload with no story content, and a retry that succeeds clears them", async () => {
    await onDevice([], async (device) => {
      const left = await deleteBooks([A, B], cloud(() => "unreachable").cloud);
      saveLeftCopies(left);
      expect(JSON.parse(device.store.get(LEFT_COPIES_KEY)!)).toEqual([
        { id: A, where: "cloud" },
        { id: B, where: "cloud" },
      ]);
      const after = await retryLeftCopies(
        loadLeftCopies(),
        cloud((id) => (id === A ? gone(id) : refused())).cloud,
      );
      expect(after).toEqual([{ id: B, where: "cloud", kind: "permission" }]);
      const last = await retryLeftCopies(after, cloud(gone).cloud);
      expect(last).toEqual([]);
      saveLeftCopies(last);
      expect(device.store.has(LEFT_COPIES_KEY)).toBe(false);
    });
  });

  test("an online copy is not called deleted because this build has no cloud", async () => {
    const left = [{ id: A, where: "cloud", kind: "unknown" }] as const;
    expect(await retryLeftCopies(left, null)).toEqual(left);
  });

  test("unreadable storage is nothing left", async () => {
    await onDevice([], async (device) => {
      for (const raw of ["{", "{}", '[null, 3, {"id": 4}]']) {
        device.store.set(LEFT_COPIES_KEY, raw);
        expect(loadLeftCopies()).toEqual([]);
      }
    });
  });
});

test.describe("the Read Room shares the cloud half", () => {
  test("deleteBook with no cloud resolves once the device copy is gone", async () => {
    await onDevice([{ id: A }], async (device) => {
      await deleteBook(A);
      expect(device.ids()).toEqual([]);
    });
  });

  test("a cloud that answered but did not delete is not called unreachable", async () => {
    await onDevice([{ id: A }], async () => {
      const outcome = await pullTapeOut(A, {
        forgetHere: () => undefined,
        cloud: async () => {
          throw Object.assign(new Error("Deleting the tape: nobody is signed in."), { kind: "auth" });
        },
      });
      expect(outcome.kind).toBe("cloud-refused");
      expect(pullOutcomeLine(outcome)).toBe(
        "Taken off this device. The cloud library did not delete its copy, so one may still be there. Deleting the tape: nobody is signed in.",
      );
    });
  });

  test("a tape only ever on this device is pulled out without asking the cloud", async () => {
    await onDevice([{ id: A, deviceOnly: true }], async (device) => {
      let asked = 0;
      const outcome = await pullTapeOut(A, { forgetHere: () => undefined, cloud: async () => void asked++ });
      expect(outcome).toEqual({ kind: "gone" });
      expect(asked).toBe(0);
      expect(device.ids()).toEqual([]);
    });
  });
});

/* --------------------------------------------------------------- the Studio */

const notice = (page: Page) => page.locator('[data-studio="left-copies"]');
const announcement = (page: Page) => page.locator('[data-studio="announcement"]');

async function publishAndDelete(page: Page, beforeDelete: () => Promise<void> = async () => {}) {
  await seedStudioDraft(page, "twinkle", { narration: false });
  await page.goto("/studio");
  await restoreDraft(page);
  await page.getByRole("button", { name: "Finish my story" }).click();
  const question = page.locator('label[for="studio-gate-answer"]');
  await expect(question).toContainText(/\d+\s*×\s*\d+/, { timeout: 15000 });
  const [, a, b] = (await question.innerText()).match(/(\d+)\s*×\s*(\d+)/)!;
  await page.locator("#studio-gate-answer").fill(String(Number(a) * Number(b)));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Your tape is ready" })).toBeVisible({ timeout: 30000 });
  await beforeDelete();
  await page.getByRole("button", { name: "Pull the tape out — delete everything", exact: true }).click();
  await page.getByRole("button", { name: /Tap again to delete everything/ }).click();
  await expect(page.getByRole("heading", { name: "Your tape is ready" })).toHaveCount(0);
}

test.describe("the Studio · delete everything", () => {
  test.setTimeout(90000);

  test("nothing left: 'Everything deleted.' and no notice", async ({ page }) => {
    await publishAndDelete(page);
    await expect(announcement(page)).toHaveText("Everything deleted.");
    await expect(notice(page)).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), LEFT_COPIES_KEY)).toBeNull();
  });

  test("a copy left: says so, keeps the id, and Try again finishes", async ({ page }) => {
    const words = leftCopiesLine([{ id: A, where: "device", kind: "unknown" }]);
    await publishAndDelete(page, () =>
      page.evaluate((libraryKey) => {
        const real = Storage.prototype.setItem;
        const w = window as unknown as { __letGo: () => void };
        w.__letGo = () => (Storage.prototype.setItem = real);
        Storage.prototype.setItem = function (key: string, value: string) {
          if (key === libraryKey) throw new DOMException("refused", "QuotaExceededError");
          real.call(this, key, value);
        };
      }, LIBRARY_KEY),
    );
    await expect(notice(page)).toContainText(words);
    await expect(announcement(page)).toHaveText(words);
    const again = notice(page).getByRole("button", { name: "Try again" });
    await expect(again).toBeFocused();
    // the draft is gone either way, and the id is the published tape's
    expect(await page.evaluate(() => localStorage.getItem("ssync-studio-draft"))).toBeNull();
    const [kept, rows] = await page.evaluate(
      ([left, library]) => [JSON.parse(localStorage.getItem(left)!), JSON.parse(localStorage.getItem(library)!)],
      [LEFT_COPIES_KEY, LIBRARY_KEY],
    );
    expect(kept).toEqual([{ id: rows[0].id, where: "device" }]);

    await again.click();
    await expect(announcement(page)).toHaveText(words);
    await expect(notice(page)).toBeVisible();

    await page.evaluate(() => (window as unknown as { __letGo: () => void }).__letGo());
    await again.click();
    await expect(notice(page)).toHaveCount(0);
    await expect(announcement(page)).toHaveText("The copy that was left is deleted now.");
    await expect(page.locator('[data-studio-tool="photo"]')).toBeFocused();
    const [after, library] = await page.evaluate(
      (keys) => keys.map((k) => localStorage.getItem(k)),
      [LEFT_COPIES_KEY, LIBRARY_KEY],
    );
    expect(after).toBeNull();
    expect(JSON.parse(library!)).toEqual([]);
  });

  test("an online copy left on an earlier visit is offered again; hiding it keeps its id", async ({ page }) => {
    await page.addInitScript(
      ([key, id]) => localStorage.setItem(key, JSON.stringify([{ id, where: "cloud" }])),
      [LEFT_COPIES_KEY, A],
    );
    await page.goto("/studio");
    await expect(notice(page)).toContainText(LEFT_FROM_BEFORE);
    await notice(page).getByRole("button", { name: "Try again" }).click();
    // this build has no cloud to ask, so it still may be there
    await expect(notice(page)).toContainText("an online copy may still be there");
    await notice(page).getByRole("button", { name: "Hide this message" }).click();
    await expect(notice(page)).toHaveCount(0);
    expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), LEFT_COPIES_KEY))!)).toEqual([
      { id: A, where: "cloud" },
    ]);
  });
});

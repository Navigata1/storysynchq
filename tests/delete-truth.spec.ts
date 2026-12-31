/**
 * "Everything deleted." is said only when it is true (PRIVACY.md rule 2).
 *
 * The cloud's answers are stand-ins, on the Node side: the build under test has no cloud. In the
 * browser, a copy that cannot be removed is a browser that refuses to write its library back.
 */
import { expect, test, type Page } from "@playwright/test";
import { CloudError, deleteBooks, deleteCloudCopy, saveLocalBook } from "../src/lib/cloud-storage";
import { isDeviceOnly, LIBRARY_KEY } from "../src/lib/device-library";
import { undeletedLine } from "../src/components/studio/undeleted";
import { restoreDraft, seedStudioDraft } from "./fixtures/helpers";

const ID = "0b7f6c3e-2a1d-4e59-8c70-9f4e3d2b1a60";

function cloud(answer: { rows?: number; fails?: unknown; signedIn?: boolean }) {
  const asked: string[] = [];
  return {
    asked,
    revokeLinks: async () => void asked.push("links"),
    deleteRow: async () => {
      asked.push("row");
      if (answer.fails) throw answer.fails;
      return answer.rows ?? 0;
    },
    signedIn: async () => answer.signedIn ?? false,
  };
}

const kindOf = (work: Promise<unknown>) => work.then(() => "gone", (err) => (err instanceof CloudError ? err.kind : String(err)));

test.describe("deleteCloudCopy · resolves only when no copy is left", () => {
  test("the row goes, its links first", async () => {
    const c = cloud({ rows: 1 });
    expect(await kindOf(deleteCloudCopy(ID, false, c))).toBe("gone");
    expect(c.asked).toEqual(["links", "row"]);
  });

  test("links that cannot be revoked do not stop the row, which takes them along", async () => {
    const c = { ...cloud({ rows: 1 }), revokeLinks: async () => Promise.reject(new Error("no")) };
    expect(await kindOf(deleteCloudCopy(ID, false, c))).toBe("gone");
  });

  test("nobody signed in: no rows and no error is not a delete", async () => {
    expect(await kindOf(deleteCloudCopy(ID, false, cloud({ rows: 0, signedIn: false })))).toBe("auth");
  });

  test("signed in and nothing there: it was already gone", async () => {
    expect(await kindOf(deleteCloudCopy(ID, false, cloud({ rows: 0, signedIn: true })))).toBe("gone");
  });

  test("a tape that was only ever on this device leaves nothing to find in the cloud", async () => {
    expect(await kindOf(deleteCloudCopy(ID, true, cloud({ rows: 0 })))).toBe("gone");
  });

  test("the cloud out of reach, or refusing", async () => {
    expect(await kindOf(deleteCloudCopy(ID, false, cloud({ fails: new TypeError("Failed to fetch") })))).toBe("network");
    expect(await kindOf(deleteCloudCopy(ID, false, cloud({ fails: { code: "42501", message: "permission denied" } })))).toBe("permission");
  });

  test("an id no cloud row can have is not sent", async () => {
    const c = cloud({});
    expect(await kindOf(deleteCloudCopy("local-1f", false, c))).toBe("gone");
    expect(c.asked).toEqual([]);
  });
});

test.describe("deleteBooks · every copy is tried, and what is left comes back", () => {
  test("a failure in the middle blocks nothing and is returned with its reason", async () => {
    const tried: string[] = [];
    const left = await deleteBooks(["a", "b", { id: "c", kind: "network", onlyHere: true }], async (id, onlyHere) => {
      tried.push(`${id}:${onlyHere}`);
      if (id === "b") throw new CloudError("network", "no");
    });
    expect(tried).toEqual(["a:false", "b:false", "c:true"]);
    expect(left).toEqual([{ id: "b", kind: "network", onlyHere: false }]);
    expect(await deleteBooks(["a"], async () => {})).toEqual([]);
  });

  test("a copy kept here in place of a cloud one is not taken for a tape that was only here", () => {
    const store = new Map<string, string>();
    const g = globalThis as unknown as { window?: unknown };
    const before = g.window;
    g.window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } };
    try {
      const book = { title: "t" } as Parameters<typeof saveLocalBook>[0];
      const here = saveLocalBook(book).id;
      saveLocalBook(book, ID); // the id its cloud row has
      saveLocalBook(book, ID); // and once more
      expect(isDeviceOnly(here)).toBe(true);
      expect(isDeviceOnly(ID)).toBe(false);
      expect(isDeviceOnly("unknown")).toBe(false);
    } finally {
      g.window = before;
    }
  });

  test("the words fit the reason, and never claim a cloud copy that was not seen", () => {
    expect(undeletedLine([{ id: "a", kind: "device" }])).toContain("still on this device");
    expect(undeletedLine([{ id: "a", kind: "auth" }])).toContain("nobody is signed in");
    expect(undeletedLine([{ id: "a", kind: "network" }])).toContain("could not be reached");
    for (const kind of ["auth", "network", "permission", "unknown"] as const) {
      expect(undeletedLine([{ id: "a", kind }])).toMatch(/^Not everything is deleted yet\. A copy may still be in the cloud library/);
    }
  });
});

test.describe("the studio · a delete that could not reach every copy", () => {
  test.setTimeout(90000);

  /** Publish the draft on this device, then delete it while the browser refuses to write the library. */
  async function deleteWhileStuck(page: Page) {
    await page.addInitScript((key) => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === key && sessionStorage.getItem("stuck")) throw new DOMException("no", "QuotaExceededError");
        write.call(this, k, v);
      };
    }, LIBRARY_KEY);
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
    await page.evaluate(() => sessionStorage.setItem("stuck", "1"));
    await page.getByRole("button", { name: "Pull the tape out — delete everything", exact: true }).click();
    await page.getByRole("button", { name: /Tap again to delete everything/ }).click();
  }

  const copies = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]").length, LIBRARY_KEY);

  test("it says so, remembers across a visit, and Try again finishes the job", async ({ page }) => {
    await deleteWhileStuck(page);
    const note = page.locator('[data-studio="undeleted-note"]');
    const said = page.locator('[data-studio="announcement"]');
    await expect(note).toContainText("Not everything is deleted yet. A saved copy is still on this device");
    await expect(said).toHaveText("The story is off this screen. Not everything is deleted yet.");
    expect(await copies(page)).toBe(1);

    await note.getByRole("button", { name: "Try again" }).click();
    await expect(said).toHaveText("Not everything is deleted yet.");
    await expect(note).toBeVisible();

    await page.reload();
    await expect(note, "still offered on the next visit").toBeVisible();
    const kept = await page.evaluate(() => localStorage.getItem("ssync-undeleted")!);
    expect(Object.keys(JSON.parse(kept)[0]).sort(), "only the id and the reason are remembered").toEqual(["id", "kind", "onlyHere"]);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide).toBeLessThanOrEqual(0);
    const again = note.getByRole("button", { name: "Try again" });
    expect((await again.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await page.evaluate(() => sessionStorage.removeItem("stuck"));
    await again.click();
    await expect(said).toHaveText("Everything deleted.");
    await expect(note).toHaveCount(0);
    await expect(page.locator('[data-studio-tool="photo"]')).toBeFocused();
    expect(await copies(page)).toBe(0);
    expect(await page.evaluate(() => localStorage.getItem("ssync-undeleted"))).toBeNull();
  });
});

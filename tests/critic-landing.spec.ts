/**
 * CRITIC probe for WP-L — /protocol, and what `/` and /protocol both owe
 * (docs/10x-plan.md §3 WP-L, gaps G8 and G9). The probes of the old landing's
 * "insert the tape" went with that page (contract A21); what they stood for is
 * held for the new one by tests/front-page.spec.ts.
 *
 * Written blind by the WP-L critic: it re-derives every bar item from the
 * running app rather than trusting the builder's own spec. Deliberate
 * differences from tests/wp-landing.spec.ts:
 *   · the seven layer names are read out of the raw <text> nodes of the SVG,
 *     not off a data attribute the builder controls;
 *   · the packed container is checked for *residual* http(s)/data URLs — the
 *     "inline the images" half of the bar, which a passing ZIP alone does not
 *     prove;
 *   · both /protocol and `/` are checked for horizontal overflow at the
 *     project viewport (375px on mobile).
 *
 * Screenshots for a human: tests/screenshots/critic-landing-*.png with
 * UPDATE_SCREENSHOTS=1, else the test's output folder (tests/fixtures/evidence.ts)
 */

import { expect, test, type Page } from "@playwright/test";
import fs from "fs";
import os from "os";
import path from "path";
import { unzipSync, strFromU8 } from "fflate";
import { evidencePath } from "./fixtures/evidence";

/** docs/design-direction.md §9.4 — hard-coded here so the test can fail. */
const SEVEN_LAYERS = ["Metadata", "Visual", "Text", "Voice", "Sound", "Behavior", "Signature"];

function shot(page: Page, name: string, fullPage = false) {
  return page.screenshot({
    path: evidencePath(`${name}-${test.info().project.name}.png`, { dir: "tests/screenshots" }),
    fullPage,
  });
}

test.describe("CRITIC · WP-L /protocol", () => {
  test("draws all seven layers as real inline-SVG text", async ({ page }) => {
    await page.goto("/protocol");

    const svg = page.locator("svg.pr-packet-svg");
    await expect(svg).toBeVisible();
    expect(await svg.evaluate((el) => el.namespaceURI)).toBe("http://www.w3.org/2000/svg");

    // Read every text node the SVG paints — no builder-owned hook involved.
    const texts = await svg.evaluate((el) =>
      Array.from(el.querySelectorAll("text")).map((t) => (t.textContent ?? "").trim()),
    );
    for (const name of SEVEN_LAYERS) {
      expect(texts, `layer "${name}" must be painted in the packet diagram`).toContain(name);
    }
    // …and in the order the protocol names them.
    const order = texts.filter((t) => SEVEN_LAYERS.includes(t));
    expect(order).toEqual(SEVEN_LAYERS);

    // The legend under the diagram must explain the same seven.
    for (const name of SEVEN_LAYERS) {
      await expect(page.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    }

    await page.locator("figure.pr-packet").scrollIntoViewIfNeeded();
    await shot(page, "critic-landing-packet");
    await shot(page, "critic-landing-protocol-full", true);
  });

  test("carries the codec rule, the container layout and working spec links", async ({ page }) => {
    await page.goto("/protocol");

    await expect(page.getByRole("heading", { name: /codec rule/i })).toBeVisible();
    const rule = page.locator(".pr-rule");
    await expect(rule).toContainText("MUST");
    await expect(rule).toContainText("MUST NOT");
    await expect(rule).toContainText(/aac/i);

    const tree = page.locator(".pr-tree");
    await expect(tree).toContainText("manifest.json");
    await expect(tree).toContainText("assets/");

    for (const href of ["/protocol/v1.schema.json", "/protocol/v2.schema.json"]) {
      await expect(page.locator(`a[href="${href}"]`).first()).toBeVisible();
      const res = await page.request.get(href);
      expect(res.ok(), `${href} must resolve`).toBeTruthy();
      const body = JSON.parse(await res.text()) as Record<string, unknown>;
      expect(Object.keys(body).length, `${href} must be a real schema document`).toBeGreaterThan(0);
    }
    await expect(
      page.locator('a[href*="docs/format-spec.md"]').first(),
      "the full specification must be one click away",
    ).toBeVisible();

    await page.locator(".pr-rule").scrollIntoViewIfNeeded();
    await shot(page, "critic-landing-codec");
  });

  test("the download button emits a .storysync whose assets are bundled, not linked", async ({
    page,
  }, testInfo) => {
    await page.goto("/protocol");
    const button = page.locator('[data-protocol="download-demo"]');
    await expect(button).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 25000 }),
      button.click(),
    ]);

    const suggested = download.suggestedFilename();
    expect(suggested.endsWith(".storysync"), `suggested filename was "${suggested}"`).toBeTruthy();

    const file = testInfo.outputPath(suggested);
    await download.saveAs(file);
    const bytes = new Uint8Array(fs.readFileSync(file));
    expect(Array.from(bytes.slice(0, 4)), "must be a ZIP").toEqual([0x50, 0x4b, 0x03, 0x04]);

    const entries = unzipSync(bytes);
    const manifestText = strFromU8(entries["manifest.json"]);
    const manifest = JSON.parse(manifestText) as {
      version: string;
      pages: Array<{ id: number; illustration?: { url?: string } }>;
    };
    expect(manifest.version, "the container must declare v2").toBe("2.0");

    // The inlining half of the bar: no *media* reference may still point out of
    // the container — neither at the origin it was fetched from nor at a fat
    // data: URL left in the JSON. (signature.qrCode.data is a share link, not
    // media, and legitimately stays a URL.)
    expect(manifestText, "images must be bundled, not linked back to the site").not.toContain(
      "/demo/images/",
    );
    expect(manifestText, "data: URLs must be extracted into assets/").not.toContain("data:image");
    const mediaUrls = JSON.stringify(manifest.pages);
    expect(mediaUrls).not.toMatch(/"(url|audioUrl)"\s*:\s*"(https?:|data:)/);

    let illustrated = 0;
    for (const p of manifest.pages) {
      const url = p.illustration?.url;
      if (!url) continue;
      illustrated += 1;
      expect(url.startsWith("assets/"), `page ${p.id} → ${url}`).toBeTruthy();
      const asset = entries[url];
      expect(asset, `${url} must be inside the container`).toBeTruthy();
      // Real image bytes: JPEG (FF D8 FF) or PNG (89 P N G).
      const magic = Array.from(asset.slice(0, 3));
      const jpeg = magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
      const png = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e;
      expect(jpeg || png, `${url} should be a decodable image`).toBeTruthy();
      expect(asset.length, `${url} should not be a stub`).toBeGreaterThan(2048);
    }
    expect(illustrated, "the demo tape must carry illustrations").toBeGreaterThanOrEqual(5);

    await expect(page.locator('[data-protocol="download-status"]')).toContainText(".storysync");
    await page.locator(".pr-take").scrollIntoViewIfNeeded();
    await shot(page, "critic-landing-download");
  });

  test("no horizontal overflow at the project viewport (landing hero and /protocol)", async ({
    page,
  }) => {
    for (const route of ["/", "/protocol"]) {
      await page.goto(route);
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      expect(
        overflow.scrollW,
        `${route} overflows sideways: scrollWidth ${overflow.scrollW} vs viewport ${overflow.innerW}`,
      ).toBeLessThanOrEqual(overflow.innerW + 2);
    }
  });
});

/* ===========================================================================
   Round-2 falsification probes — the failure modes a passing round-1 gate
   would not have caught: a second download, and a clean console on both
   routes.
   ========================================================================= */

test.describe("CRITIC · WP-L round 2: try to break it", () => {
  test("the demo can be packed twice in a row", async ({ page }) => {
    await page.goto("/protocol");
    const button = page.locator('[data-protocol="download-demo"]');

    for (const attempt of [1, 2]) {
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 25000 }),
        button.click(),
      ]);
      expect(
        download.suggestedFilename().endsWith(".storysync"),
        `attempt ${attempt} suggested "${download.suggestedFilename()}"`,
      ).toBeTruthy();
      await expect(button, `attempt ${attempt} left the button disabled`).toBeEnabled({
        timeout: 10000,
      });
    }
  });

  test("neither route logs a console error or throws", async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(`pageerror: ${e}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(`console.error: ${msg.text()}`);
    });

    for (const route of ["/", "/protocol"]) {
      await page.goto(route);
      await expect(page.locator("main, .ls-root, .pr-root").first()).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(page.locator("footer").first()).toBeVisible();
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("the packed tape really plays: download it, drop it on the reader", async ({ page }) => {
    await page.goto("/protocol");
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 25000 }),
      page.locator('[data-protocol="download-demo"]').click(),
    ]);
    // Deliberately an ASCII path: Chromium silently attaches nothing when a
    // file is handed to an <input type=file> from a path containing the "·"
    // in this suite's test names.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ssync-critic-"));
    const file = path.join(dir, "roundtrip.storysync");
    await download.saveAs(file);
    expect(fs.statSync(file).size, "the packed tape must have bytes").toBeGreaterThan(1024);

    // The claim on the page is "drop it back on the reader and it plays".
    // Take it literally: the Read Room unpacks this container locally.
    await page.goto("/read");
    const input = page.locator('input[type="file"]');
    await expect(input).toHaveCount(1);
    // Retry until React has hydrated and owns the change handler (no long
    // sleeps). Each attempt uses a distinct copy: React suppresses a change
    // event when the input's value string has not changed.
    let attempt = 0;
    await expect(async () => {
      attempt += 1;
      const copy = path.join(dir, `roundtrip-${attempt}.storysync`);
      fs.copyFileSync(file, copy);
      await input.setInputFiles(copy);
      await expect(input).toHaveCount(0, { timeout: 2000 });
    }).toPass({ timeout: 20000 });

    // It is a playing tape, not just a parsed file: it opens on its Tap to
    // Begin cover (only the drawing shows through, as s05 draws it), and once
    // begun the illustration and the first page's words are on screen.
    await page.getByRole("button", { name: /Tap to Begin/i }).click({ timeout: 15000 });
    await expect(page.getByRole("img", { name: /tiny star shining brighter/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText("Once", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/01\s*\/\s*08/)).toBeVisible();
    await shot(page, "critic-landing-roundtrip");
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test("/protocol is one document: a single h1, a main landmark, named links", async ({ page }) => {
    await page.goto("/protocol");
    await shot(page, "critic-landing-protocol-hero");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);

    const unnamed = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a")).filter(
        (a) => !(a.getAttribute("aria-label") ?? a.textContent ?? "").trim(),
      ).length,
    );
    expect(unnamed, "every link on the protocol page must have an accessible name").toBe(0);
  });
});

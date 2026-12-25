/**
 * WP-L — the protocol page, and the widths `/` and /protocol must hold
 * (docs/10x-plan.md §3 WP-L, gaps G8 and G9). The checks of the old landing's
 * "insert the tape" went with that page (contract A21); what they stood for is
 * held for the new one by tests/front-page.spec.ts.
 *
 * Every bar item is checked against the running app:
 *   · /protocol's seven layer names are read out of the rendered SVG and
 *     compared against a list hard-coded here (not imported from the source,
 *     so the test can fail).
 *   · The .storysync download is caught as a real download event, saved, and
 *     unzipped: ZIP magic, manifest.json, v2.0, and every referenced asset.
 *
 * Screenshots a critic can open: tests/screenshots/wp-landing-*.png with
 * UPDATE_SCREENSHOTS=1, else the test's output folder (tests/fixtures/evidence.ts)
 */

import { expect, test, type Page } from "@playwright/test";
import fs from "fs";
import { unzipSync, strFromU8 } from "fflate";
import { validateManifest, type SsyncManifest } from "../src/lib/storysync/manifest";
import { evidencePath } from "./fixtures/evidence";

/** The seven layers of the packet model, in order (docs/design-direction.md §9.4). */
const SEVEN_LAYERS = [
  "Metadata",
  "Visual",
  "Text",
  "Voice",
  "Sound",
  "Behavior",
  "Signature",
];

/** Screenshots carry the project name, so desktop and mobile runs never clobber. */
function shot(page: Page, name: string, fullPage = false) {
  return page.screenshot({
    path: evidencePath(`${name}-${test.info().project.name}.png`, { dir: "tests/screenshots" }),
    fullPage,
  });
}

test.describe("WP-L · /protocol", () => {
  test("renders the seven-layer packet, in order, as inline SVG", async ({ page }) => {
    await page.goto("/protocol");

    const svg = page.locator(".pr-packet-svg");
    await expect(svg).toBeVisible();
    // Inline SVG, not an <img> — the diagram is text, selectable and scalable.
    expect(await svg.evaluate((el) => el.tagName.toLowerCase())).toBe("svg");

    const names = page.locator("[data-protocol-layer]");
    await expect(names).toHaveCount(7);
    expect((await names.allTextContents()).map((t) => t.trim())).toEqual(SEVEN_LAYERS);
    for (const layer of SEVEN_LAYERS) {
      await expect(page.locator(`[data-protocol-layer="${layer}"]`)).toBeVisible();
    }

    await page.locator(".pr-packet").scrollIntoViewIfNeeded();
    await shot(page, "wp-landing-protocol-packet");
    await shot(page, "wp-landing-protocol-full", true);
  });

  test("carries the codec rule, the container layout and the spec links", async ({ page }) => {
    await page.goto("/protocol");

    await expect(page.getByRole("heading", { name: /published-audio codec rule/i })).toBeVisible();
    await expect(page.getByText(/MUST NOT/).first()).toBeVisible();
    await expect(page.locator(".pr-tree")).toContainText("manifest.json");
    await expect(page.locator(".pr-tree")).toContainText("assets/");

    for (const href of ["/protocol/v1.schema.json", "/protocol/v2.schema.json"]) {
      await expect(page.locator(`a[href="${href}"]`)).toHaveCount(1);
      const response = await page.request.get(href);
      expect(response.ok(), `${href} should resolve`).toBeTruthy();
    }
    await expect(
      page.locator(
        'a[href="https://github.com/Navigata1/storysynchq/blob/main/docs/format-spec.md"]',
      ),
    ).toHaveCount(2); // hero link + footer link

    await page.locator(".pr-rule").scrollIntoViewIfNeeded();
    await shot(page, "wp-landing-protocol-codec");
  });

  test("downloads the demo as a real .storysync container", async ({ page }, testInfo) => {
    await page.goto("/protocol");

    const button = page.locator('[data-protocol="download-demo"]');
    await expect(button).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 20000 }),
      button.click(),
    ]);

    const suggested = download.suggestedFilename();
    expect(suggested.endsWith(".storysync"), `suggested filename was "${suggested}"`).toBeTruthy();

    const file = testInfo.outputPath(suggested);
    await download.saveAs(file);
    const bytes = new Uint8Array(fs.readFileSync(file));
    expect(bytes.length).toBeGreaterThan(1024);
    // ZIP local file header: "PK\x03\x04"
    expect([bytes[0], bytes[1], bytes[2], bytes[3]]).toEqual([0x50, 0x4b, 0x03, 0x04]);

    const entries = unzipSync(bytes);
    expect(Object.keys(entries)).toContain("manifest.json");
    const manifest = JSON.parse(strFromU8(entries["manifest.json"])) as SsyncManifest;
    expect(manifest.version).toBe("2.0");
    expect(validateManifest(manifest).ok).toBeTruthy();

    const assetNames = Object.keys(entries).filter((p) => p.startsWith("assets/"));
    const illustrated = manifest.pages.filter((p) => p.illustration?.url).length;
    expect(illustrated).toBeGreaterThan(0);
    expect(assetNames.length).toBeGreaterThanOrEqual(illustrated);
    for (const p of manifest.pages) {
      const url = p.illustration?.url;
      if (!url) continue;
      expect(url.startsWith("assets/"), `page ${p.id} should reference a bundled asset`).toBeTruthy();
      expect(entries[url], `${url} must exist in the container`).toBeTruthy();
      expect(entries[url].length).toBeGreaterThan(0);
    }

    await expect(page.locator('[data-protocol="download-status"]')).toContainText(".storysync");
    await page.locator(".pr-take").scrollIntoViewIfNeeded();
    await shot(page, "wp-landing-protocol-download");
  });

  /**
   * CLAUDE.md §6 and docs/design-direction.md §8: 375 px must be clean. A grid
   * item's automatic minimum size is min-content, so an un-wrappable <pre> line
   * used to widen its track and drag the whole document sideways. The code
   * blocks scroll inside themselves; the PAGE never does.
   */
  test("neither route scrolls sideways, at any width from 320 to 1440", async ({ page }) => {
    // 18 full page loads, each waiting for network idle: ~30 s on a loaded
    // dev server, which is the default per-test budget. Give the sweep its own.
    test.setTimeout(90_000);
    const widths = [320, 375, 390, 414, 768, 900, 1024, 1280, 1440];
    for (const route of ["/", "/protocol"]) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        // Settle: fonts/layout, and any scroll-driven reveal on the landing.
        await page.waitForLoadState("networkidle");
        const m = await page.evaluate(() => {
          window.scrollTo(10_000, 0); // try to drag the document sideways
          const r = {
            scrollW: document.documentElement.scrollWidth,
            bodyW: document.body.scrollWidth,
            innerW: window.innerWidth,
            scrollX: window.scrollX,
          };
          window.scrollTo(0, 0);
          return r;
        });
        expect(
          m.scrollW,
          `${route} at ${width}px: documentElement.scrollWidth ${m.scrollW} vs viewport ${m.innerW}`,
        ).toBeLessThanOrEqual(m.innerW + 2);
        expect(
          m.bodyW,
          `${route} at ${width}px: body.scrollWidth ${m.bodyW} vs viewport ${m.innerW}`,
        ).toBeLessThanOrEqual(m.innerW + 2);
        expect(
          m.scrollX,
          `${route} at ${width}px: the page could be dragged ${m.scrollX}px sideways`,
        ).toBeLessThanOrEqual(1);
      }
    }
  });

  test("the code blocks scroll themselves, keyboard-reachably, at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto("/protocol");

    for (const sel of [".pr-tree", ".pr-code"]) {
      const el = page.locator(sel);
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      expect(box, `${sel} should be laid out`).not.toBeNull();
      // Inside the viewport…
      expect(box!.x + box!.width, `${sel} right edge ${box!.x + box!.width} at 375px`).toBeLessThanOrEqual(
        376,
      );
      // …and it owns the overflow itself.
      const own = await el.evaluate((node) => ({
        overflowX: getComputedStyle(node).overflowX,
        scrollW: node.scrollWidth,
        clientW: node.clientWidth,
        tabIndex: (node as HTMLElement).tabIndex,
        label: node.getAttribute("aria-label"),
      }));
      expect(own.overflowX).toBe("auto");
      expect(own.scrollW, `${sel} should have content to scroll`).toBeGreaterThan(own.clientW);
      // WCAG 2.1.1: a scrollable region must be keyboard-reachable and named.
      expect(own.tabIndex, `${sel} must be focusable`).toBe(0);
      expect(own.label ?? "", `${sel} needs an accessible name`).not.toBe("");
    }

    // The counter-evidence a critic can open: the container sheet inside the
    // 375px viewport, its tree scrolling in place rather than dragging the page.
    await page.locator(".pr-two").scrollIntoViewIfNeeded();
    await shot(page, "wp-landing-protocol-375-container");
    await shot(page, "wp-landing-protocol-375", true);
  });
});

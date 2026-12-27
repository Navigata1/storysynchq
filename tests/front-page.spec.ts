/**
 * The front page, `/`: a rail of hang-up bags (agent_docs/decisions.md, 2026-12-25; drawn first in
 * docs/launch/1-library). It took the place of the cassette-and-deck landing, so this file holds two
 * things (contract A21):
 *
 *   · what any front page of this app owes its visitors, carried over from the old page's suites:
 *     the brand in the one heading, a plain way to every other page, a first action that is above the
 *     fold, reachable by keyboard and big enough for a thumb, stillness when stillness is asked for,
 *     a story that comes from /public, a privacy promise you can read, and nothing invented;
 *   · what this one does: the story comes off the rail and reads itself in place, page one can be
 *     recorded, eight feelings can be heard, the demo tape can really be unpacked.
 *
 * Every expected word and number is a literal here or read from the files in /public, never imported
 * from the page. The microphone is a tone made in the page, so a take goes through the real recorder,
 * the real decoder and the real player.
 */

import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const read = (...at: string[]) => fs.readFileSync(path.join(process.cwd(), ...at));
const TAPE = JSON.parse(read("public/demo/brave-little-star.ssync.json").toString()) as {
  metadata: { title: string; author: string };
  pages: { id: number; text: { content: string }; illustration?: { url: string; alt: string } }[];
};
const VOICE = JSON.parse(read("public/demo/brave-little-star.voice.json").toString()) as {
  pages: { id: number; mood: string; audioUrl: string; seconds: number; words: [number, number][] }[];
};
const PAGES = TAPE.pages.length;
const PICTURES = TAPE.pages.filter((p) => p.illustration).length;

const root = (page: Page) => page.locator('[data-landing="hang-up-bag"]');
const pressPlay = (page: Page) => page.getByRole("button", { name: "Press play", exact: true });
const player = (page: Page) => page.getByRole("group", { name: "Tape player" });
const table = (page: Page) => page.getByRole("group", { name: `${TAPE.metadata.title}, open on the table` });
const folio = (page: Page, n: number) => table(page).getByText(`Page ${n} of ${PAGES}`, { exact: true }).last();

async function open(page: Page) {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await expect(page.locator(".bags.is-awake"), "the page is awake").toHaveCount(1);
}

async function play(page: Page) {
  await pressPlay(page).click();
  await expect(root(page)).toHaveClass(/is-playing/);
  await expect(player(page).getByRole("button", { name: "Stop" })).toBeVisible();
}

/** A microphone that hums, so that there is something to hear. */
async function humInto(page: Page, { deny = false } = {}) {
  await page.addInitScript((deny) => {
    const opened: MediaStreamTrack[] = [];
    (window as unknown as { openedTracks: MediaStreamTrack[] }).openedTracks = opened;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          if (deny) throw new DOMException("Permission denied", "NotAllowedError");
          const ctx = new AudioContext();
          await ctx.resume();
          const hum = ctx.createOscillator();
          const loud = ctx.createGain();
          loud.gain.value = 0.3;
          const out = ctx.createMediaStreamDestination();
          hum.connect(loud).connect(out);
          hum.start();
          opened.push(...out.stream.getTracks());
          return out.stream;
        },
      },
    });
  }, deny);
}

/** Keep hold of the page's sound, to see it close and to interrupt it. */
async function holdTheSound(page: Page) {
  await page.addInitScript(() => {
    const made: AudioContext[] = [];
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args);
        made.push(this);
      }
    };
    (window as unknown as { sounds: AudioContext[] }).sounds = made;
  });
}

const tracks = (page: Page) =>
  page.evaluate(() => (window as unknown as { openedTracks: MediaStreamTrack[] }).openedTracks.map((t) => t.readyState));

/** Three seconds of a steady tone, as a WAV any browser can read. */
function tone(): Buffer {
  const rate = 8000;
  const wav = Buffer.alloc(44 + rate * 3 * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  [16, 1 | (1 << 16), rate, rate * 2, 2 | (16 << 16)].forEach((v, i) => wav.writeUInt32LE(v, 16 + i * 4));
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  for (let i = 0; i < rate * 3; i++) wav.writeInt16LE(Math.round(9000 * Math.sin((i / rate) * 2 * Math.PI * 220)), 44 + i * 2);
  return wav;
}

const needle = (page: Page) => page.locator(".player__meter").evaluate((el) => Number(el.style.getPropertyValue("--loud") || 0));
const said = (page: Page) => table(page).locator(".page--words").last().locator("[data-w].said, [data-w].now");

/* ================================================== what any front page owes */

test.describe("front page · what it owes its visitors", () => {
  test("one heading, and it names the brand; one main, one footer", async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle(/^StorySyncHQ/);
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveCount(1);
    await expect(heading).toBeVisible();
    await expect(heading).toHaveAccessibleName(/^StorySyncHQ\. Remember the book that came with a tape\?$/);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
  });

  test("a plain way to every other page, in this tab", async ({ page }) => {
    await open(page);
    for (const [name, href] of [
      ["Open a story", "/read"],
      ["Make one", "/studio"],
      ["Read the format", "/protocol"],
      ["Classic site", "/classic"],
    ] as const) {
      const link = page.getByRole("link", { name, exact: true }).first();
      await expect(link, `${name} can be seen at this size`).toBeVisible();
      await expect(link).toHaveAttribute("href", href);
      expect(await link.getAttribute("target"), `${name} opens in this tab`).toBeNull();
    }
    for (const [name, url] of [
      ["Open a story", /\/read$/],
      ["Make one", /\/studio$/],
      ["Read the format", /\/protocol$/],
    ] as const) {
      await page.getByRole("link", { name, exact: true }).first().click();
      await page.waitForURL(url);
      await expect(page.locator("h1, [data-sk]").filter({ visible: true }).first()).toBeVisible();
      await page.goBack();
      await expect(pressPlay(page)).toBeVisible();
    }
  });

  test("the first screen holds the headline and the first action, at every size", async ({ page }) => {
    test.setTimeout(60_000);
    for (const [width, height] of [[1440, 900], [1280, 720], [1080, 675], [768, 1024], [414, 896], [390, 844], [375, 812], [320, 640], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await open(page);
      const line = page.getByText("StorySync makes them again.");
      for (const [what, thing] of [["headline", page.getByRole("heading", { level: 1 })], ["the line under it", line], ["Press play", pressPlay(page)]] as const) {
        const box = (await thing.boundingBox())!;
        expect(box.y, `${width}x${height}: ${what} starts on screen`).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, `${width}x${height}: ${what} ends on screen`).toBeLessThanOrEqual(height);
        if (what === "Press play") expect(box.height, `${width}x${height}: a thumb's height`).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test("the labels on the bags can be read, and a slip that comes up shows all its words", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    for (const [width, height] of [[320, 568], [375, 553], [390, 664], [390, 844], [640, 400], [844, 390], [600, 800], [768, 1024], [1024, 768], [1100, 800], [1280, 620], [1366, 650], [1440, 560], [1440, 900], [2560, 1300]]) {
      await page.setViewportSize({ width, height });
      const { small, cut } = await page.locator(".bags").evaluate((bags) => ({
        small: [...bags.querySelectorAll<SVGTextElement>(".typed")]
          .filter((text) => text.getBoundingClientRect().width)
          .map((text) => parseFloat(getComputedStyle(text).fontSize) * text.getScreenCTM()!.a)
          .filter((size) => size < 11.9),
        cut: [...bags.querySelectorAll<HTMLElement>(".wish")]
          .filter((box) => box.clientHeight && (box.firstElementChild as HTMLElement).offsetHeight > box.clientHeight)
          .map((box) => box.textContent),
      }));
      expect(small, `${width}x${height}: labels under 12px`).toEqual([]);
      expect(cut, `${width}x${height}: slips that lose words`).toEqual([]);
    }
  });

  test("the name and the menu keep clear of each other at every width", async ({ page }) => {
    await open(page);
    for (const height of [390, 900]) {
      for (let width = 320; width <= 1440; width += 20) {
        await page.setViewportSize({ width, height });
        const row = await page.locator("header").first().evaluate((header) => {
          const at = [...header.querySelectorAll("a")].filter((a) => a.offsetParent).map((a) => a.getBoundingClientRect());
          return { gap: Math.min(...at.slice(1).map((box, i) => box.left - at[i].right)), tall: Math.max(...at.slice(1).map((box) => box.height)) };
        });
        expect(row.gap, `${width}x${height}: room between neighbours`).toBeGreaterThanOrEqual(15);
        expect(row.tall, `${width}x${height}: no link breaks over two lines`).toBeLessThan(50);
      }
    }
  });

  test("keyboard: Press play within eight Tabs, ringed, and Enter plays; Escape hangs it back up", async ({ page }) => {
    await open(page);
    let tabs = 0;
    do {
      await page.keyboard.press("Tab");
      tabs++;
      const on = await page.evaluate(() => {
        const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement!);
        return { name: document.activeElement!.textContent, style: outlineStyle, width: parseFloat(outlineWidth) };
      });
      expect(on.style, `${on.name}: ringed`).not.toBe("none");
      expect(on.width, `${on.name}: ringed`).toBeGreaterThanOrEqual(2);
    } while (tabs < 8 && !(await pressPlay(page).evaluate((el) => el === document.activeElement)));
    await expect(pressPlay(page)).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(root(page)).toHaveClass(/is-playing/);
    await expect(player(page).getByRole("button", { name: "Stop" }), "the hand is on the player").toBeFocused();
    await page.keyboard.press("Escape");
    await expect(root(page)).not.toHaveClass(/is-playing/);
    await expect(pressPlay(page), "and back where it was").toBeFocused();
  });

  test("the skip link goes straight to the story", async ({ page }) => {
    await open(page);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to the story" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(pressPlay(page), "past the menu").toBeFocused();
  });

  test("in a very low window the player is out of sight, so the bar at the bottom offers the Stop", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await open(page);
    await play(page);
    const stop = page.getByRole("button", { name: "Stop the story" });
    await expect(stop).toBeInViewport({ timeout: 3000 });
    const bar = (await stop.boundingBox())!;
    await page.mouse.click(bar.x + bar.width / 2, bar.y + bar.height / 2); // where it is, without a scroll
    await expect(root(page)).not.toHaveClass(/is-playing/);
  });

  test("reduced motion: nothing moves, everything is there before a scroll, and it still plays", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    expect(await moving(), "at rest").toBe(0);
    const faint = await page.locator("h2, h3, footer p").evaluateAll((all) =>
      all.filter((el) => {
        for (let n: Element | null = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) return !el.closest("[inert]");
        return false;
      }).map((el) => el.textContent),
    );
    expect(faint, "waiting for a scroll to appear").toEqual([]);
    await play(page);
    expect(await moving(), "with the book on the table").toBe(0);
    await expect(folio(page, 1)).toBeVisible();
    await player(page).getByRole("button", { name: "Turn" }).click();
    await expect(folio(page, 2)).toBeVisible();
    expect(await moving(), "after a turn").toBe(0);
  });

  test("nothing on the table covers anything else, whatever the shape of the window", async ({ page }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await play(page);
    for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [860, 800], [800, 800], [720, 790], [700, 640], [834, 1194], [768, 1024], [1024, 1366], [430, 932], [375, 812], [844, 390], [667, 375]]) {
      await page.setViewportSize({ width, height });
      const covered = await page.locator(".set").evaluate((set) => {
        const parts = [".boards", ".player", ".scrap", ".hangup"].map((q) => [q, set.querySelector(q)!.getBoundingClientRect()] as const);
        return parts.flatMap(([a, x], i) =>
          parts.slice(i + 1).flatMap(([b, y]) => {
            // a key's box is a little larger than what you see of it
            const wide = Math.min(x.right, y.right) - Math.max(x.left, y.left);
            const high = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
            return wide > 4 && high > 4 ? [`${a} and ${b}: ${Math.round(wide)}x${Math.round(high)}`] : [];
          }),
        );
      });
      expect(covered, `${width}x${height}`).toEqual([]);
    }
  });

  test("a high-contrast theme still shows the word being read, and the faders", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    await open(page);
    await play(page);
    const words = table(page).locator(".page--words").last();
    await expect(words.locator(".now")).toHaveCount(1, { timeout: 5000 });
    const lit = await words.evaluate((el) => {
      const back = (q: string) => getComputedStyle(el.querySelector(q)!).backgroundColor;
      return { now: back(".now"), next: back("[data-w]:not(.now, .said)") };
    });
    expect(lit.now).not.toBe(lit.next);
    expect(await player(page).getByRole("slider", { name: "Voice" }).evaluate((el) => getComputedStyle(el).appearance)).toBe("auto");
    const wave = await page.locator(".bars i").first().evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(document.body).backgroundColor]);
    expect(wave[0], "the wave shows against the page").not.toBe(wave[1]);
  });

  test("it asks early only for the faces it uses", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator('head link[rel="preload"][as="font"]').count()).toBeLessThanOrEqual(3);
  });

  test("a double press starts one story and does not stop it again", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await open(page);
    const box = (await pressPlay(page).boundingBox())!;
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(900);
    await expect(root(page)).toHaveClass(/is-playing/);
    await expect(folio(page, 1)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("leaving lets the sound go, and coming back finds a page that plays", async ({ page }) => {
    await holdTheSound(page);
    await open(page);
    await play(page);
    await page.locator("footer").getByRole("link", { name: "Reader" }).click();
    await page.waitForURL(/\/read$/);
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { sounds: AudioContext[] }).sounds.map((s) => s.state)))
      .toEqual(["closed"]);
    await page.goBack();
    await expect(page.locator(".bags.is-awake")).toHaveCount(1);
    await expect(root(page)).not.toHaveClass(/is-playing/);
    await play(page);
  });

  test("the promises: no ads, no trackers, a privacy page, and a way to read them", async ({ page }) => {
    await open(page);
    const promise = page.locator("footer").getByText("No ads and no trackers. What you record on this page never leaves it.");
    await expect(promise).toBeVisible();
    await expect(page.locator("footer").getByRole("link", { name: "Privacy" })).toHaveAttribute("href", /\/PRIVACY\.md$/);
    await expect(page.locator("footer").getByText(/Island Development Crew LLC/)).toBeVisible();
    const ratio = await promise.evaluate((el) => {
      const colour = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const light = (rgb: number[]) => {
        const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [a, b] = [colour(getComputedStyle(el).color), colour(getComputedStyle(el.closest("footer")!).backgroundColor)].map(light).sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    });
    expect(ratio, "the promise is easy to read").toBeGreaterThanOrEqual(4.5);
  });

  test("nothing invented: no audience, no codec, no link shape that does not exist", async ({ page }) => {
    await open(page);
    const words = await page.locator("body").innerText();
    expect(words).not.toMatch(/\d[\d,.]*\s*(k|m|%|\+)?\s*(families|people|parents|teachers|schools|classrooms|users|downloads|stars|stories made)/i);
    expect(words).not.toMatch(/AAC|M4A|studio quality|award/i); // the house tape makes no claim about its codec here
    expect(await page.locator('a[href*="/s/"]').count()).toBe(0);
    await expect(page.locator("#bag").getByRole("cell", { name: `${PICTURES} pictures` })).toBeVisible();
    await expect(page.locator("#bag").getByRole("cell", { name: `${PAGES} readings` })).toBeVisible();
  });

  test("the other pages keep their own look after a visit here", async ({ page }) => {
    const look = () => page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const heading = getComputedStyle(document.querySelector("h1, h2")!);
      return [getComputedStyle(document.documentElement).scrollBehavior, body.backgroundColor, body.fontFamily, heading.fontFamily, heading.fontSize];
    });
    for (const [link, url] of [["Open a story", "/read"], ["Read the format", "/protocol"]] as const) {
      await page.goto(url);
      await expect(page.locator("h1, h2").first()).toBeVisible();
      const alone = await look();
      await open(page);
      await page.getByRole("link", { name: link, exact: true }).first().click();
      await page.waitForURL(`**${url}`);
      await expect(page.locator(".landing")).toHaveCount(0);
      await expect(page.locator("h1, h2").first()).toBeVisible();
      expect(await look(), `${url} after the front page`).toEqual(alone);
    }
  });
});

/* ============================================================ the story */

test.describe("front page · the bag comes off the rail", () => {
  test("Press play: the book opens and reads itself, word by word, and turns its own page", async ({ page }) => {
    await open(page);
    await expect(table(page)).toBeHidden();
    await play(page);
    await expect(page).toHaveURL(/\/$/); // here, not on another page
    await expect(folio(page, 1)).toBeVisible();
    const words = table(page).locator(".page--words").last();
    await expect(words).toContainText("Once upon a time, in a sky full of stars");

    // the words are read in order: the lit one is always the first that has not been said
    const lit = words.locator("[data-w].now");
    await expect(lit).toHaveCount(1, { timeout: 5000 });
    const first = Number(await lit.getAttribute("data-w"));
    await expect.poll(async () => Number((await lit.count()) ? await lit.getAttribute("data-w") : -1), { timeout: 5000 }).toBeGreaterThan(first + 1);
    expect(await words.locator("[data-w]").evaluateAll((all) => all.map((w) => w.className).join(",").replace(/said,/g, ""))).toMatch(/^now(,+|$)/);

    // and the page turns by itself when it is read out
    await expect(folio(page, 2)).toBeVisible({ timeout: (VOICE.pages[0].seconds + 6) * 1000 });
    await expect(root(page)).toHaveClass(/is-playing/);
  });

  test("the player's keys and the arrows turn the pages; Stop stops; hanging it up keeps the place", async ({ page }) => {
    await open(page);
    await play(page);
    const key = (name: string) => player(page).getByRole("button", { name });
    await expect(key("Back")).toHaveAttribute("aria-disabled", "true");
    await key("Turn").click();
    await expect(folio(page, 2)).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(folio(page, 3)).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(folio(page, 2)).toBeVisible();
    await key("Stop").click();
    await expect(key("Play")).toBeVisible();
    await expect(root(page)).not.toHaveClass(/is-playing/);

    await page.getByRole("button", { name: "Hang it back up" }).click();
    await expect(pressPlay(page)).toBeFocused();
    await expect(table(page)).toBeHidden();
    await play(page);
    await expect(folio(page, 2)).toBeVisible();
  });

  test("the last page hands the book over: read page one, or play it again", async ({ page }) => {
    await open(page);
    await play(page);
    for (let n = 2; n <= PAGES; n++) {
      await player(page).getByRole("button", { name: "Turn" }).click();
      await expect(folio(page, n)).toBeVisible();
    }
    await expect(player(page).getByRole("button", { name: "Turn" })).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("heading", { name: "Now you read it." })).toBeVisible();
    const again = table(page).getByRole("button", { name: "Play it again" });
    await expect(again).toBeVisible({ timeout: (VOICE.pages[PAGES - 1].seconds + 8) * 1000 });
    await expect(table(page).getByRole("link", { name: "Read page one" })).toHaveAttribute("href", "#yours");
    await again.click();
    await expect(folio(page, 1)).toBeVisible();
    await expect(root(page)).toHaveClass(/is-playing/);
  });

  test("whatever plays can be stopped from wherever you are", async ({ page }) => {
    await open(page);
    const stop = page.getByRole("button", { name: "Stop the story" });
    await expect(stop).toBeHidden();
    await play(page);
    await expect(stop, "the player is in view: one Stop is enough").toBeHidden();
    await page.locator("#parents").scrollIntoViewIfNeeded();
    await expect(stop).toBeVisible();
    await stop.click();
    await expect(root(page)).not.toHaveClass(/is-playing/);
    await expect(stop).toBeHidden();
  });

  test("if the phone takes the sound away, the story goes on when it comes back", async ({ page }) => {
    await holdTheSound(page);
    await open(page);
    await play(page);
    await expect(said(page).nth(1)).toBeAttached({ timeout: 8000 });
    await page.evaluate(() => (window as unknown as { sounds: AudioContext[] }).sounds[0].suspend());
    const before = await said(page).count();
    await expect.poll(() => said(page).count(), { timeout: 8000 }).toBeGreaterThan(before + 1);
    await expect(root(page)).toHaveClass(/is-playing/);
  });

  test("the story comes from /public: no title, author or sentence is typed into the page's code", () => {
    const dir = path.join(process.cwd(), "src/components/landing");
    const files = [dir, path.join(process.cwd(), "src/components/studio-kit")].flatMap((from) =>
      fs.readdirSync(from).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => path.join(from, f)),
    );
    expect(files.length).toBeGreaterThan(20);
    const typed = [TAPE.metadata.title, ...TAPE.pages.map((p) => p.text.content.slice(0, 40))];
    for (const file of [...files, path.join(process.cwd(), "src/app/page.tsx")]) {
      const source = fs.readFileSync(file, "utf8");
      for (const words of typed) expect(source.includes(words), `${path.basename(file)} types "${words}"`).toBe(false);
    }
    expect(fs.readFileSync(path.join(dir, "story.ts"), "utf8")).toContain("public/demo/brave-little-star.ssync.json");
  });

  test("the page brings its story with it, and the other pages do not fetch this one ahead of time", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (request) => asked.push(new URL(request.url()).pathname));
    await open(page);
    await page.waitForLoadState("networkidle");
    expect(asked.filter((file) => file.endsWith(".ssync.json")), "the manifest is read when the site is built").toEqual([]);
    for (const other of ["/read", "/protocol", "/studio"]) {
      asked.length = 0;
      await page.goto(other);
      await page.waitForLoadState("networkidle");
      expect(asked.filter((file) => file === "/"), `${other} asks for the front page`).toEqual([]);
    }
  });

  test("the house reading fits the story: a voice for every page, AAC, and a time for every word", () => {
    expect(VOICE.pages.map((p) => p.id)).toEqual(TAPE.pages.map((p) => p.id));
    for (const [i, voice] of VOICE.pages.entries()) {
      const audio = read("public", voice.audioUrl);
      expect(audio.subarray(4, 8).toString("latin1"), `${voice.audioUrl} is an MP4 file`).toBe("ftyp");
      expect(audio.includes("mp4a"), `${voice.audioUrl} holds AAC`).toBe(true);
      const words = TAPE.pages[i].text.content.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
      expect(voice.words.length, `page ${voice.id}: a time for each word`).toBe(words.length);
      let at = 0;
      for (const [from, to] of voice.words) {
        expect(from, `page ${voice.id}: in order`).toBeGreaterThanOrEqual(at - 0.001);
        expect(to).toBeGreaterThan(from);
        at = from;
      }
      expect(voice.words.at(-1)![1]).toBeLessThanOrEqual(voice.seconds + 0.05);
    }
  });
});

/* The service worker would answer for the voice before a route could, so it stays out of these. */
test.describe("front page · the voice itself", () => {
  test.use({ serviceWorkers: "block" });

  test("the voice is heard: the needle follows it", async ({ page }) => {
    await page.route("**/demo/voice/*.m4a", (route) => route.fulfill({ contentType: "audio/wav", body: tone() }));
    await open(page);
    expect(await needle(page)).toBe(0);
    await play(page);
    await expect.poll(() => needle(page), { timeout: 8000, intervals: [50] }).toBeGreaterThan(0.1);
    await player(page).getByRole("button", { name: "Stop" }).click();
    await expect.poll(() => needle(page)).toBe(0);
  });

  test("no voice to be had: the words keep time in silence, and it is asked for again on the next visit", async ({ page }) => {
    const asked: string[] = [];
    await page.route("**/demo/voice/*.m4a", (route) => {
      asked.push(route.request().url().split("/").pop()!);
      return route.abort();
    });
    await open(page);
    await play(page);
    await expect(said(page).nth(3)).toBeAttached({ timeout: 8000 });
    expect(asked).toContain("narration-1.m4a");
    expect(await needle(page), "silence, and the needle says so").toBe(0);

    const times = () => asked.filter((file) => file === "narration-2.m4a").length;
    await player(page).getByRole("button", { name: "Turn" }).click();
    await expect(folio(page, 2)).toBeVisible();
    await expect(said(page).nth(1)).toBeAttached({ timeout: 8000 });
    const first = times();
    await player(page).getByRole("button", { name: "Back" }).click();
    await expect(folio(page, 1)).toBeVisible();
    await player(page).getByRole("button", { name: "Turn" }).click();
    await expect(folio(page, 2)).toBeVisible();
    await expect.poll(times, { message: "one lost connection does not silence the page for good" }).toBeGreaterThan(first);
  });

  test("a voice that never arrives does not hold the story for ever, nor the page after it, and is asked for anew", async ({ page }) => {
    const asked: string[] = [];
    await page.route("**/demo/voice/*.m4a", (route) => {
      asked.push(route.request().url().split("/").pop()!);
      if (!asked.at(-1)!.includes("-1.")) return route.fulfill({ contentType: "audio/wav", body: tone() });
    });
    await open(page);
    await pressPlay(page).click();
    await expect(said(page).nth(2)).toBeAttached({ timeout: 15000 });
    await player(page).getByRole("button", { name: "Turn" }).click();
    await expect(folio(page, 2)).toBeVisible();
    await expect(said(page).nth(1)).toBeAttached({ timeout: 4000 });

    const first = asked.filter((file) => file === "narration-1.m4a").length;
    await player(page).getByRole("button", { name: "Back" }).click(); // it waits for page one again
    await expect(folio(page, 1)).toBeVisible();
    await expect.poll(() => asked.filter((file) => file === "narration-1.m4a").length).toBe(first + 1);
    await player(page).getByRole("button", { name: "Turn" }).click();
    await expect(folio(page, 2)).toBeVisible();
    await expect(said(page).nth(1), "nobody waits for a page that was left").toBeAttached({ timeout: 4000 });
  });

  test("the melody's code never arrives: the story is read without it", async ({ page }) => {
    await open(page);
    await page.waitForLoadState("networkidle");
    let held = 0;
    await page.route("**/_next/static/**/*.js", () => void held++); // no answer at all
    await pressPlay(page).click();
    await expect(said(page).nth(1)).toBeAttached({ timeout: 6000 });
    expect(held, "the melody really was on its way").toBeGreaterThan(0);
  });

  test("the sound is taken away while the first voice loads: the words run all the same", async ({ page }) => {
    await holdTheSound(page);
    let answer = () => {};
    const ready = new Promise<void>((done) => (answer = done));
    await page.route("**/demo/voice/narration-1.m4a", async (route) => {
      await ready;
      await route.fulfill({ contentType: "audio/wav", body: tone() });
    });
    await open(page);
    await pressPlay(page).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { sounds: AudioContext[] }).sounds[0]?.state)).toBe("running");
    await page.evaluate(() => {
      const [ctx] = (window as unknown as { sounds: AudioContext[] }).sounds;
      ctx.resume = () => new Promise(() => {}); // a phone call: it is not given back
      return ctx.suspend();
    });
    answer();
    await expect(said(page).nth(1)).toBeAttached({ timeout: 6000 });
  });
});

/* ================================================================ the rail */

test.describe("front page · the rail", () => {
  test("a bag nobody has made leads to how to make that very one", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page);
    await expect(page.locator(".bags > li")).toHaveCount(5);
    const making = page.getByText("Here is how to make");
    await expect(making).toBeHidden();
    await page.getByRole("link", { name: /^The day we got the dog\. Not made yet\./ }).click();
    await expect(page).toHaveURL(/#make$/);
    await expect(making).toHaveText("Here is how to make The day we got the dog");
    await expect(page.getByRole("heading", { name: /Everything you need is/ })).toBeInViewport();
  });

  test("on a phone, a bag reached with the keyboard comes to the middle, and a tap still works", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.getByRole("link", { name: "Make one", exact: true }).first().focus();
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      const bag = page.locator(".bags > li").nth(i);
      await expect(bag.locator("a, button")).toBeFocused();
      await expect.poll(async () => {
        const box = (await bag.boundingBox())!;
        return box.x >= 0 && box.x + box.width <= 390;
      }, { message: `bag ${i + 1} is all on the screen` }).toBe(true);
    }
    await page.reload();
    await expect(page.locator(".bags.is-awake")).toHaveCount(1);
    const dog = (await page.locator(".bags > li").nth(1).locator("a").boundingBox())!; // half of it shows
    await page.mouse.click(Math.max(8, dog.x + dog.width - 12), dog.y + dog.height / 2);
    await expect(page).toHaveURL(/#make$/);
    await expect(page.getByText("Here is how to make")).toContainText("The day we got the dog");
  });

  test("while the bags swing in, what can be pressed stays on the screen", async ({ page }) => {
    for (const [width, height] of [[768, 1024], [844, 390], [667, 375]]) {
      await page.setViewportSize({ width, height });
      await open(page);
      const past = await page.evaluate(() => {
        const swings = document.getAnimations().filter((a) => a instanceof CSSAnimation && a.animationName === "hung-up");
        const out: string[] = [];
        for (let ms = 0; ms <= 1800; ms += 50) {
          for (const swing of swings) {
            swing.pause();
            swing.currentTime = ms;
          }
          for (const bag of document.querySelectorAll<HTMLElement>(".bags :is(a, button)")) {
            const box = bag.getBoundingClientRect();
            if (box.width && (box.left < -0.5 || box.right > innerWidth + 0.5)) out.push(`${ms}ms: ${bag.textContent}`);
          }
        }
        return { swings: swings.length, out };
      });
      expect(past.swings, "they do swing").toBeGreaterThan(0);
      expect(past.out, `${width}x${height}`).toEqual([]);
    }
  });

  test("a phone turned upright shows the finished bag in the middle", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await open(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(async () => {
      const star = (await page.locator(".bag--star").boundingBox())!;
      return Math.abs(star.x + star.width / 2 - 195);
    }).toBeLessThan(2);
  });

  test("on a phone the rail slides: it opens at the finished bag, and every bag can be reached", async ({ browser }) => {
    for (const javaScriptEnabled of [false, true]) {
      const context = await browser.newContext({ viewport: { width: 375, height: 812 }, javaScriptEnabled, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto("/");
      const star = (await page.locator(".bag--star").boundingBox())!;
      expect(Math.abs(star.x + star.width / 2 - 187.5), `the star is in the middle ${javaScriptEnabled ? "once awake" : "before any script"}`).toBeLessThan(2);
      if (javaScriptEnabled) {
        await expect(page.locator(".bags.is-awake")).toHaveCount(1);
        for (const i of [0, 1, 3, 4]) {
          const bag = page.locator(".bags > li").nth(i);
          await bag.evaluate((el) => el.parentElement!.scrollTo({ left: (el as HTMLElement).offsetLeft - 60, behavior: "instant" }));
          await expect.poll(async () => {
            const box = (await bag.boundingBox())!;
            return Math.abs(box.x + box.width / 2 - 187.5);
          }, { message: `bag ${i + 1} rests in the middle` }).toBeLessThan(2);
        }
        await pressPlay(page).click();
        await page.getByRole("button", { name: "Hang it back up" }).click();
        const back = (await page.locator(".bag--star").boundingBox())!;
        expect(Math.abs(back.x + back.width / 2 - 187.5), "hung back up in the middle").toBeLessThan(2);
      }
      await context.close();
    }
  });
});

/* ========================================================== your own voice */

test.describe("front page · page one in your voice", () => {
  test("record it, hear it back, find it in the book, and put the computer back", async ({ page }) => {
    await humInto(page);
    const sent: string[] = [];
    page.on("request", (r) => r.method() !== "GET" && sent.push(`${r.method()} ${r.url()}`));
    await open(page);
    const sheet = page.locator("#yours");
    const says = sheet.getByRole("status");
    await sheet.getByRole("button", { name: "Record page one" }).click();
    await expect(says).toHaveText(/^Listening\./);
    await expect(root(page)).toHaveClass(/is-taping/);
    await page.waitForTimeout(1600);
    await sheet.getByRole("button", { name: "I have read it" }).click();
    await expect(says).toHaveText(/^That is you\./);
    await expect(sheet.getByRole("button", { name: "Stop" }), "it plays back by itself").toBeVisible();
    await expect(sheet.getByRole("button", { name: "Hear it back" }), "and stops where the page ends").toBeVisible({ timeout: 10000 });
    expect(await tracks(page), "the microphone is closed").toEqual(["ended"]);

    // it is in the book on the table too, and nowhere else
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await play(page);
    await expect(page.getByText("Page one is in your voice now.")).toBeVisible();
    await player(page).getByRole("button", { name: "Stop" }).click();
    expect(sent, "nothing left the page").toEqual([]);
    const kept = await page.evaluate(async () => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage), db: (await indexedDB.databases()).map((d) => d.name) }));
    expect(kept.db, "nothing is stored").toEqual([]);
    expect([...kept.local, ...kept.session].filter((k) => /take|voice|record|landing/i.test(k))).toEqual([]);

    await sheet.getByRole("button", { name: "Put the computer back" }).click();
    await expect(says).toHaveText("The computer is back on page one.");
    await expect(sheet.getByRole("button", { name: "Record page one" })).toBeFocused();
    await expect(sheet.getByRole("button", { name: "Hear the computer" })).toBeVisible();

    // the computer starts page one at its first word, not where the take had been stopped
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.evaluate(() => {
      const lit: string[] = ((window as unknown as { lit: string[] }).lit = []);
      new MutationObserver((changes) => {
        for (const { target } of changes) if (target instanceof HTMLElement && target.matches(".now[data-w]")) lit.push(target.dataset.w!);
      }).observe(document.querySelector(".set")!, { attributes: true, attributeFilter: ["class"], subtree: true });
    });
    await player(page).getByRole("button", { name: "Play" }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { lit: string[] }).lit[0])).toBe("0");
  });

  test("Back brings the page out of the browser's memory without the voice in it", async ({ page }) => {
    await humInto(page);
    await open(page);
    const sheet = page.locator("#yours");
    await sheet.getByRole("button", { name: "Record page one" }).click();
    await expect(root(page)).toHaveClass(/is-taping/);
    await page.waitForTimeout(1200);
    await sheet.getByRole("button", { name: "I have read it" }).click();
    await expect(sheet.getByRole("button", { name: "Hear it back" })).toBeVisible({ timeout: 10000 });
    // the browser says this just before it puts the page away
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
    await expect(sheet.getByRole("button", { name: "Record page one" })).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Hear the computer" })).toBeVisible();
    await expect(page.getByText("Page one is in your voice now.")).toHaveCount(0);
    await sheet.getByRole("button", { name: "Hear the computer" }).click();
    await expect(root(page), "and it still plays").toHaveClass(/is-playing/);
  });

  test("a recorder that gave up by itself, with nothing to show, still lets the microphone go", async ({ page }) => {
    await humInto(page);
    await page.addInitScript(() => {
      const start = MediaRecorder.prototype.start;
      MediaRecorder.prototype.start = function () {
        start.call(this);
        setTimeout(() => {
          this.ondataavailable = null;
          this.stop();
        }, 200);
      };
    });
    await open(page);
    const sheet = page.locator("#yours");
    await sheet.getByRole("button", { name: "Record page one" }).click();
    await expect(root(page)).toHaveClass(/is-taping/);
    await page.waitForTimeout(900);
    expect(await tracks(page)).toEqual(["live"]);
    await sheet.getByRole("button", { name: "I have read it" }).click();
    await expect(root(page)).not.toHaveClass(/is-taping/);
    expect(await tracks(page)).toEqual(["ended"]);
  });

  test("no microphone: it says so, every time it is asked", async ({ page }) => {
    await humInto(page, { deny: true });
    await open(page);
    const sheet = page.locator("#yours");
    await sheet.getByRole("button", { name: "Record page one" }).click();
    await expect(sheet.getByRole("status")).toHaveText(/^No microphone here\./);
    await expect(root(page)).not.toHaveClass(/is-taping/);
    // the answer is given again, so a screen reader hears it again
    const lines = sheet.getByRole("status").evaluate(
      (el) => new Promise<string[]>((done) => {
        const seen: string[] = [];
        new MutationObserver(() => {
          seen.push(el.textContent!);
          if (seen.length > 1) done(seen);
        }).observe(el, { childList: true, characterData: true, subtree: true });
      }),
    );
    await sheet.getByRole("button", { name: "Record page one" }).click();
    expect(await lines).toEqual(["Waiting for the microphone.", expect.stringMatching(/^No microphone here\./)]);
  });

  test("a recording that cannot start does not leave the microphone open", async ({ page }) => {
    await humInto(page);
    await page.addInitScript(() => {
      MediaRecorder.prototype.start = () => {
        throw new DOMException("no", "NotSupportedError");
      };
    });
    await open(page);
    await page.getByRole("button", { name: "Record page one" }).click();
    await expect(page.locator("#yours").getByRole("status")).toHaveText(/^No microphone here\./);
    expect(await tracks(page)).toEqual(["ended"]);
  });

  test("a microphone that is unplugged keeps what it had heard", async ({ page }) => {
    await humInto(page);
    await open(page);
    const sheet = page.locator("#yours");
    await sheet.getByRole("button", { name: "Record page one" }).click();
    await expect(root(page)).toHaveClass(/is-taping/);
    await page.waitForTimeout(1500);
    await page.evaluate(() => (window as unknown as { openedTracks: MediaStreamTrack[] }).openedTracks[0].stop());
    await page.waitForTimeout(300);
    await sheet.getByRole("button", { name: "I have read it" }).click();
    await expect(sheet.getByRole("status")).toHaveText(/^That is you\./);
  });

  test("hearing page one stops where the page ends, also on a screen that shows the table too", async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1300 });
    await humInto(page);
    await open(page);
    await play(page); // the book is out
    await player(page).getByRole("button", { name: "Stop" }).click();
    const sheet = page.locator("#yours");
    await sheet.getByRole("button", { name: "Record page one" }).click();
    await expect(root(page)).toHaveClass(/is-taping/);
    await page.waitForTimeout(1200);
    await sheet.getByRole("button", { name: "I have read it" }).click();
    await expect(sheet.getByRole("button", { name: "Hear it back" })).toBeVisible({ timeout: 10000 });
    await expect(root(page)).not.toHaveClass(/is-playing/);
    await expect(folio(page, 1)).toBeAttached();
  });

  test("leaving in the middle of a take closes the microphone", async ({ page }) => {
    await humInto(page);
    await open(page);
    await page.getByRole("button", { name: "Record page one" }).click();
    await expect(root(page)).toHaveClass(/is-taping/);
    await page.locator("footer").getByRole("link", { name: "The spec" }).click();
    await page.waitForURL(/\/protocol$/);
    await expect.poll(() => tracks(page)).toEqual(["ended"]);
  });
});

/* ================================================= the feelings and the bag */

test.describe("front page · hear a feeling, open the bag, write your name", () => {
  test("eight crayons are the format's eight moods, and a press plays page five under one", async ({ page }) => {
    await open(page);
    const crayons = page.getByRole("group", { name: "Eight feelings to hear under page five" });
    await expect(crayons.getByRole("button")).toHaveCount(8);
    for (const mood of ["Wonder", "Adventure", "Calm", "Joy", "Hush", "Rain", "Suspense", "Melancholy"])
      await expect(crayons.getByRole("button", { name: new RegExp(`^${mood}`) })).toHaveCount(1);
    const rain = crayons.getByRole("button", { name: /^Rain/ });
    await rain.click();
    await expect(page.getByText("Page five, with Rain underneath")).toBeVisible();
    await expect(rain).toHaveAttribute("aria-pressed", "true");
    await expect(root(page)).toHaveClass(/is-playing/);
    await crayons.getByRole("button", { name: /^Joy/ }).click();
    await expect(page.getByText("Page five, with Joy underneath")).toBeVisible();
    await expect(rain).toHaveAttribute("aria-pressed", "false");
    await expect(root(page), "a new feeling does not stop the page").toHaveClass(/is-playing/);
    await crayons.getByRole("button", { name: /^Joy/ }).click();
    await expect(root(page)).not.toHaveClass(/is-playing/);
  });

  test("Unpack the real one: the demo tape is packed, opened and checked in the browser", async ({ page }) => {
    await open(page);
    const bag = page.locator("#bag");
    const key = bag.getByRole("button", { name: "Unpack the real one" });
    await key.focus();
    await page.keyboard.press("Enter");
    await expect(bag.getByRole("status")).toContainText("Everything is there.", { timeout: 20000 });
    const spoken = VOICE.pages.reduce((sum, p) => sum + read("public", p.audioUrl).length, 0);
    const drawn = TAPE.pages.reduce((sum, p) => sum + (p.illustration ? read("public", p.illustration.url).length : 0), 0);
    const weight = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);
    await expect(bag.getByRole("row", { name: /^The tape/ })).toContainText(weight(spoken));
    await expect(bag.getByRole("row", { name: /^The book/ })).toContainText(weight(drawn));
    await expect(bag.getByRole("row", { name: /^The whole bag/ })).toContainText("MB");
    await expect(key, "the keyboard stays where it was").toBeFocused();
    for (const width of [320, 360, 375, 389, 414]) {
      await page.setViewportSize({ width, height: 800 });
      const spill = await bag.evaluate((el) => {
        const front = el.querySelector(".front")!.getBoundingClientRect();
        return Math.max(...[...el.querySelectorAll(".front table, .front .key")].map((part) => part.getBoundingClientRect().right - front.right));
      });
      expect(spill, `${width}: the weights stay inside the pocket`).toBeLessThanOrEqual(0);
    }
  });

  test("a name written on the empty bag goes onto its tape, however long", async ({ page }) => {
    await open(page);
    const paper = page.getByRole("textbox", { name: "A story by" });
    for (const name of ["Ada", "Bartholomew Montgomery-Featherstonehaugh the Younger"]) {
      await paper.fill(name);
      await expect.poll(async () => (await page.locator(".hang .mine tspan").allTextContents()).join(" ")).toBe(name);
      const fits = await paper.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 4);
      expect(fits, `"${name}" fits on its label`).toBe(true);
    }
    await paper.press("Enter");
    await expect(paper).not.toBeFocused();
  });
});

import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { chromium, expect } from "playwright/test";
import { createStaticServer } from "./serve.mjs";

const folder = "src/app/projects/maniac/assets/releases/paradox/media/";
const entries = JSON.parse(await readFile(folder + "sources.json", "utf8"));
for (const entry of entries) {
  const animated = await sharp(folder + entry.file, {
    animated: true,
  }).metadata();
  assert.deepEqual(
    [animated.width, animated.pageHeight],
    [entry.width, entry.height],
  );
  assert.equal(
    animated.delay.reduce((a, b) => a + b, 0),
    entry.duration,
  );
  assert.ok(animated.pages > 1, entry.name);
  const poster = await sharp(folder + entry.name + ".poster.webp").metadata();
  assert.deepEqual([poster.width, poster.height], [entry.width, entry.height]);
}
const html = await readFile(
  "build/client/projects/maniac/changelog/1.3.html",
  "utf8",
);
assert.equal((html.match(/data-release-media="/g) || []).length, 7);
assert.doesNotMatch(html, /data-release-media="mimic"/);
assert.doesNotMatch(html, /src="file:/);
const server = createStaticServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.MANIAC_BROWSER || "msedge",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const errors = [];
  const requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + " " + response.url());
  });
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(origin + "/projects/maniac/changelog/1.3");
  await expect(page.locator("[data-release-media]")).toHaveCount(7);
  await expect(page.locator("#new-maniacs [data-release-media]")).toHaveCount(
    3,
  );
  await expect(page.locator("#stamina [data-release-media]")).toHaveCount(4);
  await expect(page.locator("#interface [data-release-media]")).toHaveCount(0);
  const posters = new Map();
  for (const entry of entries) {
    posters.set(
      entry.name,
      await page
        .locator(`[data-release-media="${entry.name}"] img`)
        .getAttribute("src"),
    );
  }
  await mkdir(".audit/release-media", { recursive: true });
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const entry of entries) {
      const figure = page.locator(`[data-release-media="${entry.name}"]`);
      const image = figure.locator("img");
      await figure.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((el) => el.naturalWidth))
        .toBe(entry.width);
      await expect(image).toHaveAttribute("src", posters.get(entry.name));
      await expect(figure.locator("button")).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `Overflow at ${width}/${entry.name}`,
      );
      const size = await image.boundingBox();
      assert.ok(
        Math.abs(size.width / size.height - entry.width / entry.height) < 0.02,
        "Uncropped aspect ratio",
      );
    }
  }
  assert.equal(
    requests.filter(
      (url) =>
        /(?:warden-echolocation|warden-wave|scp-173|run|jump|stamina-exhaustion|roll-concrete)[-.]/.test(
          url,
        ) && !url.includes(".poster"),
    ).length,
    0,
    "Reduced motion must not fetch animations",
  );
  const roll = page.locator('[data-release-media="roll-concrete"]');
  const image = roll.locator("img");
  const button = roll.locator("button");
  await roll.scrollIntoViewIfNeeded();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(image).not.toHaveAttribute("src", posters.get("roll-concrete"));
  await page.keyboard.press("Enter");
  await expect(image).toHaveAttribute("src", posters.get("roll-concrete"));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const warden = page.locator('[data-entity-card="character:warden"]').last();
    await warden.scrollIntoViewIfNeeded();
    await warden.screenshot({
      path: `.audit/release-media/warden-${width}.png`,
    });
    const run = page.locator('[data-release-media="run"]');
    await run.scrollIntoViewIfNeeded();
    await run.screenshot({ path: `.audit/release-media/run-${width}.png` });
  }
  assert.deepEqual(errors, []);
  const original = entries.reduce((sum, entry) => sum + entry.sourceBytes, 0);
  const optimized = entries.reduce(
    (sum, entry) => sum + entry.animationBytes + entry.posterBytes,
    0,
  );
  console.log(
    `PASS: 7 media assets, preserved dimensions and timing, SSG placement, 4 viewport widths, reduced-motion network behavior, keyboard controls, viewport playback, no browser errors. ${original} → ${optimized} bytes.`,
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}

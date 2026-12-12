import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "playwright/test";
const origin = process.env.PARADOX_SITE_URL || "http://127.0.0.1:4173";
const additions = JSON.parse(
  await readFile(
    "src/app/projects/maniac/wiki/data/paradox/entities.json",
    "utf8",
  ),
);
const sections = {
  character: "characters",
  ability: "abilities",
  perk: "perks",
  item: "items",
  mechanic: "mechanics",
};
const browser = await chromium.launch({
  channel: process.env.MANIAC_BROWSER || "msedge",
  headless: true,
});
await mkdir(".audit/paradox", { recursive: true });
const errors = [];
const results = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  async function open(path) {
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200, path);
    await page.locator("main h1").waitFor();
  }
  async function noOverflow() {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Horizontal overflow: " + page.url(),
    );
  }
  await open("/projects/maniac/changelog/1.3");
  await expect(page.locator("main h1")).toHaveText("Парадокс хищника");
  assert.equal(await page.locator("[data-paradox-scene]").count(), 0);
  await expect(page.locator("[data-anatomy-decor]")).toHaveCount(1);
  await expect(page.locator("[data-tome-sheet]")).toHaveCount(1);
  await page.screenshot({ path: ".audit/paradox/public-release-desktop.png" });
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await noOverflow();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .locator("#perk-balance")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: ".audit/paradox/public-release-mobile.png" });
  results.push(
    "Normal release route, anatomical decor and parchment sheet, balance tables and four responsive widths.",
  );
  for (const [i, entry] of additions.entries()) {
    await open(`/projects/maniac/wiki/${sections[entry.kind]}/${entry.slug}`);
    await expect(page.locator("main h1")).toHaveText(entry.name);
    await noOverflow();
    if (i % 12 === 0)
      console.log("Checked new article " + (i + 1) + "/" + additions.length);
  }
  results.push(
    "All 48 new articles load with the correct title, assets and no mobile overflow.",
  );
  await open("/projects/maniac/wiki/characters");
  await expect(page.locator("[data-character]")).toHaveCount(21);
  await page.getByRole("searchbox", { name: "Поиск персонажа" }).fill("Течис");
  await expect(page.locator("[data-character]")).toHaveCount(1);
  await page.locator('[data-character="character:techies"]').click();
  await expect(page.getByLabel("Сложность не утверждена")).toBeVisible();
  for (const slug of [
    "helmet",
    "remote",
    "mine-red",
    "mine-green",
    "mine-blue",
  ]) {
    const icon = page
      .locator(`[data-entity="item:techies-${slug}"] img`)
      .first();
    await icon.scrollIntoViewIfNeeded();
    await expect(icon).toBeVisible();
    await expect
      .poll(() => icon.evaluate((image) => image.naturalWidth))
      .toBe(640);
    assert.equal(
      await icon.evaluate((image) => image.closest("[data-kind]").dataset.kind),
      "item-render",
    );
  }
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page
    .locator('[data-entity="item:techies-helmet"]')
    .first()
    .evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: ".audit/paradox/techies-equipment-fixed.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await open("/projects/maniac/wiki/search?q=" + encodeURIComponent("кувырок"));
  const resultsArea = page.locator('section[aria-labelledby^="search-"]');
  await expect(
    resultsArea.getByRole("link", { name: "Кувырок", exact: true }),
  ).toBeVisible();
  await resultsArea.getByRole("link", { name: "Кувырок", exact: true }).click();
  assert.ok(page.url().endsWith("/perks/dash"));
  await open("/projects/maniac/wiki/abilities/warden-wave");
  await expect(page.locator("main")).toContainText(
    "Активная способность персонажа",
  );
  await open("/projects/maniac/wiki/perks/gto-medal");
  await expect(page.locator("main")).toContainText("заменён «Кувырком»");
  await open("/projects/maniac/wiki/effects#helsing_freeze");
  await expect(page.locator('[data-effect-id="helsing_freeze"]')).toBeVisible();
  await open("/projects/maniac/wiki/characters/warden");
  await page.screenshot({ path: ".audit/paradox/wiki-warden-mobile.png" });
  results.push(
    "Character filtering, unrated Techies, search navigation, active/passive labels, archived GTO link and new effects.",
  );
  assert.deepEqual(errors, []);
  await writeFile(
    ".audit/paradox/public-browser-checks.json",
    JSON.stringify({ results, errors }, null, 2) + "\n",
  );
  for (const result of results) console.log("PASS " + result);
} finally {
  await browser.close();
}

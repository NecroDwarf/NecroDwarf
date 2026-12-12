import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.PARADOX_PREVIEW_URL || "http://127.0.0.1:5175";
const browser = await chromium.launch({
  channel: process.env.MANIAC_BROWSER || "msedge",
  headless: true,
});
const failures = [],
  results = [];
await mkdir(".audit/paradox", { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
  });
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      failures.push(response.status() + " " + response.url());
  });
  const response = await page.goto(base + "/maniac-lab.html?release=1.3");
  await page.locator("h1").waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.match(await page.title(), /Парадокс хищника/);
  assert.equal(
    await page.locator('meta[name="robots"]').getAttribute("content"),
    "noindex, nofollow",
  );
  assert.equal(response.headers()["x-robots-tag"], "noindex, nofollow");
  assert.equal(await page.locator("[data-equipment]").count(), 5);
  assert.ok(
    await page
      .locator("[data-paradox-scene] img")
      .evaluateAll((images) =>
        images.every((image) => image.complete && image.naturalWidth === 640),
      ),
  );
  assert.equal(
    await page.locator("[data-paradox-scene]").getAttribute("aria-hidden"),
    "true",
  );
  assert.equal(
    await page
      .locator("[data-paradox-scene]")
      .evaluate((scene) => getComputedStyle(scene).pointerEvents),
    "none",
  );
  const shared = await page.locator("[data-room-lighting]").evaluate((room) => {
    const left = room.querySelector('[data-scene-side="predators"]'),
      right = room.querySelector('[data-scene-side="survivors"]');
    return {
      sameWall:
        left.querySelector("img").src === right.querySelector("img").src,
      containsDetails: [
        ...document.querySelectorAll(
          "[data-blood],[data-sculk],[data-equipment]",
        ),
      ].every((detail) => room.contains(detail)),
      cleanRight: !right.querySelector("[data-blood],[data-sculk]"),
    };
  });
  assert.deepEqual(shared, {
    sameWall: true,
    containsDetails: true,
    cleanRight: true,
  });
  results.push(
    "Both sides share one wall; blood, sculk, props and terminal are inside the same lighting container; the right wall is clean.",
  );

  async function phase(time) {
    const state = await page
      .locator("[data-paradox-scene]")
      .evaluate((scene, time) => {
        const animations = scene.getAnimations({ subtree: true });
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        const byName = (name) =>
          animations.find((animation) =>
            animation.animationName?.includes(name),
          );
        const style = (name) => getComputedStyle(byName(name).effect.target);
        const box = scene.querySelector("[data-sculk]").getBoundingClientRect();
        return {
          light: Number(
            style("containmentBlackout").getPropertyValue("--paradox-light"),
          ),
          decoy: Number(style("decoyActive").opacity),
          echo: Number(style("echoResponse").opacity),
          mineScale: new DOMMatrix(style("mineFuse").transform).a,
          mineFilter: style("mineFuse").filter,
          mineCenter: (() => {
            const box =
              byName("mineFuse").effect.target.getBoundingClientRect();
            return [box.x + box.width / 2, box.y + box.height / 2];
          })(),
          screenLight: Number(
            getComputedStyle(
              scene.querySelector("[data-screen-emission]"),
            ).filter.match(/brightness\(([^)]+)\)/)[1],
          ),
          sculkEmission: Number(
            getComputedStyle(scene.querySelector("[data-sculk-emission]"))
              .opacity,
          ),
          lampEmission: Number(
            getComputedStyle(scene.querySelector('[class*="lampTube"]'))
              .opacity,
          ),
          sculkSpots: [...scene.querySelectorAll("[data-sculk-spot]")].map(
            (spot) => Number(getComputedStyle(spot).opacity),
          ),
          sculkBox: [box.x, box.y, box.width, box.height],
          hasGrowth: animations.some((animation) =>
            /spread|growth/i.test(animation.animationName),
          ),
        };
      }, time);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    return state;
  }
  const idle = await phase(0),
    signal = await phase(5700),
    echo = await phase(7800),
    dark = await phase(19000);
  assert.ok(signal.decoy > idle.decoy && signal.echo === 0);
  assert.ok(echo.echo > 0);
  assert.equal(idle.light, 1);
  assert.equal(dark.light, 0.14);
  assert.equal((await phase(17999)).light, 1);
  assert.equal((await phase(18001)).light, 0.14);
  for (const [time, state] of [
    [42001, 0.14],
    [42190, 1],
    [42420, 0.14],
    [42610, 1],
    [42850, 0.14],
    [43050, 1],
    [72050, 0.14],
    [72200, 1],
    [72450, 0.14],
    [72650, 1],
    [72850, 0.14],
    [75000, 0.14],
    [76010, 1],
  ]) {
    assert.equal(
      (await phase(time)).light,
      state,
      "Abrupt light state at " + time + "ms",
    );
  }
  const peak = await phase(2280),
    later = await phase(90000),
    spots = await phase(3000);
  assert.ok(peak.mineScale > 1.2, "Mine swells in size");
  assert.equal(
    peak.mineFilter,
    idle.mineFilter,
    "Mine has no glow/brightness pulse",
  );
  assert.equal(
    (await phase(4000)).mineScale,
    1,
    "Mine returns to its planted size",
  );
  assert.ok(
    spots.sculkSpots.some(
      (value, i) => Math.abs(value - idle.sculkSpots[i]) > 0.05,
    ),
    "Individual sculk regions pulse",
  );
  const swell = [];
  for (const time of [1900, 2020, 2160, 2280, 2400, 2520, 2650])
    swell.push(await phase(time));
  for (let i = 1; i <= 3; i++)
    assert.ok(swell[i].mineScale >= swell[i - 1].mineScale, "One smooth rise");
  for (let i = 4; i < 7; i++)
    assert.ok(swell[i].mineScale <= swell[i - 1].mineScale, "One smooth fall");
  for (const frame of swell)
    for (let axis = 0; axis < 2; axis++)
      assert.ok(
        Math.abs(frame.mineCenter[axis] - idle.mineCenter[axis]) < 0.1,
        "Mine center remains planted",
      );
  assert.ok(
    dark.screenLight > 0.5 && dark.screenLight < 1,
    "Screen emits a restrained glow in darkness",
  );
  assert.ok(
    dark.sculkEmission > idle.sculkEmission,
    "Only sculk flecks retain emission in darkness",
  );
  assert.equal(idle.lampEmission, 1);
  assert.equal(dark.lampEmission, 0);
  assert.equal(idle.hasGrowth, false);
  assert.equal(later.hasGrowth, false);
  assert.deepEqual(idle.sculkBox, later.sculkBox, "Sculk coverage stays fixed");
  assert.ok(
    await page
      .locator('[data-equipment="bolt"]')
      .evaluate(
        (bolt) => new DOMMatrix(getComputedStyle(bolt).transform).a < 0,
      ),
    "Bolt points left toward the predators",
  );
  assert.equal(
    await page
      .locator("h1")
      .evaluate((heading) => getComputedStyle(heading).opacity),
    "1",
  );
  results.push(
    "Stronger shared ambient darkness with local screen/sculk emission, fixed sculk coverage, a single swell/release with a stationary mine center, and left-facing bolt verified.",
  );

  const attachments = await page
    .locator("[data-paradox-scene]")
    .evaluate((scene) => {
      const trap = scene.querySelector('[data-equipment="trap"]'),
        terminal = scene.querySelector("[data-recessed-terminal]"),
        mine = scene.querySelector('[data-viewport-corner="bottom-right"]'),
        panel = scene.querySelector('[data-equipment="panel"]'),
        bolt = scene.querySelector('[data-equipment="bolt"]'),
        m = mine.getBoundingClientRect(),
        p = panel.getBoundingClientRect(),
        b = bolt.getBoundingClientRect(),
        t = terminal.getBoundingClientRect();
      return {
        suspended:
          !!trap.closest('[data-equipment="bolt"]') &&
          !!trap.querySelector("svg"),
        fasteners: terminal.querySelectorAll("[data-corner]").length,
        inset: getComputedStyle(
          terminal.querySelector('[class*="terminalRecess"]'),
        ).boxShadow.includes("inset"),
        noDeskParts: !terminal.querySelector(
          '[class*="keyboard"],[class*="monitorStand"]',
        ),
        removedMountPlate: !scene.querySelector(
          '[class*="panelBracket"],[class*="panelMountBolt"]',
        ),
        lamps: scene.querySelectorAll("[data-wall-lamp]").length,
        puncturedPanel:
          !!scene.querySelector("[data-panel-damage]") &&
          !!scene.querySelector("[data-panel-entry-lip]"),
        centeredTerminal:
          Math.abs(
            t.x +
              t.width / 2 -
              (terminal.closest("[data-scene-side]").getBoundingClientRect().x +
                terminal.closest("[data-scene-side]").getBoundingClientRect()
                  .width /
                  2),
          ) < 1,
        embeddedInPanel:
          bolt.getAttribute("data-embedded-in") === "panel" &&
          !!bolt.closest("[data-panel-assembly]"),
        filledSculk:
          !!scene.querySelector(
            '[data-sculk-material][href*="sculk-colony"]',
          ) &&
          !!scene.querySelector(
            '[data-sculk-emission][href*="sculk-emission"]',
          ),
        viewportCorner:
          m.x < innerWidth &&
          m.right > innerWidth &&
          m.y < innerHeight &&
          m.bottom > innerHeight,
        noExtraWall: !scene.querySelector("[data-mine-occluder]"),
        outsideColumns: !mine.closest("[data-scene-side]"),
        sketchOrder:
          p.bottom < t.top &&
          b.bottom < t.top &&
          p.x + p.width / 2 < b.x + b.width / 2,
      };
    });
  assert.deepEqual(attachments, {
    suspended: true,
    fasteners: 4,
    inset: true,
    noDeskParts: true,
    removedMountPlate: true,
    lamps: 2,
    puncturedPanel: true,
    centeredTerminal: true,
    embeddedInPanel: true,
    filledSculk: true,
    viewportCorner: true,
    noExtraWall: true,
    outsideColumns: true,
    sketchOrder: true,
  });
  results.push(
    "Sketch verified: punctured sound trap with suspended snare, removed mounting plate, two lamps, unified sculk material/emission, centered recessed terminal, and exposed viewport-corner mine.",
  );
  const output = page.locator("[data-binary-output]");
  const firstText = await output.innerText();
  await page.waitForTimeout(180);
  assert.notEqual(
    await output.innerText(),
    firstText,
    "Binary code types over time",
  );
  assert.match((await output.innerText()).replace(/\s/g, ""), /^[01]+$/);
  await page.reload();
  await page.locator("h1").waitFor();
  const pause = page.getByRole("button");
  await pause.focus();
  await page.keyboard.press("Space");
  assert.equal(await pause.getAttribute("aria-pressed"), "true");
  assert.ok(
    await page
      .locator("[data-paradox-scene]")
      .evaluate((scene) =>
        scene
          .getAnimations({ subtree: true })
          .every((animation) => animation.playState === "paused"),
      ),
  );
  const pausedText = await output.innerText();
  await page.waitForTimeout(180);
  assert.equal(
    await output.innerText(),
    pausedText,
    "Pause stops binary typing too",
  );
  await page.keyboard.press("Space");
  assert.equal(await pause.getAttribute("aria-pressed"), "false");
  await pause.evaluate((button) => button.blur());
  results.push(
    "Binary rows type and scroll; keyboard pause/resume stops both CSS effects and the terminal timer.",
  );

  async function checkViewportCorner() {
    const geometry = await page
      .locator('[data-viewport-corner="bottom-right"]')
      .evaluate((mine) => {
        const box = mine.getBoundingClientRect();
        return {
          rightFraction: (innerWidth - box.left) / box.width,
          bottomFraction: (innerHeight - box.top) / box.height,
          sceneFixed:
            getComputedStyle(mine.closest("[data-paradox-scene]")).position ===
            "fixed",
          pastBothEdges: box.right > innerWidth && box.bottom > innerHeight,
        };
      });
    assert.ok(
      geometry.pastBothEdges && geometry.sceneFixed,
      "Mine is anchored to the viewport corner",
    );
    assert.ok(
      geometry.rightFraction > 0.5 &&
        geometry.rightFraction < 0.68 &&
        geometry.bottomFraction > 0.5 &&
        geometry.bottomFraction < 0.68,
      "Mine exposes more than half of each dimension while clipping through both viewport edges",
    );
  }
  async function checkArrowContact() {
    const contact = await page.evaluate(() => {
      const tip = document
          .querySelector("[data-arrow-tip]")
          .getBoundingClientRect(),
        panel = document
          .querySelector("[data-panel-impact]")
          .getBoundingClientRect();
      return Math.hypot(tip.x - panel.x, tip.y - panel.y);
    });
    assert.ok(
      contact < 1,
      "Arrow contact stays attached to the sound trap across viewport sizes",
    );
  }
  for (const width of [360, 390, 600, 768, 1280, 1600, 2560]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => scrollTo(0, 0));
    await phase(4000);
    await checkViewportCorner();
    await checkArrowContact();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "No horizontal overflow at " + width + "px",
    );
    const title = await page.locator("h1").boundingBox();
    assert.ok(title.x >= 0 && title.x + title.width <= width);
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  await phase(4000);
  await page.screenshot({ path: ".audit/paradox/desktop.png" });
  await page.locator("[data-room-lighting]").evaluate((room) => {
    for (const animation of room.getAnimations())
      if (animation.animationName.includes("containmentBlackout"))
        animation.currentTime = 19000;
  });
  const nightShot = await page.screenshot({
    path: ".audit/paradox/blackout.png",
  });
  const glowingPixels = await page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 1000;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 120, 200, 830).data;
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (
          pixels[i + 1] > 35 &&
          pixels[i + 1] > pixels[i] * 1.8 &&
          pixels[i + 2] > pixels[i] * 1.6
        )
          count++;
      return count;
    },
    "data:image/png;base64," + nightShot.toString("base64"),
  );
  assert.ok(
    glowingPixels > 250,
    "Sculk cyan flecks are visibly rendered in the actual blackout screenshot",
  );
  results.push(
    "Night screenshot contains " +
      glowingPixels +
      " visible cyan sculk pixels outside the header/content.",
  );
  await phase(2280);
  await page.screenshot({ path: ".audit/paradox/mine-swelling.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await phase(4000);
  await checkViewportCorner();
  await checkArrowContact();
  await page.screenshot({ path: ".audit/paradox/mobile.png" });
  const beforeScroll = await page
    .locator('[data-viewport-corner="bottom-right"]')
    .boundingBox();
  await page.locator("#chronicle-content").scrollIntoViewIfNeeded();
  await checkViewportCorner();
  assert.deepEqual(
    await page.locator('[data-viewport-corner="bottom-right"]').boundingBox(),
    beforeScroll,
    "Viewport mine stays in the same corner when scrolling",
  );
  await page.screenshot({ path: ".audit/paradox/mobile-content.png" });
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.evaluate(() => scrollTo(0, 0));
  await phase(4000);
  await checkViewportCorner();
  await page.screenshot({ path: ".audit/paradox/composition.png" });
  results.push(
    "Viewport-corner clipping verified at seven widths, 1200×600 and 390×844; scrolling keeps the mine fixed; no horizontal overflow or clipped heading.",
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator("[data-paradox-scene]")
      .evaluate((scene) => scene.getAnimations({ subtree: true }).length),
    0,
  );
  assert.equal(
    await page
      .locator("[data-room-lighting]")
      .evaluate((room) =>
        Number(getComputedStyle(room).getPropertyValue("--paradox-light")),
      ),
    1,
  );
  const reducedText = await output.innerText();
  await page.waitForTimeout(180);
  assert.equal(await output.innerText(), reducedText);
  await page.screenshot({ path: ".audit/paradox/reduced-motion.png" });
  results.push(
    "Reduced motion disables CSS effects and typing while preserving the complete static scene.",
  );

  await page.goto(base + "/maniac-lab.html");
  assert.equal(await page.locator("h1").innerText(), "Хранитель кошмаров");
  const registry = await readFile(
    "src/app/projects/maniac/changelogs/registry.ts",
    "utf8",
  );
  assert.ok(registry.includes('version: "1.3"'));
  assert.deepEqual(failures, []);
  await writeFile(
    ".audit/paradox/checks.json",
    JSON.stringify(
      {
        results,
        failures,
        timeline: { idle, signal, echo, dark, peak, later },
      },
      null,
      2,
    ) + "\n",
  );
  for (const result of results) console.log("PASS " + result);
} finally {
  await browser.close();
}

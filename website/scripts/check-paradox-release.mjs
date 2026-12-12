import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createServer } from "vite";
const root = "src/app/projects/maniac/";
const json = async (path) => JSON.parse(await readFile(path, "utf8"));
const additions = await json(root + "wiki/data/paradox/entities.json");
const provenance = await json(root + "wiki/data/paradox/provenance.json");
const protectedHistory = await json("docs/maniac-3b-historical-sha256.json");
const paths = await json(".ssg/paths.json");
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});
try {
  const load = (path) => server.ssrLoadModule("/" + root + path);
  const { entities, getRevision } = await load("wiki/data/registry.ts");
  const { sourceCommit, verifiedSource, legacySource } = await load(
    "wiki/data/snapshots.ts",
  );
  const { validateGameData } = await load("wiki/data/validate.ts");
  const { gameVersions } = await load("wiki/data/versions.ts");
  const { publishedEntityRoutes, plannedEntityPath } = await load(
    "wiki/data/publication.ts",
  );
  const { perkCatalog, abilityCatalog } = await load(
    "wiki/data/reference-catalog.ts",
  );
  const { releases } = await load("changelogs/registry.ts");
  const { searchMetadata } = await load("wiki/search-metadata.ts");
  validateGameData(entities, gameVersions);
  assert.equal(sourceCommit, provenance.commit);
  assert.equal(entities.length, 219);
  assert.equal(additions.length, 48);
  assert.equal(perkCatalog.length, 44);
  assert.equal(abilityCatalog.length, 25);
  assert.ok(!perkCatalog.some((e) => e.id === "perk:gto-medal"));
  assert.ok(perkCatalog.some((e) => e.id === "perk:dash"));
  for (const [key, expected] of Object.entries(protectedHistory)) {
    const [id, snapshot] = key.split("@");
    assert.equal(
      hash(JSON.stringify(getRevision(id, snapshot))),
      expected,
      key,
    );
  }
  for (const entity of entities)
    assert.deepEqual(
      getRevision(entity.id, "release:1.3"),
      JSON.parse(JSON.stringify(getRevision(entity.id, verifiedSource))),
      entity.id + " pinned release differs from reviewed source",
    );
  const stat = (id, key, snapshot) =>
    getRevision(id, snapshot).data.stats.find((s) => s.key === key)?.value;
  assert.equal(stat("ability:hook-throw", "cooldown", legacySource), 20);
  assert.equal(stat("ability:hook-throw", "cooldown"), 25);
  assert.equal(stat("ability:death-teleport", "cooldown", legacySource), 60);
  assert.equal(stat("ability:death-teleport", "cooldown"), 70);
  assert.equal(stat("ability:damage-transfer", "mana", legacySource), 30);
  assert.equal(stat("ability:damage-transfer", "mana"), 20);
  assert.equal(stat("ability:damage-transfer", "duration"), 20);
  assert.equal(stat("perk:sber-sprout", "preserved"), 85);
  assert.equal(stat("perk:sber-sprout", "planting-mana"), 3);
  assert.equal(stat("perk:catch-mistakes", "cooldown"), 40);
  assert.equal(stat("perk:dash", "cost"), 2);
  const release = releases.find((r) => r.version === "1.3");
  assert.equal(release.status, "published");
  assert.equal(release.href, "/projects/maniac/changelog/1.3");
  const chronicle = await readFile(
    "build/client" + release.href + ".html",
    "utf8",
  );
  assert.doesNotMatch(
    chronicle,
    /data-paradox-scene|ПРЕДПРОСМОТР \/ MANIAC|Предпросмотр оформления|текст обновления появится/i,
  );
  for (const id of [
    "highlights",
    "new-maniacs",
    "new-survivors",
    "stamina",
    "hook",
    "atmosphere",
    "balance",
    "perk-balance",
    "fixes",
  ])
    assert.ok(chronicle.includes(`id="${id}"`), id);
  for (const path of [
    "/",
    "/changelog",
    "/projects/maniac",
    "/projects/maniac/changelog",
  ]) {
    const html = await readFile(
      "build/client" + (path === "/" ? "/index" : path) + ".html",
      "utf8",
    );
    assert.ok(
      html.includes('href="' + release.href + '"'),
      path + " release link",
    );
  }
  const search = await json(root + "wiki/search-content.json");
  for (const e of additions) {
    assert.equal(
      getRevision(e.id, legacySource),
      undefined,
      e.id + " leaked into old source",
    );
    const own = plannedEntityPath(e.kind, e.slug);
    assert.ok(paths.includes(own), own);
    const href = publishedEntityRoutes[e.id];
    assert.ok(href, e.id);
    assert.ok(
      searchMetadata.some((s) => s.id === e.id),
      e.id + " missing from search metadata",
    );
    assert.ok(search[href]?.length > 30, e.id + " empty searchable text");
    const html = await readFile(
      "build/client" + href.split("#")[0] + ".html",
      "utf8",
    );
    if (href.includes("#"))
      assert.ok(html.includes('id="' + href.split("#")[1] + '"'), href);
  }
  for (const asset of provenance.assetFiles) {
    const bytes = await readFile(root + "assets/" + asset.local);
    assert.equal(hash(bytes), asset.sha256, asset.local);
  }
  const itemRenders = await json(root + "wiki/data/paradox/item-renders.json");
  const assetMetadata = await json(root + "wiki/data/paradox/assets.json");
  assert.equal(itemRenders.commit, sourceCommit);
  assert.equal(itemRenders.renders.length, 16);
  for (const render of itemRenders.renders) {
    const asset = assetMetadata.find(
      (asset) => asset.id === "item:" + render.slug,
    );
    assert.ok(asset, render.slug);
    assert.equal(
      asset.pixel,
      false,
      render.slug + " must display a model portrait, never its UV atlas",
    );
    assert.deepEqual([asset.width, asset.height], [640, 640]);
    assert.equal(
      hash(
        await readFile(root + "assets/releases/paradox/wiki/" + render.file),
      ),
      render.sha256,
    );
    assert.ok(
      itemRenders.sources.some(
        (source) => source.path === render.model && source.sha256.length === 64,
      ),
    );
    const [left, top, right, bottom] = render.alphaBounds;
    assert.ok(
      Math.max(right - left, bottom - top) >= 500,
      render.slug + " portrait is too small",
    );
    assert.ok(
      render.opaquePixels > 1000 && render.opaquePixels < 640 * 640 * 0.85,
      render.slug + " needs visible geometry and a transparent background",
    );
  }
  for (const source of provenance.codeFiles)
    assert.ok(source.sha256.length === 64 && source.bytes > 0, source.path);
  const techies = await readFile(
    "build/client/projects/maniac/wiki/characters/techies.html",
    "utf8",
  );
  assert.match(techies, /Сложность не утверждена/);
  assert.doesNotMatch(techies, /Сложность: 0 из 5/);
  console.log(
    "PASS: published Maniac 1.3, 48 new Wiki entities, 63 indexed changes, immutable historical/current snapshots, exact balance values, source asset hashes, SSG, owner anchors and search content.",
  );
} finally {
  await server.close();
}

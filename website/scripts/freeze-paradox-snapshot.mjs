import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
const file = "src/app/projects/maniac/wiki/data/paradox/release-snapshot.json";
const existing = JSON.parse(await readFile(file, "utf8"));
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});
try {
  const { entities } = await server.ssrLoadModule(
    "/src/app/projects/maniac/wiki/data/registry.ts",
  );
  const { verifiedSource, sourceCommit } = await server.ssrLoadModule(
    "/src/app/projects/maniac/wiki/data/snapshots.ts",
  );
  assert.equal(sourceCommit, "73c914e0bfeb8eb3ec111d20baea11fe25403216");
  const next = JSON.parse(
    JSON.stringify(
      Object.fromEntries(
        entities.map((e) => {
          assert.ok(e.revisions[verifiedSource], e.id);
          return [e.id, e.revisions[verifiedSource]];
        }),
      ),
    ),
  );
  if (Object.keys(existing).length) {
    assert.deepEqual(
      next,
      existing,
      "Published 1.3 snapshot is immutable; review explicit corrections rather than regenerating it.",
    );
    console.log("PASS: published 1.3 snapshot matches reviewed source.");
  } else {
    await writeFile(file, JSON.stringify(next, null, 2) + "\n");
    console.log(`Pinned ${entities.length} entity revisions for Maniac 1.3.`);
  }
  const catalogFile =
    "src/app/projects/maniac/wiki/data/paradox/character-catalog.json";
  const metadata = JSON.parse(
    await readFile(
      "src/app/projects/maniac/wiki/data/paradox/character-meta.json",
      "utf8",
    ),
  );
  const catalog = metadata.map((entry) => ({
    ...entry,
    data: next[entry.id].data,
  }));
  assert.deepEqual(
    JSON.parse(await readFile(catalogFile, "utf8")),
    catalog,
    "Compact character catalog must match current reviewed entity data.",
  );
} finally {
  await server.close();
}

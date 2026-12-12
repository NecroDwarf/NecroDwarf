// Run manually: node scripts/prepare-paradox-media.mjs <approved GIF directory>
import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

if (!process.argv[2]) throw new Error("Pass the approved GIF directory.");
const source = resolve(process.argv[2]);
const destination = "src/app/projects/maniac/assets/releases/paradox/media";
await mkdir(destination, { recursive: true });
const files = [
  "warden-echolocation",
  "warden-wave",
  "scp-173",
  "run",
  "jump",
  "stamina-exhaustion",
  "roll-concrete",
];
const entries = [];
for (const name of files) {
  const original = await readFile(join(source, name + ".gif"));
  const metadata = await sharp(original, { animated: true }).metadata();
  const animation = await sharp(original, { animated: true })
    .webp({ quality: 82, effort: 5, loop: 0 })
    .toBuffer();
  // The wave needs a frame with visible echoes rather than the dark cooldown.
  const posterFrame =
    name === "warden-wave" ? 40 : Math.floor(metadata.pages / 2);
  const poster = await sharp(original, {
    page: posterFrame,
    pages: 1,
  })
    .webp({ quality: 85 })
    .toBuffer();
  const useWebp = animation.length < original.length;
  const file = name + (useWebp ? ".webp" : ".gif");
  const optimized = useWebp ? animation : original;
  await writeFile(join(destination, file), optimized);
  await writeFile(join(destination, name + ".poster.webp"), poster);
  const entry = {
    name,
    source: "docs/media/approved/" + name + ".gif",
    sourceSha256: createHash("sha256").update(original).digest("hex"),
    width: metadata.width,
    height: metadata.pageHeight,
    frames: metadata.pages,
    posterFrame,
    duration: metadata.delay.reduce((sum, delay) => sum + delay, 0),
    file,
    sourceBytes: original.length,
    animationBytes: optimized.length,
    posterBytes: poster.length,
  };
  entries.push(entry);
  console.log(`${name}: ${original.length} → ${optimized.length} bytes`);
}
await writeFile(
  join(destination, "sources.json"),
  JSON.stringify(entries, null, 2) + "\n",
);

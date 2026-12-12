// Stylized, seeded sculk decal. One material/alpha field across colonies and filaments.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
const folder = "src/app/projects/maniac/assets/releases/paradox";
const source = await readFile(folder + "/sculk.png");
const browser = await chromium.launch({
  channel: process.env.MANIAC_BROWSER || "msedge",
  headless: true,
});
try {
  const page = await browser.newPage();
  const result = await page.evaluate(
    async (texture) => {
      const W = 320,
        H = 720,
        seed = 17361;
      const hash = (x, y) => {
        let n = Math.imul(x ^ seed, 374761393) + Math.imul(y, 668265263);
        n = Math.imul(n ^ (n >>> 13), 1274126177);
        return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
      };
      let state = seed;
      const random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
      const smooth = (x) => x * x * (3 - 2 * x),
        mix = (a, b, t) => a + (b - a) * t;
      function noise(x, y) {
        const X = Math.floor(x),
          Y = Math.floor(y),
          u = smooth(x - X),
          v = smooth(y - Y);
        return mix(
          mix(hash(X, Y), hash(X + 1, Y), u),
          mix(hash(X, Y + 1), hash(X + 1, Y + 1), u),
          v,
        );
      }
      const image = new Image();
      image.src = texture;
      await image.decode();
      const tile = document.createElement("canvas");
      tile.width = tile.height = 16;
      const tc = tile.getContext("2d");
      tc.drawImage(image, 0, 0, 16, 16, 0, 0, 16, 16);
      const original = tc.getImageData(0, 0, 16, 16).data;
      const network = document.createElement("canvas");
      network.width = W;
      network.height = H;
      const n = network.getContext("2d");
      n.strokeStyle = "#fff";
      n.lineCap = "round";
      n.lineJoin = "round";
      let segments = 0;
      function tendril(x, y, angle, length, width, depth) {
        const step = 4,
          count = Math.ceil(length / step);
        let a = angle;
        for (let i = 0; i < count; i++) {
          a += (random() - 0.5) * 0.7;
          const xx = x + Math.cos(a) * step,
            yy = y + Math.sin(a) * step;
          n.lineWidth = Math.max(0.35, width * (1 - (i / count) * 0.82));
          n.beginPath();
          n.moveTo(x, y);
          n.lineTo(xx, yy);
          n.stroke();
          segments++;
          if (depth > 0 && i > 2 && i < count - 4 && random() < 0.085)
            tendril(
              x,
              y,
              a + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.8),
              length * (0.19 + random() * 0.16),
              width * 0.43,
              depth - 1,
            );
          x = xx;
          y = yy;
          if (x < -35 || x > W + 35 || y < -35 || y > H + 35) break;
        }
      }
      tendril(25, H + 8, -1.27, 610, 7, 3);
      tendril(-10, 90, 0.52, 330, 4, 3);
      tendril(18, 490, -0.28, 305, 5, 3);
      tendril(165, H + 15, -1.72, 350, 4, 3);
      // Connected, uneven stems join the beds instead of leaving isolated round stains.
      const stems = [
        [
          [8, 730],
          [35, 610],
          [78, 548],
          [53, 444],
          [112, 364],
          [86, 273],
          [45, 193],
          [24, 80],
          [-8, -15],
        ],
        [
          [54, 444],
          [135, 418],
          [185, 356],
          [256, 333],
          [326, 307],
        ],
        [
          [82, 550],
          [153, 570],
          [198, 538],
          [258, 540],
          [329, 492],
        ],
        [
          [87, 273],
          [157, 241],
          [176, 175],
          [242, 102],
          [280, -12],
        ],
      ];
      for (const points of stems) {
        for (let j = 1; j < points.length; j++) {
          const [sx, sy] = points[j - 1],
            [ex, ey] = points[j];
          const steps = Math.ceil(Math.hypot(ex - sx, ey - sy) / 5);
          let px = sx,
            py = sy;
          for (let k = 1; k <= steps; k++) {
            const t = k / steps;
            const xx = mix(sx, ex, t) + (random() - 0.5) * 5,
              yy = mix(sy, ey, t) + (random() - 0.5) * 5;
            n.lineWidth = Math.max(
              0.7,
              (points === stems[0] ? 13 : 9) *
                (1 - (j - 1 + t) / points.length),
            );
            n.beginPath();
            n.moveTo(px, py);
            n.lineTo(xx, yy);
            n.stroke();
            if (k % 9 === 0)
              tendril(
                xx,
                yy,
                Math.atan2(ey - sy, ex - sx) + (random() < 0.5 ? -1 : 1),
                20 + random() * 45,
                1.8,
                1,
              );
            px = xx;
            py = yy;
            segments++;
          }
        }
      }
      const colonies = [
        { x: 12, y: 640, rx: 225, ry: 196 },
        { x: 56, y: 435, rx: 137, ry: 120 },
        { x: 113, y: 273, rx: 105, ry: 98 },
        { x: 9, y: 63, rx: 111, ry: 109 },
        { x: 241, y: 94, rx: 77, ry: 84 },
        { x: 287, y: 534, rx: 73, ry: 111 },
      ];
      for (const c of colonies)
        for (let i = 0; i < 15; i++) {
          const a = random() * Math.PI * 2;
          tendril(
            c.x + Math.cos(a) * c.rx * 0.35,
            c.y + Math.sin(a) * c.ry * 0.35,
            a,
            35 + random() * 85,
            1 + random() * 1.7,
            2,
          );
        }
      const wire = n.getImageData(0, 0, W, H).data;
      const matter = document.createElement("canvas"),
        emission = document.createElement("canvas");
      matter.width = emission.width = W;
      matter.height = emission.height = H;
      const mc = matter.getContext("2d"),
        ec = emission.getContext("2d"),
        m = mc.createImageData(W, H),
        e = ec.createImageData(W, H);
      let infected = 0,
        luminous = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          let field = -1;
          const broad =
            noise(x / 37, y / 43) * 0.58 +
            noise(x / 13, y / 17) * 0.28 +
            noise(x / 4, y / 5) * 0.14;
          for (const c of colonies) {
            const dx = (x + (noise(x / 43, y / 51) - 0.5) * 38 - c.x) / c.rx,
              dy = (y + (noise(x / 39 + 21, y / 47) - 0.5) * 42 - c.y) / c.ry;
            field = Math.max(
              field,
              1 - Math.hypot(dx, dy) + broad * 0.9 - 0.65,
            );
          }
          const bed = Math.max(0, Math.min(1, field / 0.095)),
            vein = wire[i + 3] / 255;
          const alpha = Math.max(
            bed,
            vein * (0.65 + noise(x / 9, y / 11) * 0.35),
          );
          if (alpha < 0.015) continue;
          const cellX = Math.floor(x / 16),
            cellY = Math.floor(y / 16),
            turn = Math.floor(hash(cellX, cellY) * 4);
          let u = x % 16,
            v = y % 16;
          if (turn === 1) [u, v] = [v, 15 - u];
          else if (turn === 2) [u, v] = [15 - u, 15 - v];
          else if (turn === 3) [u, v] = [15 - v, u];
          const t = (v * 16 + u) * 4,
            r = original[t],
            g = original[t + 1],
            b = original[t + 2],
            grain = 0.86 + hash(x, y) * 0.28;
          m.data.set(
            [
              Math.round((6 + r * 0.3) * grain),
              Math.round((15 + g * 0.42) * grain),
              Math.round((20 + b * 0.44) * grain),
              Math.round(alpha * 255),
            ],
            i,
          );
          infected++;
          // Cyan flecks and fine vein interiors emit; the dark material itself stays dark.
          const fleck = Math.max(0, (Math.max(g, b) - 42) / 135),
            thread =
              vein > 0.5 && bed < 0.7 ? 0.07 + noise(x / 11, y / 13) * 0.09 : 0;
          const light = Math.min(0.92, Math.max(fleck * 0.85, thread)) * alpha;
          if (light > 0.025) {
            e.data.set(
              [
                49,
                194 + Math.round(hash(x + 9, y) * 32),
                184 + Math.round(hash(x, y + 5) * 34),
                Math.round(light * 255),
              ],
              i,
            );
            luminous++;
          }
        }
      mc.putImageData(m, 0, 0);
      ec.putImageData(e, 0, 0);
      function output(canvas) {
        const final = document.createElement("canvas");
        final.width = 640;
        final.height = 1440;
        const ctx = final.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(canvas, 0, 0, 640, 1440);
        return final.toDataURL("image/webp", 0.98);
      }
      return {
        matter: output(matter),
        emission: output(emission),
        colonies: colonies.length,
        segments,
        infected,
        luminous,
      };
    },
    "data:image/png;base64," + source.toString("base64"),
  );
  const renders = [];
  for (const [key, file] of [
    ["matter", "sculk-colony.webp"],
    ["emission", "sculk-emission.webp"],
  ]) {
    const bytes = Buffer.from(result[key].split(",")[1], "base64");
    await writeFile(folder + "/" + file, bytes);
    renders.push({
      file,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    });
    console.log(file + ": " + bytes.length + " bytes");
  }
  await writeFile(
    folder + "/sculk-art.json",
    JSON.stringify(
      {
        seed: 17361,
        size: [640, 1440],
        logicalPixels: [320, 720],
        sourceTexture: "Minecraft 1.20.1 sculk.png, first frame",
        sourceSha256: createHash("sha256").update(source).digest("hex"),
        style:
          "Original sculk palette remixed into a unified pixel material, irregular colonies and branching static infection filaments; separate cyan emission",
        colonies: result.colonies,
        segments: result.segments,
        infectedPixels: result.infected,
        luminousPixels: result.luminous,
        renders,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser.close();
}

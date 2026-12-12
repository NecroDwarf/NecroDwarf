// Offline inventory portraits, using original geometry and UVs. No runtime 3D on Wiki pages.
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createServer } from "vite";
import { chromium } from "playwright";
import { Euler, Group, Matrix4, Quaternion, Vector3 } from "three";
import { cubeGeometry } from "./convert-maniac-model.mjs";

const repo =
  process.env.MANIAC_SOURCE_ROOT || "E:/coding/Github/Maniac-mod-evolution";
const commit = "73c914e0bfeb8eb3ec111d20baea11fe25403216";
const root = "src/main/resources/assets/maniacrev/";
const folder = "src/app/projects/maniac/assets/releases/paradox/wiki/";
const dataFolder = "src/app/projects/maniac/wiki/data/paradox/";
const sources = new Map();
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
function source(path) {
  if (!sources.has(path))
    sources.set(
      path,
      execFileSync("git", [
        "-c",
        `safe.directory=${repo}`,
        "-C",
        repo,
        "show",
        `${commit}:${root}${path}`,
      ]),
    );
  return sources.get(path);
}
const json = (path) => JSON.parse(source(path));
const texture = (path) =>
  `data:image/png;base64,${source(`textures/${path}.png`).toString("base64")}`;
const point = ([x = 0, y = 0, z = 0] = []) => new Vector3(-x, y, z);
const rotation = ([x = 0, y = 0, z = 0] = []) =>
  new Quaternion().setFromEuler(
    new Euler(
      (-x * Math.PI) / 180,
      (-y * Math.PI) / 180,
      (z * Math.PI) / 180,
      "ZYX",
    ),
  );

function bedrock(name, texturePath) {
  const modelPath = `geo/${name}.geo.json`;
  const geometry = json(modelPath)["minecraft:geometry"][0];
  const nodes = new Map(geometry.bones.map((b) => [b.name, new Group()]));
  const group = new Group();
  for (const bone of geometry.bones) {
    const node = nodes.get(bone.name),
      parent = geometry.bones.find((b) => b.name === bone.parent);
    node.position.copy(
      point(bone.pivot).sub(point(parent?.pivot)).divideScalar(16),
    );
    node.quaternion.copy(rotation(bone.rotation));
    (parent ? nodes.get(parent.name) : group).add(node);
  }
  group.updateMatrixWorld(true);
  const parts = [];
  for (const bone of geometry.bones)
    for (const cube of bone.cubes ?? []) {
      const part = cubeGeometry(
        cube,
        bone,
        geometry.description.texture_width,
        geometry.description.texture_height,
      );
      const matrix = nodes.get(bone.name).matrixWorld;
      for (let i = 0; i < part.positions.length; i += 3)
        part.positions.splice(
          i,
          3,
          ...new Vector3(...part.positions.slice(i, i + 3))
            .applyMatrix4(matrix)
            .toArray(),
        );
      // TextureLoader uses bottom-up UVs; cubeGeometry emits the Bedrock top-down convention.
      for (let i = 1; i < part.uvs.length; i += 2)
        part.uvs[i] = 1 - part.uvs[i];
      parts.push({ ...part, texture: "main" });
    }
  return {
    model: root + modelPath,
    parts,
    textures: { main: texture(texturePath) },
    direction: [1.3, 0.9, -1.7],
  };
}

function javaItem(name) {
  const modelPath = `models/item/${name}.json`,
    model = json(modelPath);
  if (!model.elements?.length)
    throw new Error("Missing original item geometry: " + name);
  const textures = {};
  function resolveTexture(key, seen = []) {
    if (seen.includes(key)) throw new Error("Texture cycle: " + name);
    const value = model.textures[key];
    if (value.startsWith("#"))
      return resolveTexture(value.slice(1), [...seen, key]);
    if (!value.startsWith("maniacrev:"))
      throw new Error("Unexpected texture namespace: " + value);
    return texture(value.slice("maniacrev:".length));
  }
  const parts = [];
  for (const element of model.elements) {
    const [x, y, z] = element.from,
      [X, Y, Z] = element.to;
    const faces = {
      south: [
        [x, Y, Z],
        [x, y, Z],
        [X, y, Z],
        [X, Y, Z],
      ],
      north: [
        [X, Y, z],
        [X, y, z],
        [x, y, z],
        [x, Y, z],
      ],
      east: [
        [X, Y, Z],
        [X, y, Z],
        [X, y, z],
        [X, Y, z],
      ],
      west: [
        [x, Y, z],
        [x, y, z],
        [x, y, Z],
        [x, Y, Z],
      ],
      up: [
        [x, Y, z],
        [x, Y, Z],
        [X, Y, Z],
        [X, Y, z],
      ],
      down: [
        [x, y, Z],
        [x, y, z],
        [X, y, z],
        [X, y, Z],
      ],
    };
    const matrix = new Matrix4();
    if (element.rotation) {
      const { origin, axis, angle, rescale } = element.rotation;
      const scale = new Vector3(1, 1, 1);
      if (rescale)
        for (const a of ["x", "y", "z"])
          if (a !== axis) scale[a] = 1 / Math.cos((angle * Math.PI) / 180);
      matrix
        .compose(
          new Vector3(...origin),
          new Quaternion().setFromAxisAngle(
            new Vector3(...{ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis]),
            (angle * Math.PI) / 180,
          ),
          scale,
        )
        .multiply(new Matrix4().makeTranslation(...origin.map((v) => -v)));
    }
    for (const [direction, face] of Object.entries(element.faces)) {
      const key = face.texture.slice(1);
      textures[key] ??= resolveTexture(key);
      if (!face.uv) throw new Error("Missing explicit UVs: " + name);
      const [u, v, U, V] = face.uv;
      const coords = [
        [u / 16, 1 - v / 16],
        [u / 16, 1 - V / 16],
        [U / 16, 1 - V / 16],
        [U / 16, 1 - v / 16],
      ];
      parts.push({
        positions: faces[direction].flatMap((p) =>
          new Vector3(...p).applyMatrix4(matrix).divideScalar(16).toArray(),
        ),
        uvs: coords.flatMap(
          (_, i) => coords[(i + (face.rotation ?? 0) / 90) % 4],
        ),
        indices: [0, 1, 2, 0, 2, 3],
        texture: key,
      });
    }
  }
  return { model: root + modelPath, parts, textures, direction: [1.4, 1, 2] };
}

// The three previously rendered items already have correct portraits.
const jobs = [
  ["techies-helmet", bedrock("techies_helmet", "item/techies_helmet")],
  ["techies-remote", bedrock("techies_remote", "item/techies_remote")],
  [
    "techies-mine-green",
    {
      ...bedrock("techies_mine_green", "item/techies_mine_green"),
      direction: [0.8, 2.5, -1.2],
    },
  ],
  [
    "techies-mine-blue",
    {
      ...bedrock("techies_mine_blue", "item/techies_mine_blue"),
      direction: [0.8, 2.5, -1.2],
    },
  ],
  ["helsing-crossbow", bedrock("helsing_crossbow", "item/helsing_crossbow")],
  ["helsing-hat", bedrock("helsing_hat", "armor/helsing_hat")],
  ...["iron", "rune", "silver", "enchanted"].map((kind) => [
    `helsing-${kind}-bolt`,
    {
      ...javaItem(`helsing_${kind}_bolt`),
      direction: [1.6, 0.45, 2],
      tilt: 0.6,
    },
  ]),
  ["pepper-canister", javaItem("pepper_canister")],
  ["forester-flashlight", javaItem("forester_flashlight")],
  ...["tablet", "remote", "barricade", "scrap"].map((kind) => [
    `engineer-${kind}`,
    bedrock(
      `engineer_${kind}`,
      `${kind === "barricade" ? "block" : "item"}/engineer_${kind}`,
    ),
  ]),
].map(([slug, job]) => ({ slug, ...job }));

const renderSource = `import * as T from 'three';
window.renderItem = async job => {
 const renderer = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(640,640);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 const materials={};
 for(const [key,url] of Object.entries(job.textures)){
  const map=await new T.TextureLoader().loadAsync(url);map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;
  materials[key]=new T.MeshStandardMaterial({map,alphaTest:.1,side:T.DoubleSide,roughness:.8});
 }
 for(const part of job.parts){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(part.positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(part.uvs,2));geo.setIndex(part.indices);geo.computeVertexNormals();group.add(new T.Mesh(geo,materials[part.texture]));}
 scene.add(new T.HemisphereLight(0xffffff,0x747b83,2));
 const light=new T.DirectionalLight(0xffffff,2.5);light.position.set(-3,6,5);scene.add(light);
 const fill=new T.DirectionalLight(0xffffff,1);fill.position.set(4,2,-4);scene.add(fill);
 scene.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group),center=bounds.getCenter(new T.Vector3());
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);camera.position.copy(center).add(new T.Vector3(...job.direction).normalize().multiplyScalar(5));camera.lookAt(center);camera.rotateZ(job.tilt??0);camera.updateMatrixWorld();
 const projected=new T.Box3();group.traverse(n=>{if(!n.isMesh)return;const p=n.geometry.getAttribute('position');for(let i=0;i<p.count;i++)projected.expandByPoint(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld).applyMatrix4(camera.matrixWorldInverse));});
 const size=projected.getSize(new T.Vector3()),mid=projected.getCenter(new T.Vector3()),half=Math.max(size.x,size.y)/2/.86;
 camera.left=mid.x-half;camera.right=mid.x+half;camera.bottom=mid.y-half;camera.top=mid.y+half;camera.updateProjectionMatrix();renderer.render(scene,camera);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=640;const ctx=canvas.getContext('2d');ctx.drawImage(renderer.domElement,0,0);
 const pixels=ctx.getImageData(0,0,640,640).data;let minX=640,minY=640,maxX=-1,maxY=-1,count=0;
 for(let y=0;y<640;y++)for(let x=0;x<640;x++)if(pixels[(y*640+x)*4+3]>16){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);count++;}
 const result={image:canvas.toDataURL('image/webp',.94),alphaBounds:[minX,minY,maxX,maxY],opaquePixels:count};
 group.traverse(n=>{if(n.isMesh)n.geometry.dispose()});for(const material of Object.values(materials)){material.map.dispose();material.dispose();}renderer.dispose();renderer.forceContextLoss();return result;
};`;
const server = await createServer({
  appType: "custom",
  server: { host: "127.0.0.1", port: 5189, strictPort: true },
  plugins: [
    {
      name: "paradox-wiki-item-render",
      resolveId(id) {
        if (id === "/render-items.js") return "\0render-items";
      },
      load(id) {
        if (id === "\0render-items") return renderSource;
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url !== "/") return next();
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<html><script type="module" src="/render-items.js"></script></html>',
          );
        });
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: process.env.MANIAC_BROWSER || "msedge",
    headless: true,
  });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5189");
  await page.waitForFunction(() => window.renderItem);
  const renders = [];
  for (const job of jobs) {
    const result = await page.evaluate((job) => window.renderItem(job), job);
    if (result.opaquePixels < 1000)
      throw new Error("Empty model render: " + job.slug);
    const file = `paradox-${job.slug}.webp`,
      bytes = Buffer.from(result.image.split(",")[1], "base64");
    await writeFile(folder + file, bytes);
    renders.push({
      slug: job.slug,
      file,
      model: job.model,
      sha256: hash(bytes),
      bytes: bytes.length,
      size: [640, 640],
      direction: job.direction,
      tilt: job.tilt ?? 0,
      alphaBounds: result.alphaBounds,
      opaquePixels: result.opaquePixels,
    });
    console.log(file + ": " + bytes.length + " bytes");
  }
  await writeFile(
    dataFolder + "item-renders.json",
    JSON.stringify(
      {
        commit,
        renderer:
          "Offline Three.js orthographic; original model geometry and UVs; nearest-filtered original textures; transparent background",
        sources: [...sources].map(([path, bytes]) => ({
          path: root + path,
          sha256: hash(bytes),
        })),
        renders,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser?.close();
  await server.close();
}

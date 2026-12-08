// Offline renders of the original 1.3 equipment. The source repository is read only.
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createServer } from "vite";
import { chromium } from "playwright";
import { Group, Matrix4, Euler, Quaternion, Vector3 } from "three";
import { cubeGeometry } from "./convert-maniac-model.mjs";

const repo =
  process.env.MANIAC_SOURCE_REPO || "E:/coding/Github/Maniac-mod-evolution";
const commit = "90f81fbb1ccf4c3b484d8a400ae38d5ae3b3298b";
const root = "src/main/resources/assets/maniacrev/";
const output = "src/app/projects/maniac/assets/releases/paradox";
const sources = new Map();
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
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
const texture = (path) =>
  `data:image/png;base64,${source(`textures/${path}.png`).toString("base64")}`;

function bedrock(name, texturePath) {
  const geometry = JSON.parse(source(`geo/${name}.geo.json`))[
    "minecraft:geometry"
  ][0];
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
      const data = cubeGeometry(
        cube,
        bone,
        geometry.description.texture_width,
        geometry.description.texture_height,
      );
      const matrix = nodes.get(bone.name).matrixWorld;
      for (let i = 0; i < data.positions.length; i += 3) {
        const p = new Vector3(...data.positions.slice(i, i + 3)).applyMatrix4(
          matrix,
        );
        data.positions.splice(i, 3, ...p.toArray());
      }
      // Three's TextureLoader flips images; the Bedrock converter emits top-down UVs.
      for (let i = 1; i < data.uvs.length; i += 2)
        data.uvs[i] = 1 - data.uvs[i];
      parts.push(data);
    }
  return {
    name,
    parts,
    texture: texture(texturePath),
    direction: [1.3, 0.9, -1.7],
  };
}

function bolt() {
  const model = JSON.parse(source("models/item/helsing_silver_bolt.json"));
  const parts = [];
  for (const el of model.elements) {
    const [x, y, z] = el.from,
      [X, Y, Z] = el.to;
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
    if (el.rotation) {
      const { origin, axis, angle, rescale } = el.rotation;
      const pivot = new Vector3(...origin),
        q = new Quaternion().setFromAxisAngle(
          new Vector3(...{ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis]),
          (angle * Math.PI) / 180,
        );
      const scale = new Vector3(1, 1, 1);
      if (rescale)
        for (const a of ["x", "y", "z"])
          if (a !== axis) scale[a] = 1 / Math.cos((angle * Math.PI) / 180);
      matrix
        .compose(pivot, q, scale)
        .multiply(new Matrix4().makeTranslation(...origin.map((v) => -v)));
    }
    for (const [dir, face] of Object.entries(el.faces)) {
      if (!face.uv) throw Error(`Missing bolt UV: ${dir}`);
      const [u, v, U, V] = face.uv,
        coords = [
          [u / 16, 1 - v / 16],
          [u / 16, 1 - V / 16],
          [U / 16, 1 - V / 16],
          [U / 16, 1 - v / 16],
        ];
      parts.push({
        positions: faces[dir].flatMap((p) =>
          new Vector3(...p).applyMatrix4(matrix).divideScalar(16).toArray(),
        ),
        uvs: coords.flatMap(
          (_, i) => coords[(i + (face.rotation ?? 0) / 90) % 4],
        ),
        indices: [0, 1, 2, 0, 2, 3],
      });
    }
  }
  return {
    name: "helsing-bolt",
    parts,
    texture: texture("item/helsing_bolt_silver_item"),
    direction: [1.6, 0.45, 2],
    tilt: 1.83,
    size: [640, 320],
    insertion: [0.5, 11 / 16, 0.5],
  };
}

const jobs = [
  bedrock("engineer_panel", "block/engineer_panel"),
  {
    ...bedrock("techies_mine_red", "item/techies_mine_red"),
    direction: [0.8, 2.5, -1.2],
    modelScale: [1, 1.15, 1],
    tilt: 0.15,
  },
  {
    ...bedrock("forester_trap", "block/forester_trap"),
    modelRotation: [-Math.PI / 2, 0, 0],
    direction: [0.4, 0.15, -2],
  },
  bolt(),
];
const sourceCode = `import * as T from 'three'; window.renderParadox = async (job) => {
 const renderer = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const [width,height]=job.size??[640,640];renderer.setSize(width,height); renderer.setClearColor(0,0); renderer.outputColorSpace=T.SRGBColorSpace;
 if(job.insertion)renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),job.insertion[1])];
 const scene=new T.Scene(),group=new T.Group(); scene.add(group);
 const map=await new T.TextureLoader().loadAsync(job.texture);map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;
 const material=new T.MeshStandardMaterial({map,alphaTest:.1,side:T.DoubleSide,roughness:.8});
 for(const part of job.parts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(part.positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(part.uvs,2));g.setIndex(part.indices);g.computeVertexNormals();group.add(new T.Mesh(g,material));}
 scene.add(new T.HemisphereLight(0xc9ebe5,0x35312c,2));
 const key=new T.DirectionalLight(0xffe6bf,3.8);key.position.set(3,5,4);scene.add(key);
 const rim=new T.DirectionalLight(0x5dcac9,2.4);rim.position.set(-4,1,-2);scene.add(rim);
 if(job.modelRotation)group.rotation.fromArray(job.modelRotation);
 if(job.modelScale)group.scale.fromArray(job.modelScale);
 scene.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group),center=bounds.getCenter(new T.Vector3());
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);camera.position.copy(center).add(new T.Vector3(...job.direction).normalize().multiplyScalar(5));camera.lookAt(center);camera.rotateZ(job.tilt??0);camera.updateMatrixWorld();
 const projected=new T.Box3();group.traverse(n=>{if(!n.isMesh)return;const p=n.geometry.getAttribute('position');for(let i=0;i<p.count;i++){const vertex=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);if(job.insertion)vertex.y=Math.min(vertex.y,job.insertion[1]);projected.expandByPoint(vertex.applyMatrix4(camera.matrixWorldInverse));}});
 const size=projected.getSize(new T.Vector3()),mid=projected.getCenter(new T.Vector3()),aspect=width/height,half=Math.max(size.x/aspect,size.y)/2/.86;
 camera.left=mid.x-half*aspect;camera.right=mid.x+half*aspect;camera.bottom=mid.y-half;camera.top=mid.y+half;camera.updateProjectionMatrix();renderer.render(scene,camera);
 const contact=job.insertion?new T.Vector3(...job.insertion).project(camera):undefined;
 const result={image:renderer.domElement.toDataURL('image/webp',.94),insertion:contact?[(contact.x+1)*50,(1-contact.y)*50]:undefined};
 group.traverse(n=>{if(n.isMesh)n.geometry.dispose()});map.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();return result;
};`;
const server = await createServer({
  appType: "custom",
  server: { host: "127.0.0.1", port: 5188, strictPort: true },
  plugins: [
    {
      name: "paradox-equipment-render",
      resolveId(id) {
        if (id === "/paradox-render.js") return "\0paradox-render";
      },
      load(id) {
        if (id === "\0paradox-render") return sourceCode;
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url !== "/") return next();
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<html><script type="module" src="/paradox-render.js"></script></html>',
          );
        });
      },
    },
  ],
});
let browser;
try {
  await mkdir(output, { recursive: true });
  await server.listen();
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5188");
  await page.waitForFunction(() => window.renderParadox);
  const renders = [];
  for (const job of jobs) {
    const data = await page.evaluate((job) => window.renderParadox(job), job),
      bytes = Buffer.from(data.image.split(",")[1], "base64"),
      file = `${job.name}.webp`;
    await writeFile(`${output}/${file}`, bytes);
    renders.push({
      file,
      sha256: sha(bytes),
      bytes: bytes.length,
      direction: job.direction,
      tilt: job.tilt ?? 0,
      modelRotation: job.modelRotation ?? [0, 0, 0],
      modelScale: job.modelScale ?? [1, 1, 1],
      size: job.size ?? [640, 640],
      insertion: data.insertion,
    });
    console.log(`${file}: ${bytes.length} bytes`);
  }
  const sourceCommit = execFileSync(
    "git",
    [
      "-c",
      `safe.directory=${repo}`,
      "-C",
      repo,
      "rev-parse",
      `${commit}^{commit}`,
    ],
    { encoding: "utf8" },
  ).trim();
  await writeFile(
    `${output}/provenance.json`,
    JSON.stringify(
      {
        sourceCommit,
        renderer:
          "Three.js offline orthographic; original geometry and nearest-filtered textures; static bind pose",
        size: [640, 640],
        sources: [...sources].map(([path, bytes]) => ({
          path: root + path,
          sha256: sha(bytes),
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

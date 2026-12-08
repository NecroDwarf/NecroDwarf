// Original environment artwork, rendered offline. No runtime WebGL or dependencies.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { createServer } from "vite";
import { chromium } from "playwright";

const output = "src/app/projects/maniac/assets/releases/paradox";
// Read two vanilla texture entries without extracting or changing the client jar.
const clientJar =
  process.env.MANIAC_CLIENT_JAR ||
  join(
    homedir(),
    ".gradle/caches/forge_gradle/minecraft_repo/versions/1.20.1/client.jar",
  );
const jar = await readFile(clientJar);
function zipEntry(name) {
  let end = jar.length - 22;
  while (
    end >= Math.max(0, jar.length - 65557) &&
    jar.readUInt32LE(end) !== 0x06054b50
  )
    end--;
  if (end < 0 || jar.readUInt32LE(end) !== 0x06054b50)
    throw Error("Missing ZIP directory");
  let at = jar.readUInt32LE(end + 16);
  while (jar.readUInt32LE(at) === 0x02014b50) {
    const length = jar.readUInt16LE(at + 28),
      extra = jar.readUInt16LE(at + 30),
      comment = jar.readUInt16LE(at + 32);
    if (jar.toString("utf8", at + 46, at + 46 + length) === name) {
      const offset = jar.readUInt32LE(at + 42),
        start =
          offset +
          30 +
          jar.readUInt16LE(offset + 26) +
          jar.readUInt16LE(offset + 28),
        data = jar.subarray(start, start + jar.readUInt32LE(at + 20)),
        method = jar.readUInt16LE(at + 10);
      if (method !== 0 && method !== 8)
        throw Error("Unsupported ZIP compression");
      return method === 8 ? inflateRawSync(data) : data;
    }
    at += 46 + length + extra + comment;
  }
  throw Error("Missing vanilla texture: " + name);
}
const textureSources = [];
await mkdir(output, { recursive: true });
for (const name of ["sculk", "sculk_vein"]) {
  const path = "assets/minecraft/textures/block/" + name + ".png",
    bytes = zipEntry(path);
  await writeFile(output + "/" + name + ".png", bytes);
  textureSources.push({
    path,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    use: "First 16×16 frame of the original 16×64 sheet, clipped by the SVG pattern",
  });
}
const code = `import * as T from 'three';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(640,1440);renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
let seed=173;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
const ctx=canvas.getContext('2d'),im=ctx.createImageData(512,512);
for(let i=0;i<im.data.length;i+=4){const v=104+random()*30;im.data.set([v,v+2,v-1,255],i);}ctx.putImageData(im,0,0);
for(let i=0;i<500;i++){ctx.fillStyle='rgba(20,28,25,'+(random()*.08)+')';ctx.fillRect(random()*512,random()*512,random()*3,random()*15);}
const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(1.4,3);
const cement=new T.MeshStandardMaterial({map:texture,roughness:.96,color:0xb6bbb2});
const steel=new T.MeshStandardMaterial({color:0x37423e,roughness:.8,metalness:.4});
const seam=new T.MeshStandardMaterial({color:0x161e1c,roughness:1});
const scene=new T.Scene();scene.background=new T.Color(0x171f1d);
function box(w,h,d,x,y,z,material=cement){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;}
box(4.5,10.2,.25,0,0,0);
for(const y of [-3.1,-.55,2.1])box(4.5,.025,.02,0,y,.14,seam);
for(const x of [-1.85,1.65])box(.025,10.2,.02,x,0,.14,seam);
box(.055,10.2,.07,1.86,0,.2,steel);
box(4.5,.12,.1,0,-4.6,.18,steel);
for(const y of [-4.3,-2.9,-.35,2.3,4.65])for(const x of [-1.7,1.5]){
 const screw=new T.Mesh(new T.CylinderGeometry(.025,.025,.018,8),steel);screw.rotation.x=Math.PI/2;screw.position.set(x,y,.155);scene.add(screw);
}
box(2.5,.18,.18,-.25,4.03,.22,steel);
box(2.22,.035,.02,-.25,4.03,.32,new T.MeshBasicMaterial({color:0xc2d6c6}));
scene.add(new T.HemisphereLight(0xc9d4c9,0x26312b,1.5));
const light=new T.DirectionalLight(0xe4e9dc,3.8);light.position.set(-2,5,9);light.castShadow=true;light.shadow.mapSize.set(1024,1024);scene.add(light);
const camera=new T.OrthographicCamera(-2.2,2.2,4.95,-4.95,.1,40);camera.position.set(0,0,10);camera.lookAt(0,0,0);
window.renderEnvironment=()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/webp',.84);};
window.renderBlood=()=>{
 seed=17331;const c=document.createElement('canvas');c.width=640;c.height=1440;const b=c.getContext('2d');
 function smear(x,y,r){
  b.fillStyle='#54201e';for(let i=0;i<55;i++){b.globalAlpha=.08+random()*.2;b.beginPath();b.ellipse(x+(random()-.5)*r*1.6,y+(random()-.5)*r,r*(.07+random()*.28),r*(.035+random()*.11),random()*.8-.4,0,Math.PI*2);b.fill();}
  b.lineCap='round';for(let i=0;i<21;i++){b.strokeStyle=i%3?'#5c2421':'#371916';b.globalAlpha=.12+random()*.3;b.lineWidth=.6+random()*2;b.beginPath();const xx=x+(random()-.5)*r*1.6,yy=y+(random()-.5)*r;b.moveTo(xx,yy);b.lineTo(xx+8+random()*18,yy+random()*8);b.stroke();}
  for(let i=0;i<95;i++){b.globalAlpha=.2+random()*.5;b.beginPath();b.ellipse(x+(random()-.5)*r*3,y+(random()-.5)*r*2.7,.5+random()*2.2,.7+random()*2.8,random(),0,Math.PI*2);b.fill();}
  for(let i=0;i<5;i++){b.globalAlpha=.35+random()*.2;const xx=x+(random()-.5)*r;b.lineWidth=1+random()*2;b.beginPath();b.moveTo(xx,y+5);b.bezierCurveTo(xx-2,y+r*.5,xx+2,y+r*.65,xx-1,y+r*(.7+random()));b.stroke();}
 }
 smear(330,510,60);smear(455,785,42);b.globalAlpha=1;
 const image=b.getImageData(0,0,640,1440);for(let i=3;i<image.data.length;i+=4)if(image.data[i])image.data[i]*=.6+random()*.4;b.putImageData(image,0,0);
 return c.toDataURL('image/webp',.94);
};`;
const server = await createServer({
  appType: "custom",
  server: { host: "127.0.0.1", port: 5189, strictPort: true },
  plugins: [
    {
      name: "paradox-environment",
      resolveId(id) {
        if (id === "/environment.js") return "\0environment";
      },
      load(id) {
        if (id === "\0environment") return code;
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url !== "/") return next();
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<html><script type="module" src="/environment.js"></script></html>',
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
  page.on("pageerror", (e) => console.error(e));
  await page.goto("http://127.0.0.1:5189");
  await page.waitForFunction(() => window.renderEnvironment);
  const renders = [];
  for (const off of [false]) {
    const data = await page.evaluate(
        (off) => window.renderEnvironment(off),
        off,
      ),
      bytes = Buffer.from(data.split(",")[1], "base64"),
      file = "scp-lab.webp";
    await writeFile(output + "/" + file, bytes);
    renders.push({
      file,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    });
    console.log(file + ": " + bytes.length + " bytes");
  }
  const bloodData = await page.evaluate(() => window.renderBlood()),
    bloodBytes = Buffer.from(bloodData.split(",")[1], "base64");
  await writeFile(output + "/blood-marks.webp", bloodBytes);
  renders.push({
    file: "blood-marks.webp",
    bytes: bloodBytes.length,
    sha256: createHash("sha256").update(bloodBytes).digest("hex"),
  });
  await writeFile(
    output + "/environment.json",
    JSON.stringify(
      {
        art: "Shared frontal laboratory wall: concrete panels, seams, fasteners, conduit and ceiling strip; blood and sculk are composited under the same CSS room lighting",
        renderer: "Three.js offline; no runtime WebGL",
        size: [640, 1440],
        seed: 173,
        minecraftVersion: "1.20.1",
        textureSources,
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

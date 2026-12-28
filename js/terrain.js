// 地形：用真實經緯度簡化出的蘭陽平原。高度先烤成網格，之後所有物件都向網格查高度。
import * as THREE from 'three';
import { STATIONS, SPOTS } from './data.js';

export const lon = v => (v - 121.80) * 1010, lat = v => -(v - 24.75) * 1110;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const line = pts => { const p = pts.map(([a, o]) => [lat(a), lon(o)]); return z => {
  if (z <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (z <= p[i][0]) { const t = (z - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return mix(p[i - 1][1], p[i][1], t * t * (3 - 2 * t) * .5 + t * .5); }
  return p[p.length - 1][1]; }; };
const coast0 = line([[25.03, 122.0], [24.978, 121.952], [24.94, 121.912], [24.90, 121.874], [24.872, 121.848], [24.84, 121.832], [24.79, 121.823], [24.74, 121.83], [24.70, 121.838], [24.65, 121.858], [24.62, 121.871], [24.607, 121.872], [24.598, 121.862], [24.588, 121.881], [24.57, 121.878], [24.53, 121.868], [24.47, 121.84]]);
const edge0 = line([[25.03, 121.972], [24.978, 121.924], [24.94, 121.884], [24.90, 121.846], [24.875, 121.815], [24.85, 121.775], [24.82, 121.757], [24.77, 121.71], [24.72, 121.66], [24.68, 121.65], [24.64, 121.715], [24.61, 121.765], [24.59, 121.818], [24.572, 121.85], [24.47, 121.82]]);
const cove = z => 13 * Math.exp(-(((z + 197) / 11) ** 2)) + 9 * Math.exp(-(((z + 236) / 8) ** 2));
export const coastX = z => coast0(z) - cove(z) + Math.sin(z * .31) * .7 + Math.sin(z * .13) * 1.1;

// --- 鐵路 -------------------------------------------------------------
export const RAIL_Y = 1.75;
const railPts = [];
for (let z = -285; z <= -150; z += 27) railPts.push([coast0(z) - 6, z]);
for (const s of STATIONS) railPts.push([s.x, s.z]);
railPts.splice(-1, 0, [22, 158]);
railPts.push([56, 175]);
export const rail = new THREE.CatmullRomCurve3(railPts.map(([x, z]) => new THREE.Vector3(x, RAIL_Y, z)), false, 'centripetal');
rail.arcLengthDivisions = 900;
export const RAIL_LEN = rail.getLength();
const railS = Array.from({ length: 1001 }, (_, i) => rail.getPointAt(i / 1000));
export const railDist = (x, z) => { let m = 1e9; for (const p of railS) { const dz = p.z - z; if (dz > 30 || dz < -30) continue; const d = dz * dz + (p.x - x) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
export const stationS = {};
for (const s of STATIONS) { let b = 0, m = 1e9; railS.forEach((p, i) => { const d = (p.x - s.x) ** 2 + (p.z - s.z) ** 2; if (d < m) { m = d; b = i; } }); stationS[s.id] = b / 1000 * RAIL_LEN; }

// --- 雜訊 -------------------------------------------------------------
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const ridge = (x, y) => { let a = .5, s = 0, w = 1; for (let i = 0; i < 5; i++) { let n = 1 - Math.abs(noise(x, y) * 2 - 1); n *= n * w; s += n * a; w = clamp(n * 1.6); a *= .5; x = x * 2.03 + 11; y = y * 2.03 + 7; } return s; };

// --- 河 ---------------------------------------------------------------
const seg = (px, pz, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = clamp(((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz)); return Math.hypot(px - a[0] - vx * t, pz - a[1] - vz * t); };
const poly = (px, pz, pts) => { let m = 1e9; for (let i = 1; i < pts.length; i++) m = Math.min(m, seg(px, pz, pts[i - 1], pts[i])); return m; };
const LANYANG = [[-190, 88], [-150, 62], [-110, 50], [-70, 34], [-34, 33], [0, 40], [44, 36]];
const DONGSHAN = [[-24, 137], [-12, 129], [2, 121], [7, 110], [12, 96], [16, 80], [21, 62], [30, 46], [40, 38]];

// 景點腳下整平；[半徑, 高度]
const PADS = { wufengqi: [6, 2.6], linmei: [6, 4], paoma: [6, 7], renshan: [6, 6], taiping: [9, 40], waiao: [0, 0], guishan: [0, 0], tofu: [7, .8], neipi: [0, 0], nanfangao: [9, .9] };
const pads = SPOTS.filter(s => s.model !== 'none').map(s => ({ x: s.x, z: s.z, r: (PADS[s.id] || [7])[0], y: (PADS[s.id] || [0, 1])[1] })).filter(p => p.r);
for (const s of STATIONS) pads.push({ x: s.x, z: s.z, r: 13, y: 1 });

function rawHeight(x, z) {
  const d = coastX(z) - x;
  let h = d < 0 ? Math.max(-5, d * .28) : Math.min(1, d * .22);
  let m = edge0(z) - x;
  if (m > 0 && d > 0) {
    m += (noise(x * .09, z * .09) - .5) * 9;
    const amp = Math.min(62, 9 + m * .62);
    h += smooth(0, 16, m) * amp * (.28 + 1.15 * ridge(x * .017 + 3, z * .017 + 9));
  }
  // 龜山島：頭朝東，尾巴是一條往西的沙嘴
  const ix = x - 153, iz = z + 103, wob = (noise(x * .16, z * .16) - .5) * .5;
  const shell = 1 - (ix / 17) ** 2 - (iz / 9.5) ** 2 + wob * .5;
  if (shell > 0) h = Math.max(h, 14 * Math.pow(shell, .72) * (.75 + .45 * ridge(x * .05, z * .05)));
  const head = 1 - ((ix - 20) / 6.5) ** 2 - ((iz + 1) / 5) ** 2 + wob * .4;
  if (head > 0) h = Math.max(h, 7.5 * Math.pow(head, .6));
  const tail = 1 - ((ix + 21) / 9) ** 2 - ((iz - 1 - Math.sin(ix * .2)) / 1.9) ** 2;
  if (tail > 0) h = Math.max(h, .75 * Math.sqrt(tail));
  return h;
}
export function heightAt(x, z) {
  let h = rawHeight(x, z);
  const land = h;
  for (const p of pads) { const dd = Math.hypot(x - p.x, z - p.z); if (dd < p.r * 2.3) h = mix(p.y, h, smooth(p.r, p.r * 2.3, dd)); }
  if (land > .12) { const r = railDist(x, z); if (r < 7) h = mix(RAIL_Y - .38, h, smooth(1.5, 7, r)); }
  if (x > -200 && z > 20 && z < 145) {
    const r1 = poly(x, z, LANYANG), w1 = 3.6 + smooth(-60, 30, x) * 3; if (r1 < w1 + 3) h = Math.min(h, mix(-1.4, h, smooth(w1 - 1.5, w1 + 3, r1)));
    const r2 = poly(x, z, DONGSHAN); if (r2 < 4.5) h = Math.min(h, mix(-1, h, smooth(1.1, 4.3, r2)));
  }
  return h;
}

// --- 烤成網格 -----------------------------------------------------------
export const G = { x0: -250, z0: -320, w: 456, d: 616, step: 2 };
G.nx = G.w / G.step + 1; G.nz = G.d / G.step + 1;
export const grid = new Float32Array(G.nx * G.nz);
export function bake() { for (let j = 0, k = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++, k++) grid[k] = heightAt(G.x0 + i * G.step, G.z0 + j * G.step); }
export function H(x, z) {
  const u = clamp((x - G.x0) / G.step, 0, G.nx - 1.001), v = clamp((z - G.z0) / G.step, 0, G.nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * G.nx + i;
  return mix(mix(grid[k], grid[k + 1], f), mix(grid[k + G.nx], grid[k + G.nx + 1], f), g);
}
export const plainMask = (x, z) => smooth(3, -5, edge0(z) - x) * smooth(3, 9, coastX(z) - x);
export const townMask = (x, z) => { let m = 0; for (const s of STATIONS) m = Math.max(m, 1 - smooth(9, 19, Math.hypot(x - s.x, z - s.z))); return m; };

// 離岸距離貼圖：海水著色器用來畫淺灘和浪花
export function shoreTexture() {
  const { nx, nz } = G, d = new Float32Array(nx * nz).fill(99);
  for (let k = 0; k < d.length; k++) if (grid[k] > -.05) d[k] = 0;
  const go = (k, q, c) => { if (d[q] + c < d[k]) d[k] = d[q] + c; };
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; go(k, k - 1, 1); go(k, k - nx, 1); go(k, k - nx - 1, 1.41); go(k, k - nx + 1, 1.41); }
  for (let j = nz - 2; j > 0; j--) for (let i = nx - 2; i > 0; i--) { const k = j * nx + i; go(k, k + 1, 1); go(k, k + nx, 1); go(k, k + nx + 1, 1.41); go(k, k + nx - 1, 1.41); }
  const px = new Uint8Array(nx * nz * 4);
  for (let k = 0; k < d.length; k++) { px[k * 4] = clamp(d[k] * G.step / 40) * 255; px[k * 4 + 1] = clamp(-grid[k] / 5) * 255; { const x = G.x0 + (k % nx) * G.step, z = G.z0 + Math.floor(k / nx) * G.step; px[k * 4 + 2] = smooth(-7, -1, x - coastX(z)) * 255; } px[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(px, nx, nz); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function terrainMesh(U) {
  const { nx, nz, x0, z0, step } = G, pos = new Float32Array(nx * nz * 3), mask = new Float32Array(nx * nz * 2), idx = [];
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = x0 + i * step, z = z0 + j * step;
    pos[k * 3] = x; pos[k * 3 + 1] = grid[k]; pos[k * 3 + 2] = z; mask[k * 2] = plainMask(x, z); mask[k * 2 + 1] = townMask(x, z);
    if (i < nx - 1 && j < nz - 1) { const a = k, b = k + 1, c = k + nx, e = c + 1; if (Math.max(grid[a], grid[b], grid[c], grid[e]) > -1.6) idx.push(a, c, b, b, c, e); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mask', new THREE.BufferAttribute(mask, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNoise: U.uNoise });
    s.vertexShader = 'attribute vec2 mask;varying vec2 vMask;varying vec3 vW;varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask=mask;vW=position;vUp=normal.y;');
    s.fragmentShader = `varying vec2 vMask;varying vec3 vW;varying float vUp;uniform sampler2D uNoise;float wet=0.;
      float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      ` + s.fragmentShader.replace('#include <color_fragment>', `
      vec4 n1=texture2D(uNoise,vW.xz*.021),n2=texture2D(uNoise,vW.xz*.13);
      float n=n1.r*.6+n2.r*.4;
      vec3 forest=mix(vec3(.030,.085,.032),vec3(.105,.185,.050),smoothstep(.3,.75,n));
      forest=mix(forest,vec3(.05,.12,.075),smoothstep(.45,.7,n1.g)*.5);
      forest=mix(forest,vec3(.20,.19,.165),smoothstep(.55,.32,vUp)*.65);
      // 水田
      float a=floor(texture2D(uNoise,vW.xz*.0016).g*5.)*.35+.3; vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*vW.xz/vec2(3.4,1.9);
      vec2 c=floor(q),f=fract(q); float r=hh(c),r2=hh(c+7.3);
      vec3 pad=mix(vec3(.14,.27,.045),vec3(.27,.36,.07),r2); pad=mix(pad,vec3(.36,.34,.13),step(.82,r2)); pad*=.86+.28*n2.r;
      wet=step(.62,r)*(1.-vMask.y); vec2 e=min(f,1.-f)*vec2(3.4,1.9); float ridgeL=1.-smoothstep(.05,.13,min(e.x,e.y));
      pad=mix(pad,vec3(.055,.10,.105),wet); pad=mix(pad,vec3(.20,.24,.10),ridgeL); wet*=1.-ridgeL;
      vec3 town=mix(vec3(.30,.30,.285),vec3(.16,.22,.09),smoothstep(.42,.6,n2.r));
      pad=mix(pad,town,vMask.y*.85);
      float pm=smoothstep(.35,.65,vMask.x)*smoothstep(2.8,1.5,vW.y); wet*=pm;
      vec3 col=mix(forest,pad,pm);
      float shore=smoothstep(.92,.45,vW.y); vec3 sand=mix(vec3(.17,.155,.135),vec3(.30,.27,.225),n2.r)*mix(.5,1.,smoothstep(.02,.3,vW.y));
      col=mix(col,sand,shore); wet*=1.-shore;
      diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.12,wet);');
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = true; return mesh;
}

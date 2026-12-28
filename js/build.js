// 小積木工具：把基本幾何體合併成一個帶頂點色的模型，省 draw call。
import * as THREE from 'three';
export class Kit {
  constructor() { this.b = { solid: [], glow: [], water: [] }; this.k = 'solid'; }
  on(k) { this.k = k; return this; }
  add(g, col, x = 0, y = 0, z = 0, o = {}) {
    g = g.index ? g.toNonIndexed() : g;
    const s = o.s || [1, 1, 1];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(...s)));
    this.b[o.k || this.k].push([g, new THREE.Color(col)]); return this;
  }
  box(w, h, d, x, y, z, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o); }       // y = 底部
  cyl(r1, r2, h, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.n || 14), c, x, y + h / 2, z, o); }
  ball(r, x, y, z, c, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 2), c, x, y, z, o); }
  disc(r, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(r, r, .08, o.n || 28), c, x, y, z, o); }
  rock(r, x, y, z, c, seed = 1) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), f = .8 + .35 * Math.abs(Math.sin(a * 5.1 / r + b * 3.7 / r + d * 4.3 / r + seed * 9)); p.setXYZ(i, a * f, b * f * .85, d * f); } g.computeVertexNormals(); return this.add(g, c, x, y, z, { ry: seed }); }
  // 沿 x 方向的斜屋頂，curve > 0 時屋簷翹起
  roof(w, h, d, x, y, z, c, o = {}) {
    const s = new THREE.Shape(), k = o.curve || 0, e = d / 2; s.moveTo(-e, 0); s.quadraticCurveTo(-e * .45, h * (.5 - k), 0, h); s.quadraticCurveTo(e * .45, h * (.5 - k), e, 0); s.lineTo(e, -.12); s.lineTo(-e, -.12);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    if (o.swallow) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.abs(p.getX(i)) / (w / 2); p.setY(i, p.getY(i) + o.swallow * t * t * t * Math.max(0, p.getY(i) / h)); } g.computeVertexNormals(); }
    return this.add(g, c, x, y, z, o);
  }
  prism(pts, depth, x, y, z, c, o) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return this.add(g, c, x, y, z, o); }
  tube(pts, r, c, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.seg || 20, r, o.n || 6), c, 0, 0, 0, o); }
  tree(x, y, z, s = 1, c = 0x3f7a35, trunk = 0x5e4a36) { this.cyl(.09 * s, .14 * s, .9 * s, x, y, z, trunk, { n: 6 }); this.ball(.62 * s, x, y + 1.25 * s, z, c, { d: 1 }); this.ball(.45 * s, x + .35 * s, y + 1.05 * s, z + .2 * s, c, { d: 1 }); return this.ball(.42 * s, x - .32 * s, y + 1.1 * s, z - .2 * s, c, { d: 1 }); }
  person(x, y, z, c = 0xe05a3a) { this.cyl(.07, .1, .32, x, y, z, c, { n: 7 }); return this.ball(.075, x, y + .4, z, 0xe8b890, { d: 1 }); }
  build(M) {
    const grp = new THREE.Group();
    for (const k in this.b) { if (!this.b[k].length) continue; const m = new THREE.Mesh(merge(this.b[k]), M[k]); m.castShadow = k === 'solid'; m.receiveShadow = k !== 'glow'; grp.add(m); }
    return grp;
  }
}
export function merge(list) {
  let n = 0; for (const [g] of list) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of list) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); for (let i = 0; i < g.attributes.position.count; i++) { K[o + i * 3] = c.r; K[o + i * 3 + 1] = c.g; K[o + i * 3 + 2] = c.b; } o += g.attributes.position.array.length; g.dispose(); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(K, 3)); return r;
}
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

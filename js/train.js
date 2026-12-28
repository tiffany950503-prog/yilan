// 推拉式列車：兩頭各一台車頭，中間五節車廂。塗裝是蜜柑橘，向老莒光號致意。
import * as THREE from 'three';
import { Kit, canvasTex } from './build.js';
import { rail, RAIL_LEN, RAIL_Y } from './terrain.js';
export const ORANGE = '#e8641b', CREAM = '#f6ecd6';
const LEN = 5.5, GAP = .28, W = .98, Y0 = .3, HGT = .98;

function side(loco, lit) { return canvasTex(2048, 372, (c, w, h) => {
  c.fillStyle = lit ? '#000' : ORANGE; c.fillRect(0, 0, w, h);
  if (!lit) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,20,0,.35)'); c.fillStyle = CREAM; c.fillRect(0, h * .60, w, h * .07); c.fillRect(0, h * .71, w, h * .022); c.fillStyle = '#4a4f52'; c.fillRect(0, h * .93, w, h * .07); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  const win = (x, y, a, b, r = 14) => { c.fillStyle = lit ? '#ffd48a' : '#141d22'; c.beginPath(); c.roundRect(x, y, a, b, r); c.fill(); if (!lit) { c.save(); c.clip(); const g = c.createLinearGradient(x, y, x + a * .7, y + b); g.addColorStop(0, '#5f8193'); g.addColorStop(.45, '#26343c'); g.addColorStop(1, '#121a1e'); c.fillStyle = g; c.fillRect(x, y, a, b); c.restore(); c.strokeStyle = '#c9cbc6'; c.lineWidth = 5; c.stroke(); } };
  if (loco) {
    win(120, h * .17, 190, h * .33); if (!lit) { c.fillStyle = '#5a2a12'; for (let i = 0; i < 5; i++) { const x = 760 + i * 200; c.fillStyle = '#3f4447'; c.fillRect(x, h * .16, 150, h * .34); c.fillStyle = '#6c7376'; for (let j = 0; j < 9; j++) c.fillRect(x + 6, h * .18 + j * h * .035, 138, 4); }
      c.strokeStyle = 'rgba(70,25,5,.6)'; c.lineWidth = 4; c.strokeRect(390, h * .12, 150, h * .8); c.fillStyle = CREAM; c.font = '700 62px "Barlow Semi Condensed",sans-serif'; c.fillText('LY 2030', 1770, h * .5); }
  } else {
    for (let i = 0; i < 9; i++) win(262 + i * 171, h * .17, 138, h * .34);
    for (const x of [90, w - 206]) { if (!lit) { c.fillStyle = 'rgba(70,25,5,.35)'; c.fillRect(x - 5, h * .09, 126, h * .84); c.fillStyle = ORANGE; c.fillRect(x, h * .11, 116, h * .8); c.fillStyle = CREAM; c.fillRect(x, h * .60, 116, h * .07); } win(x + 28, h * .18, 60, h * .33, 10); }
    if (!lit) { c.fillStyle = CREAM; c.font = '700 40px "Barlow Semi Condensed",sans-serif'; c.fillText('LANYANG LINE', 940, h * .86); }
  }
}); }
function bodyGeo(len) { const s = new THREE.Shape(), a = W / 2, t = Y0 + HGT; s.moveTo(-a + .05, Y0); s.lineTo(-a, Y0 + .08); s.lineTo(-a, t - .16); s.quadraticCurveTo(-a + .02, t + .06, -a * .45, t + .13); s.quadraticCurveTo(0, t + .18, a * .45, t + .13); s.quadraticCurveTo(a - .02, t + .06, a, t - .16); s.lineTo(a, Y0 + .08); s.lineTo(a - .05, Y0); const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -len / 2); return g; }
function under(k) { for (const z of [-1.75, 1.75]) { k.box(.62, .16, 1.15, 0, .16, z, 0x33383b); for (const d of [-.36, .36]) for (const x of [-.2, .2]) k.cyl(.17, .17, .07, x, .085, z + d, 0x565c5f, { rz: Math.PI / 2, n: 16 }); } k.box(.72, .2, 1.5, 0, .13, 0, 0x3d4346); for (const z of [-LEN / 2 - .1, LEN / 2 + .1]) k.box(.14, .1, .28, 0, .3, z, 0x2a2e30); }

export function makeTrain(M) {
  const grp = new THREE.Group(), cars = [];
  const sideMat = l => new THREE.MeshStandardMaterial({ map: side(l, false), emissiveMap: side(l, true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .36, metalness: .05 });
  const mats = { loco: sideMat(true), car: sideMat(false) }, plane = new THREE.PlaneGeometry(LEN, HGT - .1);
  const N = 7;
  for (let i = 0; i < N; i++) {
    const loco = i === 0 || i === N - 1, k = new Kit(), len = LEN;
    k.add(bodyGeo(len - (loco ? .5 : 0)), loco ? ORANGE : 0x8b8f8e, 0, 0, loco ? -.25 : 0); under(k);
    const top = Y0 + HGT + .12;
    if (loco) { // 車頭朝 +z
      const f = LEN / 2; k.prism([[-.52, Y0 + .02], [.1, Y0 + .02], [.12, Y0 + .42], [-.18, Y0 + HGT + .08], [-.52, Y0 + HGT + .12]], W, 0, 0, f - .12, ORANGE, { ry: -Math.PI / 2 });
      k.box(.8, .32, .03, 0, Y0 + .53, f - .118, 0x10181d, { rx: -.40 }); k.box(W + .02, .1, .03, 0, Y0 + .3, f - .004, CREAM); k.box(.42, .13, .03, 0, Y0 + .16, f - .012, 0xf6ecd6); k.box(.9, .16, .1, 0, .16, f - .04, 0x33383b);
      for (const x of [-.34, .34]) k.cyl(.085, .085, .05, x, Y0 + .12, f - .0, 0xfff3cf, { rx: Math.PI / 2, k: 'glow' }); k.box(.3, .08, .04, 0, Y0 + .92, f - .28, 0xfff3cf, { k: 'glow' });
      for (const z of [-1.5, -.2, 1]) k.box(.5, .13, .7, 0, top - .02, z, 0x5d6366); k.tube([[-.1, top + .05, -.3], [0, top + .32, .25], [0, top + .62, -.35]], .02, 0x3a3f42, { seg: 6 }); k.box(.75, .03, .08, 0, top + .62, -.35, 0x3a3f42); k.box(.78, .02, 4.4, 0, top + .0, -.3, 0x6c7173);
    } else { for (const z of [-1.6, 1.6]) k.box(.6, .12, 1.1, 0, top - .02, z, 0x6d7374); for (const z of [-.45, .45]) k.cyl(.1, .1, .08, 0, top + .03, z, 0x565c5e); k.box(.5, .75, .24, 0, Y0 + .1, LEN / 2 + .1, 0x2a2e30); }
    const g = k.build(M);
    for (const s of [1, -1]) { const p = new THREE.Mesh(plane, loco ? mats.loco : mats.car); p.position.set(s * (W / 2 + .004), Y0 + .08 + (HGT - .24 + .02) / 2, loco ? -.24 : 0); p.scale.set(loco ? .905 : 1, .86, 1); p.rotation.y = s * Math.PI / 2; p.receiveShadow = true; g.add(p); if (loco && s < 0) { /* 鏡像側，駕駛室要在前面 */ p.scale.x *= 1; } }
    grp.add(g); cars.push({ g, flip: i === N - 1 });
  }
  const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.25, 'rgba(255,220,150,.35)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); const beam2 = beam.clone(); grp.add(beam, beam2);
  const total = N * (LEN + GAP), a = new THREE.Vector3(), b = new THREE.Vector3(), at = (s, o) => rail.getPointAt(Math.min(1, Math.max(0, s / RAIL_LEN)), o);
  const T = { group: grp, s: 60, v: 0, half: total / 2, pos: new THREE.Vector3(), dir: new THREE.Vector3(),
    place() { // s = 列車中心
      for (let i = 0; i < N; i++) { const c = cars[i], m = T.s + total / 2 - (i + .5) * (LEN + GAP); at(m + 1.75, a); at(m - 1.75, b); c.g.position.copy(a).add(b).multiplyScalar(.5); c.g.position.y = RAIL_Y + .1; c.g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z) + (c.flip ? Math.PI : 0); }
      at(T.s, T.pos); at(T.s + 1, T.dir).sub(T.pos).normalize(); at(T.s + total / 2 + .1, beam.position).y = RAIL_Y + .7; at(T.s - total / 2 - .1, beam2.position).y = RAIL_Y + .7;
    },
    night(n) { mats.loco.emissiveIntensity = mats.car.emissiveIntensity = n * 1.5; beam.material.opacity = n; beam.scale.setScalar(3.2); beam2.scale.setScalar(3.2); } };
  T.place(); return T;
}

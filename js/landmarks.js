// 每個景點的模型。原點在地面，寬度約 8 到 12 單位。
import { Kit } from './build.js';
const BR = 0x9c4a36, WOOD = 0x8a6242, STONE = 0x8d8b83, WHITE = 0xf1ece0, GRASS = 0x5c8a3a, DARK = 0x2b3136, WATER = 0x2b7d86, RED = 0xb8352a, TILE = 0xb4512f, LAMP = 0xffb84d;
const R = i => { const s = Math.sin(i * 91.7) * 4375.5; return s - Math.floor(s); };

function stall(k, x, z, c, ry = 0) { const cs = Math.cos(ry), sn = Math.sin(ry), P = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs];
  const [bx, bz] = P(0, 0); k.box(1.1, .45, .6, bx, 0, bz, 0xb9b2a4, { ry }); k.roof(1.4, .28, 1.1, bx, 1.05, bz, c, { ry });
  for (const [a, b] of [[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]]) { const [px, pz] = P(a, b); k.cyl(.03, .03, 1.05, px, 0, pz, 0x777777, { n: 5 }); }
  k.box(.95, .1, .06, ...[P(0, .32)[0], .82, P(0, .32)[1]], LAMP, { ry, k: 'glow' }); const [qx, qz] = P(.25, .85); k.person(qx, 0, qz, [0xd9523b, 0x3c6fa0, 0xe9c04d, 0x4f8f5b][Math.floor(R(x * 3 + z) * 4)]); }
function lanterns(k, a, b, y, n) { for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI) * .5; k.ball(.13, a[0] + (b[0] - a[0]) * t, y - s, a[1] + (b[1] - a[1]) * t, i % 2 ? 0xff5a36 : LAMP, { d: 1, k: 'glow' }); } }
function pavilion(k, x, z, w = 2.6, d = 2, h = 1.4, roof = 0x5a4636, y = 0) { k.box(w, .12, d, x, y, z, WOOD); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.12, h, .12, x + a * (w / 2 - .15), y, z + b * (d / 2 - .15), WOOD); k.roof(w + .7, .8, d + .8, x, y + h, z, roof); }
function temple(k, x, z, s = 1, y = 0) { k.box(4.4 * s, .3 * s, 3 * s, x, y, z, STONE); k.box(3.8 * s, 1.3 * s, 2.2 * s, x, y + .3 * s, z, BR); for (let i = -2; i <= 2; i++) k.cyl(.1 * s, .1 * s, 1.3 * s, x + i * .85 * s, y + .3 * s, z + 1.35 * s, RED, { n: 8 });
  k.box(.7 * s, .95 * s, .08, x, y + .3 * s, z + 1.12 * s, 0x5b1d16); k.roof(5 * s, 1.1 * s, 3.6 * s, x, y + 1.6 * s, z, TILE, { curve: .16, swallow: .75 * s }); k.roof(3 * s, .8 * s, 2 * s, x, y + 2.5 * s, z, TILE, { curve: .16, swallow: .7 * s }); k.box(3.1 * s, .1, .14, x, y + 3.25 * s, z, 0x3a8f86); }
function boat(k, x, y, z, ry, c = 0x2f6fa3, s = 1) { const pt = [[-1.5, .55], [1.7, .75], [1.1, 0], [-1.3, 0]].map(p => p.map(v => v * s)); k.prism(pt, .85 * s, x, y, z, c, { ry }); const q = (a, b = 0) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)];
  let p = q(-.5 * s); k.box(1 * s, .6 * s, .62 * s, p[0], y + .55 * s, p[1], WHITE, { ry }); k.box(1.02 * s, .2 * s, .64 * s, p[0], y + .82 * s, p[1], DARK, { ry }); p = q(.45 * s); k.cyl(.03 * s, .04 * s, 1.5 * s, p[0], y + .5 * s, p[1], 0xdddddd, { n: 5 }); for (let i = 0; i < 5; i++) { p = q((-.9 + i * .45) * s, .36 * s); k.ball(.07 * s, p[0], y + 1.15 * s, p[1], 0xfff0b8, { d: 0, k: 'glow' }); } }

const L = {
  museum(k) {
    k.disc(7.5, .5, .03, 0, 0x4f7f7d, { k: 'water' });
    k.prism([[-5.6, -.4], [5.2, -.4], [4.1, 4.6]], 3.6, 0, 0, -.6, 0x8b867c); k.prism([[-3.6, -.4], [4.6, -.4], [3.7, 3.1]], 2.2, .6, 0, 2.1, 0x6f6b64);
    for (let i = 0; i < 9; i++) { const t = i / 9, x = -4.4 + t * 8.6, y = .25 + t * 4.05; k.box(.3 + R(i) * .45, .1, 3.62, x, y, -.6, i % 3 ? 0xb8b1a2 : 0x5d5a55, { rz: .475 }); }
    for (let i = 0; i < 6; i++) k.box(.9, .12 + R(i + 4) * .2, .06, -.6 + i * .8, .5 + i * .28, 3.22, i % 2 ? 0x9fc4cc : 0xffd99a, { k: i % 2 ? 'solid' : 'glow' });
    for (let i = 0; i < 5; i++) k.box(.06, 2.6 - i * .35, 2.6, 4.62 - i * .02, .2, -.6, 0x86b3bf, { rz: .21 });
    k.box(3.4, .14, 1, -6.2, .06, 2.4, 0xb7aea0); for (let i = 0; i < 9; i++) k.ball(.28 + R(i) * .2, -5 + R(i * 3) * 10, .15, 4.6 + R(i + 9) * 1.6, 0x79964a, { d: 1, s: [1, .8, 1] }); for (let i = 0; i < 4; i++) k.person(-5.5 + i * .5, .2, 2.2 + (i % 2) * .4, i % 2 ? 0xd9523b : 0x3c6fa0);
  },
  beach(k) {
    const cs = [0xe9573f, 0xf6c445, 0x2f8fb3, 0xf1ece0, 0x54a37a, 0xf08a3c];
    k.box(12, .5, 5.6, 0, -.38, 0, 0x857a69); for (let i = 0; i < 9; i++) k.ball(.8, -2.6 + i * .52, 1.1, -1.2 - (i % 2) * .12, cs[i % 6], { s: [.2, 1, .07], rz: (R(i) - .5) * .15 });
    k.box(5.4, .08, .1, -.5, .75, -1.35, WOOD); k.box(2.6, 1.4, 1.8, -4.6, .15, -2.4, 0xf3e6c8); k.roof(3.2, .8, 2.4, -4.6, 1.55, -2.4, 0x2f8fb3); k.box(1.4, .5, .06, -4.6, .75, -1.48, LAMP, { k: 'glow' });
    for (let i = 0; i < 5; i++) { const x = -3 + i * 2, z = 1.1 + R(i) * 1.4; k.cyl(.03, .03, 1.1, x, .1, z, 0xeeeeee, { n: 5 }); k.add(cone(.8, .35), cs[i], x, 1.3, z); k.box(.4, .1, 1, x + .7, .18, z, WHITE); k.person(x - .4, .1, z + .3, cs[(i + 2) % 6]); }
    for (let i = 0; i < 3; i++) { const x = -3 + i * 5.5, y = 8 + i * 1.6, z = -3 + i * 1.5; for (let j = -4; j <= 4; j++) k.box(.42, .08, .9, x + j * .4, y - j * j * .05, z, j % 2 ? cs[i * 2] : WHITE, { rz: -j * .1 }); k.tube([[x - 1.5, y - .7, z], [x, y - 2.1, z]], .012, 0x888888, { seg: 1, n: 3 }); k.tube([[x + 1.5, y - .7, z], [x, y - 2.1, z]], .012, 0x888888, { seg: 1, n: 3 }); k.person(x, y - 2.5, z, DARK); }
  },
  oldstreet(k) {
    k.box(11, .06, 2.2, 0, .02, 0, 0xa99f90);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.85, h = 2 + R(i * 7 + s) * .7, z = s * 2.6, c = [BR, 0xa8543d, 0xc7b79c, 0x8f4431][Math.floor(R(i + s * 5) * 4)];
      k.box(1.75, h, 2.6, x, 0, z, c); k.box(1.2, .95, .1, x, 0, z - s * 1.28, 0x2c221d); k.cyl(.6, .6, .1, x, .9, z - s * 1.28, 0x2c221d, { rx: Math.PI / 2, n: 20 }); for (const a of [-.38, .38]) k.box(.3, .5, .06, x + a, 1.45, z - s * 1.32, i % 2 ? 0xffcf82 : 0x3e5257, { k: i % 2 ? 'glow' : 'solid' });
      k.box(1.78, .1, .2, x, h - .12, z - s * 1.32, WHITE); if (i % 2) k.prism([[-.75, 0], [.75, 0], [.5, .4], [0, .7], [-.5, .4]], .16, x, h, z - s * 1.22, c); else k.box(1.5, .3, .14, x, h, z - s * 1.22, WHITE); }
    for (let i = 0; i < 7; i++) k.person(-4 + i * 1.3, .05, (R(i) - .5) * 1.5, [0xd9523b, 0x3c6fa0, 0xe9c04d][i % 3]); lanterns(k, [-5, -.9], [5, .9], 2.1, 12);
  },
  hotspring(k) {
    k.box(9, .16, 6.5, 0, 0, 0, 0x9c9384);
    for (const [x, z, w, d] of [[-2.2, .8, 3.6, 1.5], [2.3, 1.1, 2.6, 1.7], [.4, -1.6, 5.4, 1.1]]) { k.box(w + .4, .3, d + .4, x, .1, z, STONE); k.box(w, .05, d, x, .42, z, 0x59b3a8, { k: 'water' }); }
    pavilion(k, -2.2, .8, 4.3, 2.5, 1.7, 0x6a4a34, .1); pavilion(k, 2.3, 1.1, 3.2, 2.6, 1.7, 0x6a4a34, .1);
    for (let i = 0; i < 8; i++) k.person(-3.7 + i * .95 + (i > 3 ? .5 : 0), .4, i % 2 ? -.15 : 2, [0xd9523b, WHITE, 0x3c6fa0, 0xe9c04d][i % 4]);
    for (let i = 0; i < 6; i++) k.tree(-4.6 + i * 1.85, .1, -2.9 + R(i) * .4, .9 + R(i) * .5, 0x4c7f3b); for (const x of [-4.2, 0, 4.3]) { k.box(.28, .7, .28, x, .1, 2.8, STONE); k.box(.34, .3, .34, x, .8, 2.8, LAMP, { k: 'glow' }); k.roof(.6, .25, .6, x, 1.15, 2.8, STONE); }
  },
  waterfall(k) {
    for (let i = 0; i < 46; i++) { const a = i / 46, lv = Math.floor(i / 12), side = i % 2 ? 1 : -1; k.rock(1.3 + R(i) * 1.1, side * (1.5 + R(i + 3) * 3.6), lv * 2.2 + R(i * 2) * 1.4, -1.2 - lv * 1.5 - R(i + 8) * 1.2, i % 3 ? 0x67695f : 0x7d7c70, i); }
    for (let i = 0; i < 4; i++) k.box(3.4, 2.9, 1.6, 0, i * 2.2 - .4, -1.6 - i * 1.5, 0x55574f);
    for (let i = 0; i < 22; i++) k.tree((i % 2 ? 1 : -1) * (2.4 + R(i) * 3.6), R(i + 2) * 7.6, -1.4 - R(i + 2) * 5, .8 + R(i) * .7, i % 3 ? 0x35682d : 0x4d7f36);
    k.disc(2.1, 0, .12, 1.2, WATER, { k: 'water' }); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28; k.rock(.32 + R(i) * .3, Math.cos(a) * 2.25, .1, 1.2 + Math.sin(a) * 2.2, 0x7d7c70, i); }
    pavilion(k, 4, 2.6, 1.9, 1.7, 1.1); for (let i = 0; i < 4; i++) k.person(2.6 + i * .4, .05, 2.6 + R(i), i % 2 ? 0xd9523b : 0xe9c04d);
  },
  trail(k) {
    k.box(1.9, .06, 13, 0, .03, 0, WATER, { ry: .25, k: 'water' }); for (let i = 0; i < 34; i++) { const z = -6 + i * .37, s = i % 2 ? 1 : -1; k.rock(.3 + R(i) * .55, z * .25 + s * (1.15 + R(i + 5) * .6), .05, z, 0x74776d, i); }
    for (let i = 0; i < 9; i++) k.box(.36, .08, 1, -1.75 + i * .44, .75 + Math.sin(i / 8 * Math.PI) * .45, .4, WOOD); for (const z of [-.05, .85]) k.tube([[-1.9, 1.15, z], [0, 1.75, z], [1.9, 1.15, z]], .04, 0x6b4a31);
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; k.tree(s * (2.6 + R(i) * 3.6), 0, -6 + R(i * 3) * 12, 1.2 + R(i + 1) * 1.3, [0x356b2f, 0x4b8238, 0x2d5c33][i % 3]); } for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1; k.add(cone(.5, .35), 0x6d9d3e, s * (1.7 + R(i) * 1.2), .25, -5.5 + i * .46, { rx: Math.PI }); }
    k.person(-.2, 1.2, .4, 0xe9573f); k.person(.25, 1.2, .45, 0x3c6fa0);
  },
  gate(k) {
    for (let i = 0; i < 16; i++) k.box(1.9 - R(i) * .3, .2, .7, Math.sin(i * .25) * .7, -.05 + i * .2, 3.4 - i * .62, i % 2 ? 0x8f8b7f : 0x7d7a70);
    for (const s of [-1, 1]) k.box(.5, 2.3, .5, s * 1.35, 0, 3.4, STONE); k.box(3.7, .4, .6, 0, 2.3, 3.4, STONE); k.roof(4, .45, 1, 0, 2.7, 3.4, 0x5f5d55);
    k.rock(.95, -3, .6, 3, 0x8b887d, 4); pavilion(k, 3.6, -.4, 2.3, 2.3, 1.4, 0x7a3b2a, .2); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; k.tree(s * (2.2 + R(i) * 3.8), R(i) * .5, 2 - R(i * 3) * 8, 1 + R(i + 1) * 1.1, [0x3b6f31, 0x55873b, 0x2f5f33][i % 3]); }
    k.person(0, .75, 1.4, 0xe9573f); k.person(.4, 1.3, -.2, 0xe9c04d);
  },
  jimmy(k) {
    k.box(10, .1, 6.5, 0, 0, 0, 0xc9bfa9);
    for (let i = 0; i < 3; i++) { const x = -2.7 + i * 2.55, y = 3.1 + i * .62; k.box(2.35, 1.15, 1.05, x, y, -1.2, 0x23407a, { rz: .235 }); k.box(2.3, .16, 1.09, x, y + .1, -1.2, 0xf3c13f, { rz: .235 }); for (let j = 0; j < 3; j++) k.box(.42, .42, 1.1, x - .72 + j * .72, y + .42 + (j - 1) * .17, -1.2, 0xffe08a, { rz: .235, k: 'glow' }); k.cyl(.05, .07, y, x, 0, -1.2, 0xdadada, { n: 6 }); for (let j = 0; j < 7; j++) k.ball(.05, x - 1 + R(i * 9 + j) * 2, y + .2 + R(i + j * 3) * .9, -.65, WHITE, { d: 0, k: 'glow' }); }
    k.cyl(.12, .2, .6, 3.4, 5.2, -1.2, 0x23407a, { rz: .235 });
    const y0 = .1, gc = 0xe8b04a; for (const [a, b] of [[-.3, -.2], [.35, -.2], [-.3, .2], [.35, .2]]) k.cyl(.07, .06, 1.3, 2.9 + a, y0, 1.6 + b, gc, { n: 7 }); k.ball(.55, 2.92, 1.6, 1.6, gc, { s: [1.15, .75, .7] }); k.cyl(.13, .22, 2.5, 3.65, 1.7, 1.6, gc, { rz: -.22 }); k.ball(.27, 4.1, 4.2, 1.6, gc, { s: [1.5, .85, .8] }); for (const s of [-.1, .1]) k.cyl(.025, .025, .3, 3.95, 4.35, 1.6 + s, 0x6b4a2a, { n: 5 }); for (let i = 0; i < 14; i++) k.ball(.1, 2.5 + R(i) * 1.0, 1.45 + R(i + 4) * .45, 1.6 + (i % 2 ? .36 : -.36), 0x9a5b26, { d: 1, s: [1, 1, .3] });
    for (const [x, w, h, c] of [[-3.8, 1.1, .8, 0x9a3f2c], [-2.5, .8, 1.1, 0x3d6f64], [-1.6, 1.2, .7, 0xc98f3e]]) { k.box(w, h, .45, x, .1, 1.7, c); k.box(w + .02, .08, .47, x, .1 + h * .6, 1.7, 0x3a271b); k.tube([[x - .18, h + .1, 1.7], [x, h + .3, 1.7], [x + .18, h + .1, 1.7]], .03, 0x3a271b); }
    k.box(4.4, 1.5, 1.6, -2.2, .1, -3, 0xe9dfc9); k.roof(4.8, .9, 2.3, -2.2, 1.6, -3, 0x59606a); for (let i = 0; i < 4; i++) k.box(.5, .55, .05, -3.7 + i, .65, -2.18, LAMP, { k: 'glow' }); k.tree(4.3, .1, -2.4, 1.6); k.person(1.2, .1, 2.2); k.person(.7, .1, 2.4, 0x3c6fa0); k.person(-3.2, .1, 2.5, 0xe9c04d);
  },
  memorial(k) {
    k.disc(5.6, 0, .04, 0, 0x7c9a4d); k.box(6, .25, 3.4, -.6, .05, -1.2, 0x9b9385); k.box(5.4, 1.4, 2.7, -.6, .3, -1.2, 0x6b4c35); for (let i = 0; i < 7; i++) k.box(.6, .95, .06, -2.95 + i * .78, .5, .19, i % 2 ? 0xfbe6b8 : 0xe9dfc9, { k: i % 2 ? 'glow' : 'solid' });
    k.roof(6.6, 1.3, 4.3, -.6, 1.7, -1.2, 0x4b5258, { curve: .05 }); k.box(2.2, 1.3, 2, 2.9, .3, -.6, WHITE); k.roof(2.8, 1.1, 2.7, 2.9, 1.6, -.6, 0x4b5258); k.box(6.7, .14, .3, -.6, 2.95, -1.2, 0x3c4246);
    k.disc(2, -1.4, .09, 2.7, 0xd9d4c6); for (let r = .5; r < 2; r += .3) k.add(ring(r), 0xc2bcad, -1.4, .15, 2.7, { rx: Math.PI / 2 }); k.rock(.45, -1.9, .25, 2.5, 0x6d6e68, 2); k.rock(.3, -.9, .2, 3, 0x7c7b72, 5);
    k.cyl(.3, .45, 2.2, 4, 0, 2.6, 0x5e4a36); for (let i = 0; i < 11; i++) k.ball(1 + R(i) * .5, 4 + (R(i + 2) - .5) * 3, 3 + R(i + 5) * 1.6, 2.6 + (R(i + 7) - .5) * 2.8, i % 2 ? 0x3f7434 : 0x518a3e, { d: 1 }); k.person(.8, .05, 2.2);
  },
  winery(k) {
    k.box(11, .06, 7.5, 0, .02, 0, 0xa49b8c); for (let i = 0; i < 3; i++) { const z = -2.4 + i * 1.9; k.box(5.6, 1.9, 1.85, -1.8, 0, z, i % 2 ? 0xa65440 : BR); k.roof(5.9, .85, 2, -1.8, 1.9, z, 0x5d6468); for (let j = 0; j < 5; j++) k.box(.5, .8, .05, -3.9 + j * 1.05, .6, 2.36, j % 2 ? 0xffcf82 : 0x3e5257, { k: j % 2 ? 'glow' : 'solid' }); }
    k.cyl(.3, .48, 5.6, 2.3, 0, -2.2, BR, { n: 18 }); k.cyl(.36, .36, .3, 2.3, 5.3, -2.2, WHITE, { n: 18 }); k.cyl(.95, .95, 2.4, 3.9, 0, -1.4, 0xb9c0c2, { n: 24 }); k.cyl(.95, .95, 2.4, 3.9, 0, .7, 0xb9c0c2, { n: 24 }); for (const z of [-1.4, .7]) k.add(cone(1, .5, 24), 0x9aa3a6, 3.9, 2.65, z);
    for (let i = 0; i < 9; i++) { const r = i < 5 ? 0 : 1; k.cyl(.33, .33, .75, .6 + (i % 5) * .7 + r * .35, .3 + r * .58, 3, 0x8a5a34, { rx: Math.PI / 2, n: 14 }); } for (let i = 0; i < 5; i++) k.cyl(.3, .22, .55, -4 + i * .72, 0, 3.1, 0x6e3a22, { n: 14 }); k.person(-.2, 0, 3.4); k.person(.1, 0, 3.7, 0x3c6fa0);
  },
  night(k) {
    k.box(11, .06, 6.6, 0, .02, 0, 0x6d6a66); for (let i = 0; i < 4; i++) for (const z of [-3.6]) k.box(.6, 2.7, .8, -4.8 + i * 3.2, 0, z, 0xaaa69c); k.box(12, .45, 2.4, 0, 2.7, -3.6, 0xb9b5aa);
    const c = [0xd8432f, 0x2f7fa8, 0xf0b63a, 0x3f8f5e, 0xe8763a, WHITE]; for (let i = 0; i < 6; i++) { stall(k, -4.4 + i * 1.75, -1.7, c[i]); stall(k, -4.4 + i * 1.75, 1.9, c[(i + 3) % 6], Math.PI); } lanterns(k, [-5.2, -.2], [5.2, -.2], 2.2, 16); for (let i = 0; i < 12; i++) k.person(-4.6 + R(i) * 9.2, .05, (R(i + 6) - .5) * 1.5 + .1, c[i % 6]);
  },
  night2(k) {
    k.box(11, .06, 9, 0, .02, 0, 0x6d6a66); const c = [0xd8432f, 0xf0b63a, 0x2f7fa8, WHITE, 0x3f8f5e, 0xe8763a]; for (let i = 0; i < 5; i++) { stall(k, -3.5 + i * 1.75, -3.1, c[i]); stall(k, -3.5 + i * 1.75, 3.2, c[(i + 2) % 6], Math.PI); } for (let i = 0; i < 3; i++) { stall(k, -4.7, -1.6 + i * 1.6, c[i + 3], Math.PI / 2); stall(k, 4.7, -1.6 + i * 1.6, c[i], -Math.PI / 2); }
    k.disc(1.9, 0, .1, 0, GRASS); k.tree(0, .1, 0, 2); k.tree(-1, .1, .8, 1.1); k.tree(1.1, .1, -.6, 1.2); lanterns(k, [-4.2, -2], [4.2, -2], 2.3, 14); lanterns(k, [-4.2, 2.1], [4.2, 2.1], 2.3, 14); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; k.person(Math.cos(a) * (2.7 + R(i) * .6), .05, Math.sin(a) * (2 + R(i) * .3), c[i % 6]); }
    for (const s of [-1, 1]) k.box(.3, 2.7, .3, s * 1.75, 0, 4.4, 0x2a5d78); k.box(3.8, .85, .3, 0, 2.35, 4.4, 0xf0b63a); k.box(3.2, .45, .05, 0, 2.55, 4.56, 0xfff0c4, { k: 'glow' });
  },
  forest(k) {
    k.disc(5.4, -.8, .05, -1, 0x2f6b66, { k: 'water', s: [1.15, 1, .75] }); for (let i = 0; i < 26; i++) k.cyl(.16, .16, 1.9 + R(i) * .8, -4.8 + R(i) * 7.4, -.85, -3.4 + R(i + 3) * 4.4, i % 3 ? 0x7a5236 : 0x5f4430, { rz: Math.PI / 2, ry: (R(i + 9) - .5) * .7, n: 8 });
    for (let i = 0; i < 13; i++) { k.box(.86, .08, .8, -5.7 + i * .88, .5, 2.6 + Math.sin(i * .5) * .3, 0xa57a50); k.cyl(.05, .05, .5, -5.7 + i * .88, 0, 2.25 + Math.sin(i * .5) * .3, WOOD, { n: 5 }); } k.box(11, .05, .05, -.5, .95, 2.95, WOOD);
    k.box(5.6, .1, .9, 1.6, 0, 4.4, 0x6f6a60); const z = 4.4; k.cyl(.48, .48, 2.6, 1.3, -.35, z, 0x1f2326, { rz: Math.PI / 2, n: 20 }); k.cyl(.5, .5, .12, 2.65, .9, z, RED, { rz: Math.PI / 2, n: 20 }); k.box(1.2, 1.5, 1, -.4, .4, z, 0x1f2326); k.box(1.4, .1, 1.2, -.4, 1.9, z, 0x33393c); k.box(.5, .45, 1.02, -.4, 1.2, z, 0x9bb0b2); k.cyl(.16, .12, .6, 2.2, 1.4, z, 0x1f2326); k.ball(.2, 1.4, 1.5, z, 0xb58a3c); for (let i = 0; i < 4; i++) for (const s of [-.46, .46]) k.cyl(.27, .27, .08, .1 + i * .72, .22, z + s, 0x5a1f18, { rx: Math.PI / 2, n: 14 }); k.box(.2, .3, 1.1, 2.9, .2, z, RED); k.ball(.12, 2.75, 1.42, z, 0xfff0b8, { k: 'glow', d: 1 });
    k.box(1.5, 1, 1, -2.2, .4, z, 0x3a3f41); for (let i = 0; i < 10; i++) k.tree(-5.8 + i * 1.2, 0, -5.4 + R(i) * .6, 1.2 + R(i) * .7, i % 2 ? 0x3f7434 : 0x55873b); k.box(3, 1.4, 1.6, 4.4, 0, -4, 0x7b5b40); k.roof(3.6, .9, 2.3, 4.4, 1.4, -4, 0x4b5258);
  },
  temple(k) {
    k.box(11, .1, 9, 0, 0, 0, 0xb98a6c); temple(k, 0, -2.5, 1.15, .1); for (const s of [-1, 1]) { k.box(1.8, 1.3, 5.4, s * 4.4, .1, .4, BR); k.roof(5.8, .9, 2.4, s * 4.4, 1.4, .4, TILE, { ry: Math.PI / 2, curve: .1 }); for (let i = 0; i < 4; i++) k.box(.06, .6, .5, s * 3.46, .5, -1.4 + i * 1.2, i % 2 ? 0xffcf82 : 0x3a241b, { k: i % 2 ? 'glow' : 'solid' }); }
    k.box(2.9, .6, 1.9, 0, .1, 3, 0x7a3b2a); for (const [a, b] of [[-1.3, -.8], [1.3, -.8], [-1.3, .8], [1.3, .8]]) k.cyl(.08, .08, 1.4, a, .7, 3 + b, RED, { n: 7 }); k.roof(3.7, .9, 2.8, 0, 2.1, 3, TILE, { curve: .16, swallow: .6 }); k.person(-.4, .7, 2.6, 0xe9c04d); k.person(.4, .7, 2.6, 0xd93a5a); for (let i = 0; i < 9; i++) k.person(-1.8 + (i % 5) * .9, .1, .6 + Math.floor(i / 5) * .5, [0x3c6fa0, 0xd9523b, WHITE][i % 3]); lanterns(k, [-3.4, 1.6], [3.4, 1.6], 2.1, 10);
  },
  canopy(k) {
    k.box(10.5, .08, 7.5, 0, 0, 0, 0xa8a49a); k.box(4.8, .03, 3, -1.8, .09, .6, 0xc5623f); k.box(4.4, .035, .05, -1.8, .1, .6, WHITE); k.add(ring(.5), WHITE, -1.8, .13, .6, { rx: Math.PI / 2 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { k.cyl(.11, .13, 4.6 + i * .25, -4.2 + i * 2.8, 0, s * 2.9, 0x646a6c, { n: 8 }); k.tube([[-4.2 + i * 2.8, 3.2, s * 2.9], [-3.4 + i * 2.8, 4.7 + i * .25, s * 2.1]], .06, 0x646a6c, { seg: 1 }); }
    k.box(11.6, .1, 8.2, 0, 5.1, 0, 0x7f8b8e, { rz: .09 }); for (let i = 0; i < 13; i++) k.box(.12, .35, 8.2, -5.5 + i * .92, 4.68 + i * .083, 0, 0x545b5e); for (let i = 0; i < 5; i++) k.box(11.4, .3, .1, 0, 4.78, -3.8 + i * 1.9, 0x545b5e, { rz: .09 });
    k.box(3, .8, 1.6, 3.6, 2.4, -2, 0xb7683f); k.box(3.02, .4, 1.62, 3.6, 2.6, -2, LAMP, { k: 'glow' }); for (let i = 0; i < 6; i++) k.person(-3.6 + i * .8, .1, R(i) * 2 - .3, [0xe9573f, WHITE, 0x3c6fa0][i % 3]); for (let i = 0; i < 5; i++) k.box(5.4, .22, .4, 1.9, .08 + i * .22, 3.8 + i * .38, 0xbab5aa);
  },
  taiping(k) {
    for (let i = 0; i < 46; i++) { const a = R(i) * 6.28, r = 3.6 + R(i + 5) * 8, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 3.2 + R(i + 9) * 3; if (z > 2.8 && Math.abs(x) < 7) continue; k.cyl(.12, .2, h * .55, x, -.6, z, 0x5a4030, { n: 6 }); for (let j = 0; j < 3; j++) k.add(cone(.95 - j * .24, h * .38, 8), j % 2 ? 0x2c5a40 : 0x24503a, x, h * (.35 + j * .22), z); }
    k.box(4.2, 1.3, 2, -1, .1, -1.4, 0x8a5b3a); k.roof(4.9, 1.2, 2.9, -1, 1.4, -1.4, 0x7a2f22); for (let i = 0; i < 5; i++) k.box(.42, .5, .05, -2.6 + i * .8, .6, -.38, 0xffcf82, { k: 'glow' });
    for (let i = 0; i < 10; i++) k.box(1.3, .12, .3, 2.6, i * .12, 2.2 - i * .3, 0x9d4634);
    k.tube([[-7, .12, 3.7], [0, .12, 3.3], [7, .12, 4]], .05, 0x555555); k.tube([[-7, .12, 4.15], [0, .12, 3.75], [7, .12, 4.45]], .05, 0x555555); for (let i = 0; i < 4; i++) { const x = -3 + i * 1.65; k.box(1.45, .75, .8, x, .3, 3.62, i ? 0xd9a634 : 0xb8352a); k.box(1.55, .08, .95, x, 1.35, 3.62, i ? 0xb8352a : 0x5a1f18); for (const a of [-.6, .6]) k.box(.07, .35, .75, x + a, 1.02, 3.62, WHITE); }
  },
  riverpark(k) {
    for (const [x, z, s] of [[-3.6, -2.2, 1.6], [0, -3.2, 2], [3.4, -2, 1.4]]) k.add(cone(s * 1.35, s, 4), 0x6d9d3e, x, s / 2, z, { ry: Math.PI / 4 }); k.box(12, .12, 1.4, 0, 0, 1.4, 0xd9c9a4, { ry: .06 }); for (let i = 0; i < 12; i++) k.box(.7, .06, .5, -5.4 + i, .11, 1.4 - (i - 5.5) * .06, [0xe9573f, 0xf6c445, 0x2f8fb3, 0x54a37a][i % 4]);
    k.box(12, .06, 3.4, 0, .02, 4, 0x2f7f85, { k: 'water' }); for (let i = 0; i < 2; i++) { const z = 3.5 + i * 1.2, x = -1.6 + i * 2.2; k.prism([[-1.9, .4], [1.9, .4], [1.5, 0], [-1.5, 0]], .42, x, .05, z, i ? 0x2f8fb3 : 0xd8432f); k.ball(.2, x + 1.95, .7, z, 0xf6c445, { d: 1 }); for (let j = 0; j < 5; j++) k.person(x - 1.2 + j * .55, .35, z, i ? WHITE : 0xf6c445); }
    k.tube([[-5, .1, -.4], [-2.5, 2.7, -.2], [0, 3.5, 0], [2.5, 2.7, -.2], [5, .1, -.4]], .1, 0xe9573f, { seg: 30 }); k.tube([[-4.4, .1, .1], [-2.2, 2.2, .2], [0, 2.9, .3], [2.2, 2.2, .2], [4.4, .1, .1]], .08, 0xf6c445, { seg: 30 }); for (let i = 0; i < 8; i++) k.tree(-5.6 + i * 1.6, 0, -4.8 + R(i) * .5, 1 + R(i) * .5);
  },
  lake(k) {
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; k.disc(2.7, Math.cos(a) * 2.7, .07, Math.sin(a) * 2.5, 0x2b7479, { k: 'water' }); } k.disc(3, 0, .07, 0, 0x2b7479, { k: 'water' });
    k.disc(1.25, .4, .16, -.5, GRASS); k.tree(.2, .15, -.9, 1.1); k.tree(.9, .15, -.3, .9); pavilion(k, .3, -.1, 1, 1, .7, 0x7a3b2a, .15);
    for (let i = 0; i < 14; i++) k.box(.3, .06, .55, 1.4 + i * .29, .5 - Math.sin(i / 13 * Math.PI) * .22, .4 + i * .13, WOOD); for (const [x, z] of [[1.4, .4], [5.2, 2.1]]) for (const s of [-.32, .32]) k.cyl(.07, .07, 1.9, x, 0, z + s, RED, { n: 7 }); for (const s of [-.32, .32]) k.tube([[1.4, 1.9, .4 + s], [3.3, .8, 1.25 + s], [5.2, 1.9, 2.1 + s]], .03, 0xeeeeee);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, r = 6 + R(i) * 1.3; if (a > .15 && a < .7) continue; k.tree(Math.cos(a) * r, .05, Math.sin(a) * r, .9 + R(i) * .9, [0x3f7434, 0x55873b, 0x35682d][i % 3]); } boat(k, -2, .05, 1.6, .5, WHITE, .5); boat(k, -.6, .05, 3, 2.2, 0xf6c445, .45);
  },
  garden(k) {
    for (let i = 0; i < 4; i++) { k.box(10 - i * 1.7, .5, 1.5, 0, i * .5 - .1, 2.4 - i * 1.4, 0x8b7a5e); k.box(9.8 - i * 1.7, .1, 1.4, 0, i * .5 + .4, 2.4 - i * 1.4, GRASS); for (let j = 0; j < 9 - i; j++) k.ball(.2 + R(i * 9 + j) * .12, -4.2 + i * .8 + j * 1.02, i * .5 + .62, 2.5 - i * 1.4, [0xe887a4, 0xf3d25a, 0xf6f1e6, 0xb486c9][(i + j) % 4], { d: 1 }); }
    k.box(3.2, 1.2, 1.8, -1.6, 1.9, -3.4, 0x9cc4c0); k.roof(3.4, .8, 2, -1.6, 3.1, -3.4, 0xb8d8d4); for (let i = 0; i < 5; i++) k.box(.06, 1.25, 1.86, -3.1 + i * .75, 1.9, -3.4, WHITE); pavilion(k, 2.6, -3.3, 2.1, 1.9, 1.3, 0x7a3b2a, 1.9);
    for (let i = 0; i < 17; i++) { const s = i % 2 ? 1 : -1; k.tree(s * (4.8 + R(i) * 2), R(i) * .6, 2.6 - R(i * 3) * 7, 1.1 + R(i) * .8, i % 3 ? 0x4f8538 : 0xf0e6dc); } k.person(1.2, 1, 1.2); k.person(1.5, 1, 1.3, WHITE);
  },
  coldspring(k) {
    k.box(9.6, .14, 6.6, 0, 0, 0, 0xb5ab98); for (const [x, z, rx, rz] of [[-1.8, .6, 2.5, 1.7], [2.8, -.3, 1.5, 1.3]]) { k.disc(1, x, .2, z, 0x3fa9b8, { k: 'water', s: [rx, 1.6, rz] }); const n = Math.round((rx + rz) * 6); for (let i = 0; i < n; i++) { const a = i / n * 6.283; k.rock(.27 + R(i) * .12, x + Math.cos(a) * (rx + .12), .2, z + Math.sin(a) * (rz + .12), 0x8a877d, i); } }
    pavilion(k, 2.9, 2.4, 2.8, 1.5, 1.4, 0x3f6d74, .12); k.box(3.8, 1.4, 1.3, -2.4, .12, -2.5, WHITE); k.roof(4.4, .8, 2, -2.4, 1.5, -2.5, 0x3f6d74); for (let i = 0; i < 4; i++) k.box(.5, .6, .05, -3.8 + i * .95, .6, -1.83, 0xffd99a, { k: 'glow' }); for (let i = 0; i < 6; i++) { k.ball(.09, -3.4 + i * .65, .42, .3 + R(i) * .9, 0xe8b890, { d: 1 }); k.ball(.08, -3.4 + i * .65, .5, .3 + R(i) * .9, 0x2a211c, { d: 1 }); } for (let i = 0; i < 6; i++) k.tree(-4.4 + i * 1.8, .1, -3.8 + R(i) * .3, 1 + R(i) * .5); k.person(.6, .12, 2.1); k.person(1, .12, 1.8, WHITE);
  },
  harbor(k) {
    k.box(12.5, .1, 5.6, 0, .02, 1.3, 0x1f6672, { k: 'water' }); k.box(13, .35, 1.4, 0, 0, -2, 0xaaa59a); k.box(13, .35, .6, 0, 0, 4.3, 0xaaa59a);
    const c = [0x2f6fa3, 0xd8432f, 0xf1ece0, 0x3f8f5e, 0x2f6fa3, 0xe8763a]; for (let i = 0; i < 6; i++) boat(k, -5 + i * 1.95, .05, -.55 + (i % 2) * .15, Math.PI / 2 + .05, c[i], .72); boat(k, 1, .05, 3, .1, 0xd8432f, .95); boat(k, -3.6, .05, 2.7, .25, 0xf1ece0, .9);
    temple(k, -3, -4.6, .95, 0); for (let i = 0; i < 4; i++) { const h = 1.6 + R(i) * 1.6; k.box(1.4, h, 1.6, 1 + i * 1.6, 0, -4.5, [0xd8cdb8, 0xb9c4c4, 0xe3c9ae, 0xcfd2c6][i]); k.box(.9, .3, .05, 1 + i * 1.6, h * .6, -3.68, LAMP, { k: 'glow' }); k.roof(1.5, .4, 1.8, 1 + i * 1.6, h, -4.5, [0x3f7f8f, 0xa8453a][i % 2]); }
    for (let i = 0; i < 5; i++) k.box(.5, .25, .35, -5.4 + i * .7, .35, -2.1, [0x2f8fb3, 0xe9573f][i % 2]); k.person(-1.4, .35, -2); k.person(-1, .35, -2.2, 0xe9c04d); k.person(2.2, .35, -2, 0x3c6fa0);
    k.tube([[6.6, 0, -4], [6.6, 3, -1.6], [6.6, 4.2, 1.2], [6.6, 3, 4], [6.6, 0, 6.4]], .16, WHITE, { seg: 34 }); k.box(1.5, .2, 12, 6.6, 1.2, 1.2, 0x8f9597); for (let i = 0; i < 9; i++) { const z = -2.8 + i; k.cyl(.025, .025, Math.max(.3, 3 - Math.abs(z - 1.2) ** 2 * .17), 6.6, 1.3, z, 0xdddddd, { n: 4 }); }
  },
  tofu(k) {
    for (let i = 0; i < 15; i++) k.box(1.3 + R(i) * 1.5, 1 + R(i + 4) * 1.9, 1.3 + R(i + 7) * 1.3, 2.2 + R(i + 1) * 3.6, -.5, -2.6 + R(i + 2) * 5, i % 3 ? 0xb3a890 : 0x978c78, { ry: R(i) * .5 }); for (let i = 0; i < 9; i++) k.ball(.45 + R(i) * .3, 2.4 + R(i + 1) * 3.2, 1.6 + R(i + 4) * .6, -2.2 + R(i + 2) * 4.4, 0x55873b, { d: 1, s: [1.2, .6, 1.2] });
    k.disc(3.2, -1.6, .02, .3, 0xd9c9a4, { s: [1.3, 1, .45] }); k.disc(2.6, -1.8, .06, 3.2, 0x3fb0ae, { k: 'water', s: [1.4, 1, .75] }); for (let i = 0; i < 3; i++) { const x = -4 + i * 1.7; k.cyl(.03, .03, 1, x, .05, .5, WHITE, { n: 5 }); k.add(cone(.65, .3), [0xe9573f, 0xf6c445, 0x2f8fb3][i], x, 1.1, .5); } for (let i = 0; i < 4; i++) k.ball(.1, -3.4 + i * .9, .2, 3 + R(i), [0xf6c445, 0xe9573f][i % 2], { d: 1 }); boat(k, -.6, .06, 3.9, .3, WHITE, .6);
    k.cyl(.28, .36, 1.9, 4.6, 1.2, -.4, WHITE, { n: 16 }); k.cyl(.32, .32, .25, 4.6, 3.1, -.4, RED, { n: 16 }); k.ball(.2, 4.6, 3.45, -.4, 0xfff0b8, { k: 'glow' });
  },
  bay(k) {
    for (let i = 0; i < 150; i++) { const a = -.9 + i / 150 * 1.9, r = 9 + (R(i) - .5) * 2.6; k.ball(.1 + R(i + 3) * .16, -8 + Math.cos(a) * r, .25, Math.sin(a) * r, [0x8b8d89, 0xa9a89f, 0x6d7270, 0xc4beb0][i % 4], { d: 0, s: [1.2, .6, 1] }); }
    pavilion(k, -3, -4, 2.3, 2, 1.4, 0x3f6d74, .4); for (let i = 0; i < 9; i++) k.tree(-4.6 - R(i) * 1.6, .2, (i % 2 ? 1 : -1) * (6 + i * .55), 1 + R(i) * .6, 0x4f7f45); k.box(1.4, .12, .4, -1, .6, .4, WOOD); k.box(.1, .4, .35, -1.5, .3, .4, WOOD); k.box(.1, .4, .35, -.5, .3, .4, WOOD); k.person(-1.2, .72, .4, 0xe9573f); k.person(-.85, .72, .4, 0x3c6fa0);
  },
};
import { ConeGeometry, TorusGeometry } from 'three';
const cone = (r, h, n = 10) => new ConeGeometry(r, h, n), ring = r => new TorusGeometry(r, .03, 5, 40);
export function landmark(name, M) { if (!L[name]) return null; const k = new Kit(); L[name](k); return k.build(M); }
export { boat };

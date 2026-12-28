// 3D 世界：組裝場景、列車行駛、鏡頭與時段切換。
import * as THREE from 'three';
import { STATIONS, SPOTS, station, spot } from './data.js';
import { G, H, bake, terrainMesh, shoreTexture, rail, RAIL_LEN, RAIL_Y, railDist, stationS, coastX, plainMask, rng, clamp, smooth, mix, noise } from './terrain.js';
import { TIMES, makeUniforms, makeSky, makeSea } from './sky.js';
import { Kit, canvasTex, merge } from './build.js';
import { landmark, boat } from './landmarks.js';
import { makeTrain } from './train.js';

const tick = () => new Promise(r => setTimeout(r));
export async function createWorld(canvas, { onProgress = () => {}, lite = false, still = false } = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const maxDpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2); let dpr = maxDpr;
  R.setPixelRatio(dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .4, 3000), U = makeUniforms();
  scene.fog = new THREE.FogExp2(0xffffff, .0016);
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target, hemi);
  const M = { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0xffffff, emissiveIntensity: 0 }), water: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .09, metalness: .1 }) };
  M.glow.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor;'); };
  const step = async v => { onProgress(v); await tick(); };

  spot('waiao').x = coastX(spot('waiao').z) - 1.2; spot('neipi').x = coastX(spot('neipi').z) - 3; // 貼著海岸線
  await step(.08); bake(); await step(.35);
  U.uShore.value = shoreTexture(); scene.add(makeSky(U), makeSea(U), terrainMesh(U)); await step(.5);
  railway(); await step(.6); town(); await step(.7); trees(); await step(.8);
  const spotGroups = {};
  for (const s of SPOTS) { if (s.model === 'none') { s.y = RAIL_Y; continue; }
    s.y = s.id === 'guishan' ? 5 : Math.max(.55, H(s.x, s.z)); const g = landmark(s.model, M); if (!g) continue; g.position.set(s.x, s.y, s.z); g.rotation.y = s.view[0] + (s.turn || 0); g.traverse(o => o.userData.spot = s.id); scene.add(g); spotGroups[s.id] = g; }
  await step(.9);
  const train = makeTrain(M); scene.add(train.group); const fx = effects(); await step(.96);

  // --- 環境反射 ----------------------------------------------------------
  const pm = new THREE.PMREMGenerator(R), envs = {}; const skyScene = new THREE.Scene(); skyScene.add(makeSky(U));
  const env = id => envs[id] ||= pm.fromScene(skyScene, .02, .1, 10).texture;

  // --- 時段 --------------------------------------------------------------
  let hour = 'noon', tl = null; const fogC = new THREE.Color();
  const snap = () => ({ sun: U.uSun.value.clone(), sc: U.uSunC.value.clone(), si: sun.intensity, zen: U.uZen.value.clone(), hor: U.uHor.value.clone(), deep: U.uDeep.value.clone(), shal: U.uShal.value.clone(), hs: hemi.color.clone(), hg: hemi.groundColor.clone(), hi: hemi.intensity, night: U.uNight.value, cloud: U.uCloud.value.clone(), exp: R.toneMappingExposure });
  const apply = (a, b, t) => { U.uSun.value.copy(a.sun).lerp(b.sun, t).normalize(); U.uSunC.value.lerpColors(a.sc, b.sc, t); U.uZen.value.lerpColors(a.zen, b.zen, t); U.uHor.value.lerpColors(a.hor, b.hor, t); U.uDeep.value.lerpColors(a.deep, b.deep, t); U.uShal.value.lerpColors(a.shal, b.shal, t); U.uCloud.value.lerpColors(a.cloud, b.cloud, t);
    hemi.color.lerpColors(a.hs, b.hs, t); hemi.groundColor.lerpColors(a.hg, b.hg, t); hemi.intensity = mix(a.hi, b.hi, t); sun.intensity = mix(a.si, b.si, t); sun.color.copy(U.uSunC.value); U.uNight.value = mix(a.night, b.night, t); R.toneMappingExposure = mix(a.exp, b.exp, t);
    const n = U.uNight.value; M.glow.emissiveIntensity = n * 1.7; winMat.emissiveIntensity = n * .9; train.night(clamp(n * 1.3)); scene.fog.color.copy(U.uHor.value); scene.environmentIntensity = mix(.45, .5, n); };
  function setHour(id, now) { hour = id; if (now) { apply(TIMES[id], TIMES[id], 1); tl = null; scene.environment = env(id); } else tl = { a: snap(), b: TIMES[id], t: 0 }; }

  // --- 鏡頭 --------------------------------------------------------------
  const tgt = new THREE.Vector3(), cur = { az: 0, pol: 1, dist: 30, ox: 0, oy: 0, fog: .0016, fov: 38 }; let goal = null, fly = null, userAz = 0, userPol = 0, zoom = 1, drift = 0, vel = 0, portrait = false;
  const shots = {
    sea: () => ({ at: o => { o.copy(train.pos).addScaledVector(train.dir, -15); o.x += portrait ? 1.2 : 4; o.y = portrait ? 2.9 : 3.1; return o; }, az: portrait ? -2.74 : -2.8, pol: portrait ? 1.44 : 1.48, dist: portrait ? 23 : 15.5, ox: portrait ? 0 : -.02, oy: portrait ? .06 : .05, fog: .0013, fov: portrait ? 46 : 40, lim: [Math.PI, .45, .12], zoom: [.6, 3] }),
    map: id => { const s = station(id); return portrait ? { at: o => o.set(mix(8, s.x, .1), 0, mix(44, s.z, .05)), az: -.1, pol: .42, dist: 590, oy: .125, ox: 0, fog: .0007, fov: 40, lim: [.5, .3, .35], zoom: [.5, 1.2] } : { at: o => o.set(mix(6, s.x, .2), 0, mix(32, s.z, .15)), az: -1.45, pol: .80, dist: 300, oy: .13, ox: 0, fog: .0007, fov: 38, lim: [.7, .35, .35], zoom: [.45, 1.25] }; },
    station: id => { const s = station(id), v = { toucheng: [-1.45, 1.2, 66, 10, -6], jiaoxi: [.95, .95, 74, -7, 0], yilan: [.35, .9, 56, -3, 3], luodong: [.2, .9, 66, 5, 0], dongshan: [.55, .95, 66, -7, 2], suao: [1.25, .9, 74, 14, 12] }[id]; return { at: o => o.set(s.x + v[3], 2, s.z + v[4]), az: v[0], pol: v[1], dist: v[2] * (portrait ? 1.45 : 1), oy: portrait ? .2 : .13, ox: 0, fog: .0011, fov: 38, lim: [Math.PI, .5, .3], zoom: [.45, 1.6] }; },
    spot: id => { const s = spot(id), [az, pol, d] = s.view; return { at: o => o.set(s.x, s.y + 1.7, s.z), az, pol, dist: d * (portrait ? 1.75 : 1.05), oy: portrait ? .2 : 0, ox: portrait ? 0 : .12, fog: .0014, fov: 40, lim: [Math.PI, .55, .22], zoom: [.55, 2.6], drift: .035 }; },
    form: id => { const q = shots.station(id); return { ...q, ox: portrait ? 0 : -.2, oy: portrait ? .3 : 0, drift: .02 }; },
    ticket: () => ({ at: o => { o.copy(train.pos).addScaledVector(train.dir, -17).setY(2.7); o.x += 2; return o; }, az: -2.9, pol: 1.45, dist: portrait ? 19 : 17, oy: portrait ? .27 : .02, ox: portrait ? 0 : -.16, fog: .0013, fov: 40, lim: [.5, .3, .1], zoom: [.8, 1.4] }),
  };
  let view = ['sea'];
  const from = new THREE.Vector3(), to = new THREE.Vector3(), dirV = new THREE.Vector3();
  function go(name, id, now) {
    view = [name, id]; goal = shots[name](id); goal.name = name; const a0 = cur.az + userAz * 0; from.copy(tgt); goal.at(to);
    let d = (goal.az - a0) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    const far = from.distanceTo(to) + Math.abs(cur.dist - goal.dist); fly = { t: 0, T: now || still ? 0 : clamp(1.1 + far / 150, 1.2, 2.7), s: { ...cur }, az1: a0 + d, lift: Math.min(70, from.distanceTo(to) * .22) }; userAz = userPol = vel = drift = 0; zoom = 1;
    if (name === 'sea' || name === 'ticket') { trainGoal = null; if (train.s > B + 40) { train.s = 74; train.v = 0; train.place(); goal.at(to); } } else if (id) trainGoal = clamp(stationS[(name === 'spot' ? spot(id).st : id)], train.half, RAIL_LEN - train.half);
  }
  function placeCam(dt) {
    if (!goal) return; goal.at(to);
    const pol0 = goal.pol, z = goal.dist * zoom;
    if (fly) { fly.t += dt; const k = fly.T ? clamp(fly.t / fly.T) : 1, e = k < .5 ? 8 * k ** 4 : 1 - ((-2 * k + 2) ** 4) / 2, s = fly.s;
      tgt.lerpVectors(from, to, e); cur.az = mix(s.az, fly.az1, e) + userAz; cur.pol = mix(s.pol, pol0, e); cur.dist = mix(s.dist, z, e) + Math.sin(e * Math.PI) * fly.lift; for (const q of ['ox', 'oy', 'fog', 'fov']) cur[q] = mix(s[q], goal[q], e); if (k >= 1) { goal.az = fly.az1; fly = null; } }
    else { tgt.copy(to); if (goal.drift && !dragging && !still) drift += dt * goal.drift; if (!dragging) { userAz += vel * dt; vel *= Math.exp(-dt * 4); }
      userAz = clamp(userAz, -goal.lim[0] * (goal.lim[0] > 3 ? 9 : 1), goal.lim[0] * (goal.lim[0] > 3 ? 9 : 1)); userPol = clamp(userPol, -goal.lim[1], goal.lim[2]);
      const f = still ? 1 : 1 - Math.exp(-dt * 9); cur.az += (goal.az + userAz + drift - cur.az) * f; cur.pol += (clamp(goal.pol + userPol, .25, 1.53) - cur.pol) * f; cur.dist += (z - cur.dist) * f; for (const q of ['ox', 'oy', 'fog', 'fov']) cur[q] += (goal[q] - cur[q]) * f; }
    const sp = Math.sin(cur.pol); cam.position.set(tgt.x + cur.dist * sp * Math.sin(cur.az), tgt.y + cur.dist * Math.cos(cur.pol), tgt.z + cur.dist * sp * Math.cos(cur.az));
    const gy = Math.max(0, H(cam.position.x, cam.position.z)) + 1.1; if (cam.position.y < gy) cam.position.y = gy;
    cam.lookAt(tgt); cam.fov = cur.fov; const w = innerW, h = innerH; cam.setViewOffset(w, h, -cur.ox * w, cur.oy * h, w, h); cam.updateProjectionMatrix(); U.uFog.value = scene.fog.density = cur.fog;
  }

  // --- 輸入 --------------------------------------------------------------
  let dragging = false; const ptr = new Map(); let pinch = 0, moved = 0;
  canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); dragging = true; vel = 0; moved = 0; canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(zoom * pinch / q); pinch = q; return; }
    const k = goal && goal.name === 'map' ? .0022 : .0045; userAz -= dx * k; userPol -= dy * k * .7; vel = clamp(-dx * k * 30, -2, 2); });
  const up = e => { ptr.delete(e.pointerId); pinch = 0; if (!ptr.size) { dragging = false; canvas.classList.remove('drag'); } if (e.type === 'pointerup' && moved < 6) pick(e); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const setZoom = v => { if (goal) zoom = clamp(v, ...goal.zoom); };
  canvas.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * .0011)); }, { passive: false });
  const ray = new THREE.Raycaster(); let onPick = () => {};
  function pick(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObjects(Object.values(spotGroups), true)[0]; if (h) onPick(h.object.userData.spot); }

  // --- 列車 --------------------------------------------------------------
  const A = 34, B = stationS.toucheng - 40; let trainGoal = null, dirn = 1; train.s = still ? 74 : 62; train.v = 0;
  function drive(dt) {
    if (still) { if (trainGoal != null) train.s = trainGoal; else if (train.s > B + 5) train.s = 74; train.place(); return; }
    if (trainGoal == null) { if (train.s > B + 6) { const far = train.s - (B - 20); train.v += (-Math.min(70, far * .9 + 3) - train.v) * (1 - Math.exp(-dt * 1.5)); } else { if (train.s > B) dirn = -1; if (train.s < A) dirn = 1; train.v += (dirn * 2.1 - train.v) * (1 - Math.exp(-dt * .7)); } }
    else { const d = trainGoal - train.s; train.v += (clamp(d * .95, -75, 75) - train.v) * (1 - Math.exp(-dt * 2.2)); if (Math.abs(d) < .02) train.v = 0; }
    train.s += train.v * dt; train.place();
  }

  // --- 迴圈 --------------------------------------------------------------
  let innerW = 1, innerH = 1, last = 0, slow = 0, frames = 0, onFrame = () => {}, running = true;
  function resize() { const r = canvas.parentElement.getBoundingClientRect(); innerW = Math.max(1, r.width); innerH = Math.max(1, r.height); const p = innerW / innerH < .8; R.setSize(innerW, innerH, false); cam.aspect = innerW / innerH; if (p !== portrait) { portrait = p; if (goal) go(view[0], view[1], true); } }
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  function render(dt) {
    U.uTime.value += dt; if (tl) { tl.t += dt / (still ? .001 : 2.2); const k = clamp(tl.t); apply(tl.a, tl.b, k * k * (3 - 2 * k)); if (k >= 1) { tl = null; scene.environment = env(hour); } }
    drive(dt); placeCam(dt); fx(dt, U.uTime.value);
    const s = clamp(cur.dist * .95, 17, 210), c = sun.shadow.camera; if (Math.abs(c.right - s) > s * .04) { c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 700; c.updateProjectionMatrix(); sun.shadow.normalBias = .03 + s * .0022; }
    const q = s / 60; sun.target.position.set(Math.round(tgt.x / q) * q, 0, Math.round(tgt.z / q) * q); sun.position.copy(sun.target.position).addScaledVector(U.uSun.value, 320);
    R.render(scene, cam); onFrame();
  }
  function loop(t) { requestAnimationFrame(loop); if (!running || document.hidden) { last = t; return; } const raw = (t - last) / 1000; last = t; const dt = Math.min(.05, raw);
    if (raw > .034 && raw < .5) slow++; if (++frames === 50) { if (slow > 28 && dpr > .8) { dpr = Math.max(.75, dpr * .8); R.setPixelRatio(dpr); resize(); } frames = slow = 0; } render(dt); }
  setHour('noon', true); go('sea', null, true); render(.001); await step(1);

  const pv = new THREE.Vector3();
  return { go, setHour, start() { last = performance.now(); requestAnimationFrame(loop); }, pause(v) { running = !v; }, set onFrame(f) { onFrame = f; }, set onPick(f) { onPick = f; }, render,
    screen(x, y, z) { pv.set(x, y, z).project(cam); return pv.z < 1 ? [(pv.x + 1) / 2 * innerW, (1 - pv.y) / 2 * innerH] : null; }, get flying() { return !!fly; }, train,
    photo(w = 1240, h = 1440) { // 旅票照片：不管鏡頭飛到哪，都拍列車在海邊的樣子
      const c = document.createElement('canvas'); c.width = w; c.height = h; const keep = train.s, fov = cam.fov; if (train.s > B + 40) { train.s = 74; train.place(); }
      R.setPixelRatio(1); R.setSize(w, h, false); cam.clearViewOffset(); cam.aspect = w / h; cam.fov = 40; pv.copy(train.pos).addScaledVector(train.dir, -14); pv.y = 3.6; cam.position.set(pv.x - 7, 5.4, pv.z - 21); cam.lookAt(pv); cam.updateProjectionMatrix(); sun.target.position.set(pv.x, 0, pv.z); sun.position.copy(sun.target.position).addScaledVector(U.uSun.value, 320); R.render(scene, cam); c.getContext('2d').drawImage(canvas, 0, 0);
      cam.fov = fov; train.s = keep; train.place(); R.setPixelRatio(dpr); resize(); render(.001); return c; } };

  // ======================================================================
  function railway() {
    const n = Math.round(RAIL_LEN / 1), P = [], T = []; for (let i = 0; i <= n; i++) { P.push(rail.getPointAt(i / n)); T.push(rail.getTangentAt(i / n)); }
    const strip = (prof, col) => { const pos = [], ix = [], m = prof.length; for (let i = 0; i <= n; i++) for (const [o, y] of prof) pos.push(P[i].x - T[i].z * o, P[i].y + y, P[i].z + T[i].x * o); for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, a + 1, b, a + 1, b + 1, b); } let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); return [g, new THREE.Color(col)]; };
    const parts = [strip([[-1.15, -.42], [-.62, -.04], [.62, -.04], [1.15, -.42]], 0x8b8378), strip([[-1.15, -.75], [-1.15, -.42]], 0xa39c8e), strip([[1.15, -.42], [1.15, -.75]], 0xa39c8e)];
    for (const o of [-.2, .2]) parts.push(strip([[o - .03, 0], [o - .03, .09], [o + .03, .09], [o + .03, 0]], 0x9a8f86));
    const k = new Kit(), q = new THREE.Vector3();
    for (let i = 2; i < n - 2; i += 1) { const p = P[i], g = H(p.x, p.z), ry = Math.atan2(T[i].x, T[i].z); if (g < .75) { if (i % 6 === 0) { k.box(1.9, 3.2, 1, p.x, -2.2, p.z, 0x9d978b, { ry }); k.box(2.3, .28, 1.35, p.x, .82, p.z, 0xb3ac9e, { ry }); k.box(2.3, .55, 1.4, p.x, -.35, p.z, 0x5d6259, { ry }); } k.box(1.7, .42, 1.06, p.x, .95, p.z, 0x7c5b4b, { ry }); for (const s of [-1.05, 1.05]) { k.box(.05, .5, .05, p.x - T[i].z * s, 1.4, p.z + T[i].x * s, 0xd8d3c6); k.box(.035, .05, 1.06, p.x - T[i].z * s, 1.85, p.z + T[i].x * s, 0xd8d3c6, { ry }); } }
      if (i % 11 === 0) { const s = 1; k.cyl(.04, .055, 2.5, p.x + T[i].z * s, RAIL_Y - .3, p.z - T[i].x * s, 0x8f9693, { n: 6 }); k.box(1.15, .04, .04, p.x + T[i].z * .5, RAIL_Y + 1.95, p.z - T[i].x * .5, 0x8f9693, { ry }); } }
    scene.add(k.build(M)); const w = strip([[-.012, 1.9], [.012, 1.9]], 0x3b4144); w[0].attributes.position; parts.push(w);
    const m = new THREE.Mesh(merge(parts), M.solid.clone()); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; scene.add(m);
    const cnt = Math.floor(RAIL_LEN / .5), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(.66, .05, .16), new THREE.MeshStandardMaterial({ color: 0x5f564d, roughness: .9 }), cnt), o = new THREE.Object3D(); for (let i = 0; i < cnt; i++) { rail.getPointAt((i + .5) / cnt, o.position); rail.getTangentAt((i + .5) / cnt, q); o.position.y += -.015; o.rotation.y = Math.atan2(q.x, q.z); o.updateMatrix(); sl.setMatrixAt(i, o.matrix); } sl.receiveShadow = true; scene.add(sl);
    // 車站
    for (const s of STATIONS) { const u = stationS[s.id] / RAIL_LEN, p = rail.getPointAt(u), t = rail.getTangentAt(u), k = new Kit(), arch = s.id === 'dongshan', L = 15;
      for (const sd of [-1, 1]) { k.box(1.5, .62, L, sd * 1.6, RAIL_Y - 1.15 + .3, 0, 0xb9b3a6); k.box(.1, .02, L, sd * .95, RAIL_Y - .23, 0, 0xf2c230); if (!arch) { for (let i = 0; i < 5; i++) k.cyl(.05, .05, 1.65, sd * 1.7, RAIL_Y - .25, -5.4 + i * 2.7, 0xdad6cb, { n: 6 }); k.box(1.7, .1, 12.6, sd * 1.65, RAIL_Y + 1.4, 0, 0x3f7a7d); k.box(.12, .1, 11, sd * 1.65, RAIL_Y + 1.3, 0, 0xffe7b5, { k: 'glow' }); } for (let i = 0; i < 5; i++) k.person(sd * (1.5 + (i % 2) * .4), RAIL_Y - .23, -5 + i * 2.3 + sd, [0xd9523b, 0x3c6fa0, 0xe9c04d, 0xf1ece0][i % 4]); }
      if (arch) for (let i = 0; i < 12; i++) { const z = -7.7 + i * 1.4; k.tube([[-3.6, RAIL_Y - 1, z], [-3, RAIL_Y + 2, z], [0, RAIL_Y + 3.6, z], [3, RAIL_Y + 2, z], [3.6, RAIL_Y - 1, z]], .09, 0xf1ece0, { seg: 18 }); if (i < 11) for (let j = 0; j < 5; j++) { const a = -.9 + j * .45; k.box(1.32, .05, 1.3, Math.sin(a) * 3, RAIL_Y + .7 + Math.cos(a) * 2.85, z + .7, j % 2 ? 0x9cc7a5 : 0xdfe9dc, { rz: -a }); } }
      if (!arch) { const c = { toucheng: 0xd8b98c, jiaoxi: 0xb9764e, yilan: 0xe7c65a, luodong: 0xb98d62, suao: 0x9cb8bd }[s.id]; k.box(2.6, 2.2, 7, 4.6, .4, 0, c); k.roof(7.6, 1, 3.3, 4.6, 2.6, 0, { yilan: 0x3f8a5a }[s.id] || 0x59626a, { ry: Math.PI / 2 }); for (let i = 0; i < 6; i++) k.box(.05, .8, .6, 5.92, 1, -2.7 + i * 1.08, 0xffdf9e, { k: 'glow' }); }
      const g = k.build(M); const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .8), new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(768, 256, c => { c.fillStyle = '#fbf7ec'; c.fillRect(0, 0, 768, 256); c.fillStyle = '#12313c'; c.font = '700 130px "Chiron GoRound TC","Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.fillText(s.name, 384, 142); c.font = '600 48px "Barlow Semi Condensed",sans-serif'; c.fillText(s.en, 384, 218); c.fillStyle = ORANGE; c.fillRect(0, 236, 768, 20); }) })); sign.position.set(arch ? 2.2 : 5.97, arch ? RAIL_Y + .55 : 2.55, 0); if (arch) sign.scale.setScalar(.8); sign.rotation.y = Math.PI / 2; g.add(sign); const sg = sign.clone(); sg.position.x = -2.35; sg.position.y = RAIL_Y + .3; sg.scale.setScalar(.6); sg.rotation.y = -Math.PI / 2; g.add(sg);
      const a = Math.atan2(t.x, t.z); g.position.set(p.x, 0, p.z); g.rotation.y = a + (['jiaoxi', 'luodong'].includes(s.id) ? 0 : 0); scene.add(g); s.sx = p.x; s.sz = p.z; }
  }
  function town() {
    winMat = new THREE.MeshStandardMaterial({ roughness: .8, emissive: 0xffc67a, emissiveIntensity: 0, map: canvasTex(128, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { c.fillStyle = '#53626a'; c.fillRect(12 + i * 40, 14 + j * 40, 22, 20); c.fillStyle = '#cfcac0'; c.fillRect(10 + i * 40, 35 + j * 40, 26, 3); } }), emissiveMap: canvasTex(128, 128, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); const r = rng(4); for (let i = 0; i < 9; i++) if (r() > .4) { c.fillStyle = '#fff'; c.fillRect(12 + (i % 3) * 40, 14 + (i / 3 | 0) * 40, 22, 20); } }) });
    const r = rng(11), list = [], ok = (x, z, w) => { if (railDist(x, z) < 2.6 + w) return false; for (const s of SPOTS) if (s.model !== 'none' && Math.hypot(x - s.x, z - s.z) < 8.2) return false; const h = H(x, z); if (h < .7 || h > 2.4) return false; for (const s of STATIONS) if (Math.hypot(x - s.x, z - s.z) < 8.4) { const d = railDist(x, z); if (d < 7.2) return false; } return true; };
    for (const s of STATIONS) { const N = { yilan: 230, luodong: 240, jiaoxi: 150, toucheng: 110, dongshan: 55, suao: 110 }[s.id]; for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 5 + Math.pow(r(), .75) * (N > 200 ? 25 : 18); let x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; x = Math.round(x / 1.9) * 1.9 + (Math.round(x / 7) % 2) * .3; z = Math.round(z / 1.7) * 1.7; if (ok(x, z, .4)) list.push([x, z, .95 + r() * .6, .7 + Math.pow(r(), 2.2) * (N > 140 ? 3.4 : 1.8) * (1 - d / 40), 1 + r() * .4, 0]); } }
    for (let i = 0; i < 900; i++) { const z = -140 + r() * 310, x = -150 + r() * 200; if (plainMask(x, z) > .7 && noise(x * .07, z * .07) > .45 && ok(x, z, 1)) list.push([x, z, .5 + r() * .4, .35 + r() * .5, .5 + r() * .5, r() * .5]); }
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), uv = box.attributes.uv; for (let i = 8; i < 16; i++) uv.setXY(i, .01, .99); const a = new THREE.InstancedMesh(box, winMat, list.length), b = new THREE.InstancedMesh(new THREE.BoxGeometry(1.06, .1, 1.06).translate(0, 1, 0), new THREE.MeshStandardMaterial({ roughness: .6 }), list.length), o = new THREE.Object3D(), c = new THREE.Color();
    const wall = [0xe9e2d3, 0xd9cdb9, 0xcfd3cf, 0xe3cdbb, 0xc8b6a2, 0xf0ede4, 0xb9b4aa], top = [0xa8483a, 0x3f7f7d, 0x5a87a0, 0xb9b3a8, 0xc5bfb3, 0x8b5b48, 0x6f8f6a];
    list.forEach(([x, z, w, h, d, ry], i) => { o.position.set(x, H(x, z) - .1, z); o.rotation.y = ry; o.scale.set(w, h, d); o.updateMatrix(); a.setMatrixAt(i, o.matrix); a.setColorAt(i, c.set(wall[r() * 7 | 0])); o.scale.set(w, 1, d); o.position.y += h - 1; o.updateMatrix(); b.setMatrixAt(i, o.matrix); b.setColorAt(i, c.set(top[r() * 7 | 0])); });
    a.castShadow = a.receiveShadow = b.castShadow = true; scene.add(a, b);
  }
  function trees() {
    const r = rng(77), N = lite ? 4200 : 9500, g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = .84 + .3 * Math.abs(Math.sin(x * 4.3 + 1) * Math.cos(z * 3.9 + y * 2.7)); p.setXYZ(i, x * f, y * f * .82, z * f); } { const nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); nn.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } }
    const tm0 = new THREE.MeshStandardMaterial({ roughness: .95 }), m = new THREE.InstancedMesh(g, tm0, N), o = new THREE.Object3D(), c = new THREE.Color(), pal = [0x2f5d2a, 0x3f7434, 0x4f8538, 0x2b5232, 0x5f8f3f, 0x44703a]; let n = 0;
    for (let t = 0; n < N && t < N * 14; t++) { const near = t % 3; let x, z; if (near) { const q = r(), a = rail.getPointAt(q * (near === 1 ? .38 : 1)); x = a.x - r() * r() * 75 - 2; z = a.z + (r() - .5) * 30; } else { z = -315 + r() * 560; x = coastX(z) - r() * 230; }
      if (r() < .06) { const a = r() * 6.28, d = Math.sqrt(r()) * 20; x = 153 + Math.cos(a) * d; z = -103 + Math.sin(a) * d * .55; }
      const h = H(x, z); if (h < 1.05 || x < G.x0 + 3 || railDist(x, z) < (z < -158 ? 8 + r() * 9 : 2.7)) continue; const pl = plainMask(x, z); if (pl > .5 && r() > .035) continue; if (Math.abs(H(x + 1.5, z) - H(x - 1.5, z)) + Math.abs(H(x, z + 1.5) - H(x, z - 1.5)) > 10) continue; let bad = false; for (const s of SPOTS) if (s.id !== 'guishan' && Math.hypot(x - s.x, z - s.z) < 7.5) { bad = true; break; } if (bad) continue;
      const s = (.5 + r() * .75) * (h > 14 ? 1.35 : 1); o.position.set(x, h + s * .35, z); o.rotation.set(0, r() * 6, 0); o.scale.set(s, s * (.8 + r() * .5), s); o.updateMatrix(); m.setMatrixAt(n, o.matrix); m.setColorAt(n, c.set(pal[r() * 6 | 0]).multiplyScalar(.75 + r() * .4)); n++; }
    tm0.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed*=smoothstep(8.,15.,distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz));'); }; // 太靠近鏡頭的樹縮起來，不擋視線
    m.count = n; m.castShadow = !lite; m.receiveShadow = true; scene.add(m);
    // 消波塊與礁石
    const k = new Kit(); for (const [a, b, d] of [[0, 0, 0], [1.91, 0, 0], [1.91, 2.094, 0], [1.91, 4.189, 0]]) { const g = new THREE.CylinderGeometry(.13, .22, .62, 8).translate(0, .31, 0); g.rotateX(a); g.rotateY(b); k.add(g, 0xffffff); } const tg = merge(k.b.solid), Q = 720, tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0xb1ada2, roughness: .95 }), Q); n = 0;
    for (let t = 0; n < Q && t < 9000; t++) { const z = -290 + r() * 128, x = coastX(z) + (r() - .5) * 2.6 - .4; if (noise(z * .06, 3) < .42 || H(x, z) > 1) continue; o.position.set(x, .12 + r() * .35, z); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(.75 + r() * .4); o.updateMatrix(); tm.setMatrixAt(n++, o.matrix); } tm.count = n; tm.castShadow = tm.receiveShadow = true; scene.add(tm);
    const rk = new Kit(); for (let i = 0; i < 90; i++) { const z = -295 + r() * 150, x = coastX(z) + r() * 5 - 1.5; rk.rock(.35 + r() * .9, x, .05, z, [0x5a5d58, 0x6f6e66, 0x4b4f4c][i % 3], i); } for (let i = 0; i < 40; i++) { const a = r() * 6.28; rk.rock(.6 + r() * 1.1, 157 + Math.cos(a) * 25, .1, -103 + Math.sin(a) * 11, 0x5a5d58, i); } scene.add(rk.build(M));
  }
  function effects() {
    const puff = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), S = [];
    const smoke = (id, n, w, d, h, size, op, y0 = 0) => { const s = spot(id), r = rng(n); for (let i = 0; i < n; i++) { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); scene.add(p); S.push({ p, b: [s.x + (r() - .5) * w, s.y + y0, s.z + (r() - .5) * d], t: r(), v: .1 + r() * .1, h, size: size * (.7 + r() * .6), op }); } };
    smoke('tangwei', 22, 7, 4, 3.4, 2.1, .3, .5); smoke('wufengqi', 12, 2.6, 2, 1.8, 2.4, .35, .2); smoke('taiping', 34, 46, 40, 1.6, 17, .5, -5);
    // 瀑布
    const fall = []; { const s = spot('wufengqi'), t = canvasTex(64, 256, c => { c.fillStyle = 'rgba(214,236,240,.55)'; c.fillRect(0, 0, 64, 256); const r = rng(5); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.25 + r() * .6})`; c.fillRect(r() * 64, r() * 256, 1 + r() * 3, 30 + r() * 90); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const g = spotGroups.wufengqi, mt = new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .93, roughness: .4, side: THREE.DoubleSide }); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5 - i * .17, 2.7), mt); m.position.set(0, 1.2 + i * 2.2, -.74 - i * 1.5); g.add(m); } fall.push(t); }
    // 海鷗、漁船、海豚
    const bird = new Kit(); const gulls = []; { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.12, .75, .1, .05, 0, 0, .14], 3)); w.computeVertexNormals(); const mt = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, side: THREE.DoubleSide, roughness: .8 }), bd = new THREE.ConeGeometry(.07, .5, 6).rotateX(Math.PI / 2); for (let i = 0; i < 9; i++) { const g = new THREE.Group(), a = new THREE.Mesh(w, mt), b = new THREE.Mesh(w, mt); b.scale.x = -1; g.add(a, b, new THREE.Mesh(bd, mt)); scene.add(g); gulls.push({ g, a, b, i }); } }
    const boats = []; [[96, -168, 0xd8432f], [118, -140, 0xf1ece0], [84, -110, 0x2f6fa3], [70, -40, 0xf1ece0], [92, 60, 0x3f8f5e], [105, 150, 0xd8432f], [135, -190, 0xf1ece0], [128, -86, 0x2f6fa3]].forEach(([x, z, c], i) => { const k = new Kit(); boat(k, 0, 0, 0, 0, c, 1.25); const g = k.build(M); g.position.set(x, 0, z); scene.add(g); boats.push({ g, x, z, i }); });
    const dol = []; { const k = new Kit(); k.ball(.5, 0, 0, 0, 0x5f7480, { s: [2.1, .62, .55] }); k.add(new THREE.ConeGeometry(.13, .5, 6), 0x5f7480, 1.15, 0, 0, { rz: -Math.PI / 2 }); k.add(new THREE.ConeGeometry(.2, .45, 4), 0x4f626d, -.1, .42, 0, { rz: .5 }); k.box(.25, .05, .8, -1.1, -.03, 0, 0x4f626d); const proto = k.build(M); for (let i = 0; i < 3; i++) { const g = proto.clone(); scene.add(g); dol.push({ g, i }); } }
    return (dt, t) => {
      if (still) t = 7.3; const n = U.uNight.value;
      for (const s of S) { if (!still) s.t = (s.t + dt * s.v) % 1; const k = s.t; s.p.position.set(s.b[0] + Math.sin(k * 5 + s.v * 40) * .4, s.b[1] + k * s.h, s.b[2]); s.p.scale.setScalar(s.size * (.6 + k)); s.p.material.opacity = Math.sin(k * Math.PI) * s.op * mix(1, .4, n); }
      fall[0].offset.y = t * .5;
      const c = train.pos; for (const { g, a, b, i } of gulls) { const q = t * (.16 + i * .012) + i * 2.1, r = 9 + i * 1.7; g.position.set(c.x + 10 + Math.cos(q) * r, 6 + (i % 4) * 1.3 + Math.sin(q * 2) * .7, c.z + 8 + Math.sin(q) * r); g.rotation.y = -q; const f = Math.sin(t * (5 + i % 3) + i) * .45; a.rotation.z = f; b.rotation.z = -f; }
      for (const { g, x, z, i } of boats) { g.position.set(x + Math.sin(t * .02 + i) * 5, Math.sin(t * 1.1 + i) * .09 - .12, z + Math.cos(t * .017 + i) * 4); g.rotation.set(Math.sin(t * .9 + i) * .05, i * 1.3 + t * .01, Math.sin(t * 1.2 + i) * .04); }
      for (const { g, i } of dol) { const q = (t * .33 + i * .16) % 1.7, on = q < 1; g.visible = on; g.position.set(126 + q * 6 + i * 1.6, -1.1 + Math.sin(q * Math.PI) * 2.5, -118 + i * 1.7); g.rotation.z = Math.cos(q * Math.PI) * .9; }
    };
  }
  var winMat; // town() 建立，apply() 使用
}
const ORANGE = '#e8641b';

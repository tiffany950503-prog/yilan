// 介面與狀態。網址的 # 決定現在在哪個畫面，trip 決定行程內容。
import { STATIONS, SPOTS, HOURS, INFO, spotsOf, spot, station, mapsUrl } from './data.js';
import { schedule, SUGGEST, hhmm, isoDate, parseDate } from './plan.js';
import { drawTicket, fmt, WD } from './ticket.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), body = document.body;
const I = { plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 13 4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', dawn: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 9V4M9.5 6.500 12 4l2.500 2.500"/>', noon: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', dusk: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9.500 6.500 12 9l2.500-2.500"/>', night: '<path d="M19 14.500A7.500 7.500 0 1 1 10 4.500a6 6 0 0 0 9 10z"/>' };
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

// --- 狀態 ----------------------------------------------------------------
const KEY = 'lanyang-trip-v1', tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return isoDate(d); }, today = () => isoDate(new Date());
const trip = { picks: [], date: tomorrow(), days: 2, name: '', no: '' };
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (Array.isArray(o.picks)) trip.picks = o.picks.filter(spot); if (/^\d{4}-\d\d-\d\d$/.test(o.date) && o.date >= today()) trip.date = o.date; if ([1, 2, 3].includes(o.days)) trip.days = o.days; for (const k of ['name', 'no']) if (typeof o[k] === 'string') trip[k] = o[k].slice(0, 20); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(trip)); } catch {} };
let world = null, view = 'sea', at = 'toucheng', near = null, model = false, hour = 'noon', pins = [];
const has = id => trip.picks.includes(id), plan = () => schedule(trip.picks, trip.days, trip.date);
const dur = m => m < 60 ? `${m} 分鐘` : `${m / 60 % 1 ? (m / 60).toFixed(1) : m / 60} 小時`;
let sayT; const say = t => { const s = $('#say'); s.textContent = t; s.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => s.classList.remove('on'), 2600); };
function toggle(id) { const on = has(id); trip.picks = on ? trip.picks.filter(x => x !== id) : [...trip.picks, id]; trip.no = ''; save(); say(on ? `拿掉了${spot(id).name}` : `${spot(id).name}排進行程了`); paint(); }

// --- 路由 ----------------------------------------------------------------
function route(first) {
  const h = location.hash.slice(1); let v = 'sea'; near = null; model = false;
  if (h === 'map' || h === 'plan') v = h; else if (h.startsWith('st-') && station(h.slice(3))) { v = 'station'; at = h.slice(3); } else if (h.startsWith('sp-') && spot(h.slice(3))) { v = 'spot'; near = h.slice(3); at = spot(near).st; } else if (h === 'ticket') v = trip.no && trip.picks.length ? 'ticket' : 'plan';
  const changed = v !== view || first; view = v; body.dataset.view = v; body.classList.remove('clean'); $('#back').hidden = true;
  for (const s of document.querySelectorAll('main section')) { const on = s.id === 'v-' + v; s.hidden = !on; if (on && changed) { s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); } }
  if (v === 'plan' && trip.picks.length && !trip.picks.some(p => spot(p).st === at)) at = spot(trip.picks[0]).st;
  paint(); if (world) fly(); makePins(); paintReal();
  if (!first) { const e = $('#h-' + v); if (e) e.focus({ preventScroll: true }); }
}
const fly = now => { const n = { plan: 'form' }[view] || view; world.go(n, n === 'spot' ? near : at, now); };

// --- 畫面 ----------------------------------------------------------------
function paint() {
  const n = trip.picks.length; $('#tripLink').textContent = n ? `我的行程（${n}）` : '我的行程';
  $('#chips').innerHTML = STATIONS.map(s => { const k = spotsOf(s.id).filter(p => has(p.id)).length; return `<a href="#st-${s.id}"${s.id === at ? ' aria-current="true"' : ''}>${s.name}<small>${k ? `選了 ${k}` : `${spotsOf(s.id).length} 處`}</small></a>`; }).join('');
  const steps = [['sea', '出發'], ['map', '車站'], ['station', '景點'], ['plan', '行程'], ['ticket', '旅票']], cur = steps.findIndex(s => s[0] === (view === 'spot' ? 'station' : view));
  $('#line').innerHTML ||= '<ol></ol>'; const ol = $('#line ol'); if (!ol.querySelector('svg')) ol.innerHTML = '<svg viewBox="0 0 58 14" aria-hidden="true"><path d="M2 11V5q0-3 4-3h11v9zM19 2h17v9H19zM38 2h10q5 1 7 7v2H38z"/></svg>';
  ol.querySelectorAll('li').forEach(e => e.remove()); ol.insertAdjacentHTML('beforeend', steps.map(([k, t], i) => { const ok = k !== 'ticket' || (trip.no && n), c = i === cur ? ' aria-current="step"' : ''; return `<li>${ok ? `<a href="#${k === 'station' ? 'st-' + at : k}"${c}>${t}</a>` : `<span>${t}</span>`}</li>`; }).join('')); ol.querySelector('svg').style.setProperty('--p', cur);
  ({ map: paintMap, station: paintStation, spot: paintSpot, plan: paintPlan, ticket: paintTicket }[view] || (() => {}))();
  for (const p of pins) if (p.id) p.el.classList.toggle('on', view === 'map' ? p.id === at : has(p.id));
}
function paintMap() {
  $('#cards').innerHTML = STATIONS.map(s => `<button type="button" role="radio" aria-checked="${s.id === at}" tabindex="${s.id === at ? 0 : -1}" data-st="${s.id}"><b>${s.name}</b><small>${s.tag}</small></button>`).join('');
  const a = $('#alight'); a.href = '#st-' + at; a.textContent = `在${station(at).name}下車`;
}
const row = s => `<li class="${has(s.id) ? 'on' : ''}"><a href="#sp-${s.id}">${s.name}<small>${s.kind}，留 ${dur(s.min)}</small></a><button type="button" data-pick="${s.id}" aria-pressed="${has(s.id)}" aria-label="${has(s.id) ? '從行程拿掉' : '加入行程'}：${s.name}">${icon(has(s.id) ? 'check' : 'plus')}</button></li>`;
function paintStation() {
  const s = station(at), n = trip.picks.length, keep = $('#panel').scrollTop;
  $('#panel').innerHTML = `<div><h2 id="h-station" tabindex="-1">${s.name}</h2><p class="intro">${s.intro}</p><p class="eat"><b>吃什麼</b>　${s.eat}</p></div><ul class="spots">${spotsOf(at).map(row).join('')}</ul><div class="side"><div><b>${n ? `選了 ${n} 個地方` : '還沒選地方'}</b><p>${n ? '點名稱可以走近看。' : '按加號排進行程，點名稱走近看。'}</p></div><a class="btn" href="#plan">排行程</a></div>`; $('#panel').scrollTop = keep;
}
// 有實景照片的景點先看照片，可以切到 3D。照片蓋住時 3D 先暫停，省電。
function paintReal() {
  const p = view === 'spot' && !model && spot(near).photo, box = $('#real'), im = box.firstElementChild; if (world) world.pause(!!p); box.hidden = !p; if (!p) return;
  const u = `assets/photos/${p.src}`; if (im.dataset.src !== p.src) { im.dataset.src = p.src; im.alt = p.alt; im.sizes = '(max-aspect-ratio:4/5) 70vh, 100vw'; im.srcset = `${u}-1000.jpg 1000w, ${u}-1800.jpg 1800w`; im.src = `${u}-1800.jpg`; }
}
function paintSpot() {
  const s = spot(near), on = has(near);
  $('#spotText').innerHTML = `<h2 id="h-spot" tabindex="-1">${s.name}</h2><p>${s.text}</p><dl><dt>怎麼去</dt><dd>${s.how}</dd><dt>留多久</dt><dd>${dur(s.min)}${s.night ? '，傍晚以後來' : ''}</dd>${s.note ? `<dt>先知道</dt><dd>${s.note}</dd>` : ''}<dt>看實景</dt><dd><a href="${mapsUrl(s)}" target="_blank" rel="noopener">在 Google 地圖打開</a></dd></dl>${s.photo && !model ? `<p class="cap">照片：${s.photo.cap}</p>` : ''}<div class="acts"><button type="button" class="btn${on ? ' on' : ''}" data-pick="${s.id}" aria-pressed="${on}">${icon(on ? 'check' : 'plus')}${on ? '已在行程裡' : '加入行程'}</button>${s.photo ? `<button type="button" class="txt" id="swap">${model ? '看實景照片' : '看 3D 模型'}</button>` : ''}<a class="txt" href="#st-${s.st}">回到${station(s.st).name}</a></div>`;
}
function paintPlan() {
  const f = $('#form'), p = plan(), n = trip.picks.length, top = f.querySelector('.scroll')?.scrollTop || 0;
  if (!f.querySelector('.scroll')) f.innerHTML = `<div class="scroll"><h2 id="h-plan" tabindex="-1">排行程</h2><div class="fields"><div><label for="f-name">旅票上的名字</label><input type="text" id="f-name" maxlength="16" autocomplete="nickname" aria-describedby="e-name"><p class="err" id="e-name" hidden></p></div><div><label for="f-date">哪天出發</label><input type="date" id="f-date" aria-describedby="e-date"><p class="err" id="e-date" hidden></p></div><div class="seg" role="radiogroup" aria-label="玩幾天">${[1, 2, 3].map(d => `<label><input type="radio" name="days" id="f-d${d}" value="${d}">${['一日', '兩天', '三天'][d - 1]}</label>`).join('')}</div></div><div id="days"></div></div><div class="foot"></div>`;
  const nm = $('#f-name'), dt = $('#f-date'); if (document.activeElement !== nm) nm.value = trip.name; if (document.activeElement !== dt) dt.value = trip.date; dt.min = today(); $('#f-d' + trip.days).checked = true;
  $('#days').innerHTML = !n ? `<div class="empty"><p>還沒選地方。可以回到車站慢慢挑，或先拿一份建議行程來改。</p><button type="button" class="btn" id="suggest">幫我排${['一日', '兩天', '三天'][trip.days - 1]}</button></div>`
    : p.map((d, i) => `<div class="day"><h3>第 ${i + 1} 天　${d.date.getMonth() + 1} 月 ${d.date.getDate()} 日（${WD[d.date.getDay()]}）</h3>${d.warn.map(w => `<p class="warn">${w}</p>`).join('')}<ol>${d.rows.map(r => `<li class="${r.kind}"><time>${hhmm(r.t)}</time>${r.id ? `<span><a href="#sp-${r.id}">${r.text}</a><small>${dur(r.min)}</small></span><button type="button" data-pick="${r.id}" aria-label="拿掉${r.text}">${icon('x')}</button>` : `<span>${r.text}</span>`}</li>`).join('')}</ol></div>`).join('') + (p.length < trip.days ? `<p class="tiny">地方不夠分成 ${trip.days} 天，先排成 ${p.length} 天。多選幾個就會分開。</p>` : '') + '<p class="tiny">時間是估計值，沒有對時刻表。出發前請查台鐵時刻和各景點公告。</p>';
  f.querySelector('.foot').innerHTML = `<div><b>${n ? `${n} 個地方，${p.length} 天` : '空的行程'}</b><small>名字和行程只存在這台裝置</small></div><button type="button" class="btn" id="issue"${n ? '' : ' hidden'}>做成旅票</button>`; f.querySelector('.scroll').scrollTop = top;
}
function fieldErr(id, msg) { const i = $('#f-' + id), e = $('#e-' + id); i.setAttribute('aria-invalid', !!msg); e.hidden = !msg; e.textContent = msg || ''; if (msg) i.focus(); return !!msg; }
function issue() {
  const bad = !trip.date || trip.date < today(), noName = !trip.name.trim(); fieldErr('date', bad ? '選今天或之後的日期。' : ''); if (fieldErr('name', noName ? '填一個名字，要印在旅票上。' : '') || bad) return;
  trip.no ||= 'LY ' + String(Math.floor(Math.random() * 9e6 + 1e6)).replace(/(\d{3})(\d{4})/, '$1-$2'); save(); location.hash = 'ticket';
}
function paintTicket() {
  const p = plan(), a = station(p[0].spots[0].st), l = p.at(-1).spots.at(-1), b = station(l.st), d = p[0].date;
  $('#ticket').innerHTML = `<div class="tk"><div class="win"></div><div class="tb"><div class="top">蘭陽線旅票<span>${esc(trip.no)}</span></div><h2 id="h-ticket" tabindex="-1">${a === b ? a.name : `${a.name} → ${b.name}`}</h2><p>${fmt(d)}</p><p>${esc(trip.name)}，${p.length} 天</p><ol>${p.map((x, i) => `<li><b>第 ${i + 1} 天</b><span>${x.spots.map(s => s.name).join('、')}</span></li>`).join('')}</ol><p class="tiny">紀念用，不能搭車。</p></div><div class="stub"><svg viewBox="0 0 100 40" aria-hidden="true"><path d="M8 20C26 0 36 4 50 20s24 20 42 0"/></svg><div><b>${trip.picks.length}</b><span>個地方</span></div><time>${d.getMonth() + 1}/${d.getDate()} ${hhmm(p[0].start)}</time></div></div><div class="acts"><button type="button" class="btn" id="savePic">存成圖片</button><a class="txt" href="#plan">改行程</a><button type="button" class="txt" id="again">重新開始</button></div>`;
}
async function savePic(btn) {
  btn.disabled = true; btn.textContent = '製作中'; try {
    const ph = world ? world.photo() : await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = 'assets/fallback.jpg'; });
    const p = plan(), c = await drawTicket({ ...trip, start: hhmm(p[0].start) }, p, ph), blob = await new Promise(r => c.toBlob(r, 'image/png')), name = '蘭陽線旅票.png';
    let done = false; if (window.claude?.use) { const dl = await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 4000, null))]).catch(() => null); if (dl) try { await dl.save({ filename: name, data: blob }); done = true; } catch {} } else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); done = true; }
    if (done) say('旅票存好了'); else { const s = $('#saved'); s.innerHTML = `<p>長按或按右鍵就能存下這張圖。</p><img alt="蘭陽線旅票" src="${c.toDataURL('image/png')}"><div class="acts"><button type="button" class="btn" data-close>關閉</button></div>`; s.showModal(); }
  } catch { say('圖片沒有做成，再按一次試試。'); } btn.disabled = false; btn.textContent = '存成圖片';
}

// --- 標籤：跟著 3D 位置走 ---------------------------------------------------
function makePins() {
  const box = $('#pins'); box.textContent = ''; pins = [];
  if (!world || !['map', 'station'].includes(view)) return;
  const L = view === 'map' ? STATIONS.map(s => ({ id: s.id, t: s.name, s: `${spotsOf(s.id).length} 處`, p: [s.x, 5, s.z] })) : spotsOf(at).map(s => ({ id: s.id, t: s.name, p: [s.x, (s.y || 1) + { guishan: 11, taiping: 6, wufengqi: 9, museum: 5.5, jimmy: 5, factory: 5.6, dsstation: 4.5, winery: 5.5 }[s.id] || s.y + 3.8, s.z] }));
  for (const l of L) { const el = document.createElement('button'); el.type = 'button'; el.innerHTML = l.t + (l.s ? `<small>${l.s}</small>` : ''); el.tabIndex = -1; if (view === 'map' ? l.id === at : has(l.id)) el.className = 'on'; el.onclick = () => { if (view === 'map') { if (at === l.id) location.hash = 'st-' + l.id; else choose(l.id); } else location.hash = 'sp-' + l.id; }; box.append(el); pins.push({ ...l, el, w: el.offsetWidth, h: el.offsetHeight }); }
}
function movePins() {
  const placed = [], low = view === 'map' ? $('#h-map').getBoundingClientRect().top - 6 : innerHeight;
  for (const p of pins) { const q = world.screen(...p.p); if (!q) { p.el.style.visibility = 'hidden'; continue; } let x = q[0] - p.w / 2, y = q[1] - p.h - 22; const m = 8;
    for (let t = 0; t < 4; t++) { const c = placed.find(o => x < o[0] + o[2] + 4 && x + p.w + 4 > o[0] && y < o[1] + o[3] + 4 && y + p.h + 4 > o[1]); if (!c) break; y = c[1] - p.h - 5; }
    const out = x < -p.w || x > innerWidth || y < -40 || y + p.h > low; x = Math.max(m, Math.min(innerWidth - p.w - m, x)); y = Math.max(innerWidth < 800 ? 112 : 78, y); placed.push([x, y, p.w, p.h]); p.el.style.visibility = out ? 'hidden' : ''; p.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
}
function choose(id) { at = id; paint(); if (world) fly(); }

// --- 事件 ----------------------------------------------------------------
addEventListener('hashchange', () => route());
document.addEventListener('click', e => { const q = s => e.target.closest(s); let b;
  if (b = q('[data-pick]')) { const id = b.dataset.pick, v = view; toggle(id); if (v !== 'plan') document.querySelector(`main section:not([hidden]) [data-pick="${id}"]`)?.focus({ preventScroll: true }); else $('#h-plan').focus({ preventScroll: true }); }
  else if (b = q('[data-st]')) { choose(b.dataset.st); $(`[data-st="${at}"]`).focus(); }
  else if (q('#swap')) { model = !model; paintSpot(); paintReal(); $('#swap').focus(); }
  else if (q('#look')) { body.classList.add('clean'); $('#back').hidden = false; $('#back').focus(); say('拖曳可以轉動，滾輪或雙指可以拉近'); }
  else if (q('#back')) { body.classList.remove('clean'); $('#back').hidden = true; $('#look').focus(); }
  else if (q('#suggest')) { trip.picks = [...SUGGEST[trip.days]]; trip.no = ''; save(); at = spot(trip.picks[0]).st; paint(); if (world) fly(); $('#h-plan').focus({ preventScroll: true }); }
  else if (q('#issue')) issue(); else if (b = q('#savePic')) savePic(b);
  else if (q('#again')) { trip.picks = []; trip.no = ''; save(); location.hash = 'map'; }
  else if (q('#openInfo')) $('#info').showModal(); else if (q('[data-close]') || e.target.tagName === 'DIALOG') e.target.closest('dialog').close();
});
document.addEventListener('keydown', e => { const c = e.target.closest?.('[data-st]'); const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (c && d) { e.preventDefault(); const i = STATIONS.findIndex(s => s.id === c.dataset.st); choose(STATIONS[(i + d + 6) % 6].id); $(`[data-st="${at}"]`).focus(); }
  if (e.key === 'Escape' && body.classList.contains('clean')) $('#back').click(); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'f-name') { trip.name = t.value; if (t.value.trim()) fieldErr('name', ''); save(); } });
document.addEventListener('change', e => { const t = e.target; if (t.name === 'days') { trip.days = +t.value; save(); paint(); } else if (t.name === 'hour') setHour(t.value); else if (t.id === 'f-date' && t.value) { if (t.value < today()) { fieldErr('date', '選今天或之後的日期。'); return; } trip.date = t.value; fieldErr('date', ''); save(); paint(); } });
function setHour(h) { hour = h; body.dataset.hour = h; if (world) world.setHour(h); }

// --- 開場 ----------------------------------------------------------------
$('#hours').insertAdjacentHTML('beforeend', HOURS.map(h => `<label><input type="radio" name="hour" value="${h.id}"${h.id === hour ? ' checked' : ''}><span>${h.name}<small>${h.line}</small></span>${icon(h.id)}<b>${h.time}</b></label>`).join(''));
$('#info').innerHTML = `<div class="top"><h2 id="h-info">旅遊資訊</h2><button type="button" class="x" data-close aria-label="關閉">${icon('x')}</button></div>${INFO.map(s => `<h3>${s.h}</h3><dl>${s.p.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`).join('')}<h3>每一站吃什麼</h3><dl>${STATIONS.map(s => `<dt>${s.name}</dt><dd>${s.eat}</dd>`).join('')}</dl><p class="tiny">開放時間、票價和路況會變，出發前請看各景點官方公告。地圖和模型經過簡化，不能拿來導航。</p>`;
route(true);
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, bar = v => $('#bar').style.transform = `scaleX(${v})`;
const open = () => { $('#load').classList.add('open'); setTimeout(() => $('#load').remove(), reduce ? 0 : 1400); };
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('700 40px "Chiron GoRound TC"', '頭城礁溪宜蘭羅東冬山蘇澳'), document.fonts.load('600 40px "Barlow Semi Condensed"')]), new Promise(r => setTimeout(r, 2500))]);
    const { createWorld } = await import('./world.js'); const q = new URLSearchParams(location.search);
    world = await createWorld($('#scene'), { onProgress: bar, lite: matchMedia('(pointer:coarse)').matches || q.has('lite'), still: reduce });
    world.onFrame = movePins; world.onPick = id => { if (view === 'station' || view === 'spot') location.hash = 'sp-' + id; }; if (!q.has('hold')) world.start(); window.__world = world;
    if (view !== 'sea') fly(true); makePins(); paintReal(); if (hour !== 'noon') world.setHour(hour);
    $('#scene').addEventListener('webglcontextlost', e => { e.preventDefault(); world.pause(true); world = null; pins = []; $('#pins').textContent = ''; body.classList.add('no3d'); });
  } catch (e) { console.warn('3D 無法啟動，改用圖片', e); world = null; body.classList.add('no3d'); bar(1); }
  setTimeout(open, reduce ? 0 : 450);
})();

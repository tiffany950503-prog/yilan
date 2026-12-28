// 行程計算：純函式，不碰 DOM。
import { STATIONS, spot, station } from './data.js';
const order = id => STATIONS.findIndex(s => s.id === id), up5 = m => Math.ceil(m / 5) * 5;
export const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const ride = (a, b) => { const [i, j] = [order(a), order(b)].sort((x, y) => x - y); let t = 0; for (let k = i + 1; k <= j; k++) t += STATIONS[k].rail; return t; };
export const SUGGEST = { 1: ['museum', 'tangwei', 'ldnight'], 2: ['museum', 'oldst', 'tangwei', 'jimmy', 'forest', 'ldnight'], 3: ['museum', 'oldst', 'wufengqi', 'tangwei', 'jimmy', 'forest', 'ldnight', 'dsriver', 'cold', 'nanfangao'] };
export const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayOf = (s, i) => { const d = parseDate(s); d.setDate(d.getDate() + i); return d; };

export function schedule(ids, days, date) {
  const list = ids.map(spot).filter(Boolean).sort((a, b) => order(a.st) - order(b.st) || a.go - b.go || a.min - b.min), n = list.length;
  if (!n) return [];
  const D = Math.min(days, n), memo = {}, cost = (i, j) => { const a = arrange(list.slice(i, j)); return a.reduce((t, s, k) => t + s.min + s.go + (k ? ride(a[k - 1].st, s.st) : 0), 0) ** 2; }; // 平方和最小 = 每天份量最平均
  // 沿著鐵路順序切成 D 天
  const cut = (i, d) => memo[i + ',' + d] ||= (() => { if (d === 1) return [cost(i, n), [n]]; let best = [Infinity]; for (let j = i + 1; j <= n - d + 1; j++) { const r = cut(j, d - 1), m = cost(i, j) + r[0]; if (m < best[0]) best = [m, [j, ...r[1]]]; } return best; })();
  let i = 0; return cut(0, D)[1].map((j, k) => { const g = simulate(arrange(list.slice(i, j))); i = j; const when = dayOf(date, k); return { ...g, date: when, warn: warnings(g.spots, when, g) }; });
}
const arrange = a => [...a.filter(s => !s.night), ...a.filter(s => s.night)];
function simulate(spots) {
  const rows = []; let t = spots.some(s => s.id === 'taiping') ? 450 : 540, at = null, prev = null, ate = false; const start = t;
  for (const s of spots) {
    if (!at) rows.push({ t, kind: 'train', text: `從${station(s.st).name}站出發` });
    else if (at !== s.st) { t += prev.go + 10; rows.push({ t: t = up5(t), kind: 'train', text: `火車 ${station(at).name} → ${station(s.st).name}，約 ${ride(at, s.st)} 分鐘` }); t += ride(at, s.st); prev = null; }
    at = s.st; t = up5(t + (prev ? Math.max(8, (prev.go + s.go) / 2) : s.go));
    if (!ate && t >= 680 && t < 870) { rows.push({ t, kind: 'eat', text: `午餐：${station(at).eat.split('、').slice(0, 2).join('、')}` }); t += 60; ate = true; }
    if (s.night && t < 1050) { if (t < 1005) rows.push({ t, kind: 'free', text: '自由時間，等夜市開攤' }); t = 1050; }
    rows.push({ t, kind: 'spot', id: s.id, text: s.name, min: s.min }); const t0 = t; t += s.min; if (!ate && (t0 < 680 && t >= 780)) ate = true; prev = s;
  }
  return { rows, spots, start, end: up5(t + (prev ? prev.go : 0)) };
}
// 除夕的國曆日期（2027 到 2036 年），到期前要再補
const EVES = ['2027-02-05', '2028-01-25', '2029-02-12', '2030-02-02', '2031-01-22', '2032-02-10', '2033-01-30', '2034-02-18', '2035-02-07', '2036-01-27'];
function warnings(spots, d, g) {
  const w = [], has = id => spots.some(s => s.id === id), m = d.getMonth() + 1, wd = d.getDay(), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const eve = EVES.includes(isoDate(d)), beforeEve = EVES.includes(isoDate(next));
  if (has('guishan') && (m === 12 || m < 3)) w.push('龜山島 12 月到 2 月不開放登島，這天改成在外澳海邊看牠。');
  else if (has('guishan') && wd === 3) w.push('龜山島週三只開放學術團體登島，換一天比較好。');
  if (has('museum') && (eve || beforeEve)) w.push(`蘭陽博物館${eve ? '除夕' : '除夕前一日'}休館，換一天比較好。`);
  else if (has('museum') && wd === 3) w.push('蘭陽博物館週三休館，遇國定假日才開。先確認這天是不是國定假日，不是就換一天。');
  if (has('memorial') && eve) w.push('宜蘭設治紀念館除夕休館，換一天比較好。');
  else if (has('memorial') && wd === 1) w.push('宜蘭設治紀念館週一休館，換一天比較好。');
  else if (has('memorial') && next.getDate() === 1) w.push('宜蘭設治紀念館每月最後一天休館，換一天比較好。');
  if (has('taiping') && spots.length > 1) w.push('太平山來回要一整天，建議單獨排一天。');
  if (g.end > 1320) w.push('這天太滿了，拿掉一個地方，或多留一天。');
  return w;
}

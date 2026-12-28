// 把旅票畫成可以存下來的 PNG。
import { spot, station } from './data.js';
const HEAD = '"Chiron GoRound TC","Noto Sans TC",sans-serif', NUM = '"Barlow Semi Condensed","Chiron GoRound TC",sans-serif';
export const WD = '日一二三四五六';
export const fmt = d => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日（${WD[d.getDay()]}）`;
export async function drawTicket(t, plan, photo) {
  try { await Promise.all(['700 40px "Chiron GoRound TC"', '400 40px "Chiron GoRound TC"', '600 40px "Barlow Semi Condensed"'].map(f => document.fonts.load(f, '蘭陽線' + t.name))); } catch {}
  const rows = plan.map(d => d.spots.map(s => s.name).join('、')), c = document.createElement('canvas'), x = c.getContext('2d'), W = 1800, stub = 330, px = 60, pw = 620, tx = px + pw + 60, tw = W - stub - tx - 50;
  const wrap = (s, font, w) => { x.font = font; const o = ['']; for (const ch of s) { if (x.measureText(o[o.length - 1] + ch).width > w) o.push(''); o[o.length - 1] += ch; } return o; };
  const lines = rows.map(r => wrap(r, `400 32px ${HEAD}`, tw - 130)), body = lines.reduce((a, l) => a + l.length * 46 + 16, 0), H = Math.max(840, 470 + body + 110);
  c.width = W; c.height = H; x.fillStyle = '#f8f7f1'; x.fillRect(0, 0, W, H);
  x.save(); x.beginPath(); x.roundRect(px, px, pw, H - px * 2, 40); x.clip(); const s = Math.max(pw / photo.width, (H - px * 2) / photo.height); x.drawImage(photo, px + (pw - photo.width * s) / 2, px + (H - px * 2 - photo.height * s) / 2, photo.width * s, photo.height * s); x.restore();
  const ink = '#0f2c38'; x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.font = `700 46px ${HEAD}`; x.fillText('蘭陽線旅票', tx, 112); x.font = `500 30px ${NUM}`; x.textAlign = 'right'; x.fillText(t.no, tx + tw, 110); x.textAlign = 'left'; x.fillRect(tx, 140, tw, 3);
  const a = station(plan[0].spots[0].st), last = plan[plan.length - 1].spots, b = station(last[last.length - 1].st); x.font = `700 84px ${HEAD}`; x.fillText(a === b ? a.name : `${a.name} → ${b.name}`, tx, 256);
  x.font = `500 34px ${HEAD}`; x.fillText(fmt(plan[0].date), tx, 322); x.fillText(`${t.name}，${plan.length} 天`, tx, 372); x.globalAlpha = .25; x.fillRect(tx, 404, tw, 2); x.globalAlpha = 1;
  let y = 460; lines.forEach((l, i) => { x.font = `700 32px ${HEAD}`; x.fillText(`第 ${i + 1} 天`, tx, y); x.font = `400 32px ${HEAD}`; l.forEach((q, j) => x.fillText(q, tx + 130, y + j * 46)); y += l.length * 46 + 16; });
  x.globalAlpha = .7; x.font = `400 24px ${HEAD}`; x.fillText('紀念用，不能搭車。時間為估計，出發前請查官方公告。', tx, H - 62); x.globalAlpha = 1;
  const sx = W - stub; x.setLineDash([4, 12]); x.lineWidth = 4; x.strokeStyle = '#8b979a'; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx, H); x.stroke(); x.setLineDash([]); x.textAlign = 'center'; const m = sx + stub / 2;
  wave(x, m, 130); x.fillStyle = ink; x.font = `700 170px ${NUM}`; x.fillText(String(plan.reduce((q, d) => q + d.spots.length, 0)), m, H / 2 + 10); x.font = `700 40px ${HEAD}`; x.fillText('個地方', m, H / 2 + 72); x.font = `500 36px ${NUM}`; x.fillText(`${plan[0].date.getMonth() + 1}/${plan[0].date.getDate()}  ${t.start || '09:00'}`, m, H - 80);
  x.globalCompositeOperation = 'destination-out'; for (const q of [0, H]) { x.beginPath(); x.arc(sx, q, 24, 0, 7); x.fill(); }
  return c;
}
function wave(x, m, y) { x.strokeStyle = '#ff8a1f'; x.lineWidth = 20; x.lineCap = 'round'; x.beginPath(); x.moveTo(m - 85, y); x.bezierCurveTo(m - 45, y - 48, m - 25, y - 38, m, y); x.bezierCurveTo(m + 25, y + 38, m + 45, y + 48, m + 85, y); x.stroke(); }

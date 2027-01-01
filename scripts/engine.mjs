// Moteur du style « métaphore en motion design » — 1080x1920, déterministe : image = f(temps).
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#0a0a0b', white: '#fdfdff', mint: '#f1f6f1', lilac: '#fdf8fc', fog: '#f9f9f9',
  deep: '#1d005c', violet: '#371aa6', accent: '#3301a0', soft: '#f0eefb',
  hero: '#3a383b', crowd: ['#9e9bac', '#bcb8c9', '#6c6b72', '#8d8a99'],
  wallTop: '#f4f3ef', wallLow: '#f2eeeb', plinth: '#dcd3ca', floor: '#e7ded9', glow: '#fff3d6',
  dustWall: '#e5dbda', dustFloor: '#d7d1c5',
  planFloor: '#f2e8e6', planWall: '#3b393c', vip: '#f9e9d0',
};

// ---------- polices ----------
export function loadFonts(dir) {
  const r = (f, n) => { if (!GlobalFonts.registerFromPath(path.join(dir, f), n)) throw new Error('police introuvable : ' + f); };
  r('inter-tight-latin-700-normal.woff2', 'Grot'); r('inter-tight-latin-500-normal.woff2', 'GrotM');
  r('playfair-display-latin-900-italic.woff2', 'Didone');
}
const setFont = (x, f, s) => { x.font = `${s}px ${f === 'serif' ? 'Didone' : f === 'medium' ? 'GrotM' : 'Grot'}`; x.letterSpacing = `${f === 'serif' ? -s * .022 : -s * .014}px`; };
const wid = (x, s) => x.measureText(s).width;

// ---------- maths ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const E = {
  lin: p => p, in: p => p * p * p, out: p => 1 - (1 - p) ** 3,
  outX: p => p >= 1 ? 1 : 1 - 2 ** (-10 * p), inOut: p => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2,
  back: p => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2,
};
/** progression 0..1 entre t0 et t0+d */
export const pr = (t, t0, d, e = E.out) => e(clamp((t - t0) / d));
/** images clés : [[temps, valeur, easing?], ...] */
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb, e = E.inOut] = keys[i];
    return lerp(va, vb, e((t - a) / (b - a || 1e-6)));
  }
  return keys.at(-1)[1];
}
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- timeline ----------
export const norm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]/g, '');
export const tokens = s => s.trim().replace(/\s+([?!:;»%€])/g, '\u00a0$1').replace(/«\s+/g, '«\u00a0').split(/[ \n\t]+/).filter(Boolean);
/** durées estimées quand il n'y a pas encore de voix */
export function estimate(all, wps = 3.6) {
  let t = .05; return all.map(w => {
    const n = Math.max(1, norm(w).length), d = (.12 + n * .036) * (3.6 / wps), s = t;
    t += d + (/[.?!…]$/.test(w) ? .28 : /[,:;]$/.test(w) ? .13 : 0); return { w, s, e: s + d };
  });
}
export function buildTimeline(video, words, wps) {
  const per = video.scenes.map(s => tokens(s.say || '')), all = per.flat();
  const T = words || estimate(all, wps);
  if (T.length !== all.length) throw new Error(`words.json contient ${T.length} mots, le script ${all.length}. Repasser par timing.mjs.`);
  let i = 0; const sc = video.scenes.map((s, n) => { const ws = per[n].map(w => ({ w, s: T[i].s, e: T[i++].e })); return { ...s, ws }; });
  sc.forEach((s, n) => { s.t0 = n === 0 ? 0 : (s.ws[0] ? s.ws[0].s - (s.pre ?? .034) : sc[n - 1].tEnd); s.tEnd = (s.ws.at(-1)?.e ?? s.t0) + (s.hold ?? 0); });
  sc.forEach((s, n) => { s.t1 = n + 1 < sc.length ? sc[n + 1].t0 : s.tEnd + (video.tail ?? .5); s.ws = s.ws.map(w => ({ w: w.w, s: w.s - s.t0, e: w.e - s.t0 })); });
  return { scenes: sc, dur: sc.at(-1).t1 };
}
export function makeK(ctx, sc, t, env) {
  const k = { x: ctx, t, d: sc.t1 - sc.t0, p: clamp(t / (sc.t1 - sc.t0)), ws: sc.ws, pal: env.pal, assets: env.assets, g: sc.t0 + t };
  /** index du premier mot d'une expression, cherchée après l'index `from` */
  k.idx = (phrase, from = 0) => {
    const q = tokens(phrase).map(norm).filter(Boolean);
    for (let i = from; i <= sc.ws.length - q.length; i++) if (q.every((w, j) => norm(sc.ws[i + j].w) === w)) return i;
    throw new Error(`Scène « ${sc.id} » : « ${phrase} » absent du texte dit (say).`);
  };
  /** instant (s, local à la scène) où une expression est prononcée */
  k.at = (phrase, from = 0) => typeof phrase === 'number' ? phrase : sc.ws[k.idx(phrase, from)].s;
  return k;
}

// ---------- texte ----------
const clean = w => w.replace(/[,;:]$/, '').replace(/([^.])\.$/, '$1');
function popWord(x, s, px, py, size, age) {           // apparition sèche : 2-3 images, jamais de fondu long
  if (age < 0) return; const p = clamp(age / .085), z = lerp(.84, 1, E.out(p));
  if (z >= .999) return x.fillText(s, px, py);
  const w = wid(x, s); x.save(); x.translate(px + w / 2, py - size * .32); x.scale(z, z); x.fillText(s, -w / 2, size * .32); x.restore();
}
/** Bloc typographique mixte. rows : [{txt, f:'sans'|'serif', size | w, align, dx, dy, color}]. Mots synchronisés sur la voix. */
export function lockup(k, rows, { cx = W / 2, y = 800, color = k.pal.ink, from = 0, until = Infinity, tight = 1, lead = 0 } = {}) {
  const x = k.x; let cur = typeof from === 'string' ? k.idx(from) : from; if (k.t >= (typeof until === 'string' ? k.at(until) : until)) return;
  const L = rows.map(r => { let s = r.size || 100; setFont(x, r.f, s); if (r.w) { s = s * r.w / wid(x, r.txt); setFont(x, r.f, s); } return { ...r, s, tw: wid(x, r.txt) }; });
  const bw = Math.max(...L.map(l => l.tw)); let by = y; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  L.forEach((l, i) => {
    if (i) by += (l.f === 'serif' ? l.s * .82 : l.s * .92 + (L[i - 1].f === 'serif' ? L[i - 1].s * .06 : 0)) * tight;
    setFont(x, l.f, l.s); x.fillStyle = l.color || color;
    let px = cx - bw / 2 + (l.align === 'r' ? bw - l.tw : l.align === 'c' ? (bw - l.tw) / 2 : 0) + (l.dx || 0);
    const sp = wid(x, 'a a') - wid(x, 'aa');
    for (const w of tokens(l.txt)) { if (norm(w)) { cur = k.idx(w, cur); popWord(x, w, px, by + (l.dy || 0), l.s, k.t + lead - k.ws[cur].s); cur++; } px += wid(x, w) + sp; }
  });
}
/** découpe équilibrée : pas de mot seul en fin de phrase, pas de coupe après un petit mot (le, de, une...) */
function split(w, max) {
  const n = w.length, best = Array(n + 1).fill(1e9), cut = Array(n + 1).fill(0); best[0] = 0;
  for (let j = 1; j <= n; j++) for (let i = 0; i < j; i++) { const l = w.slice(i, j).join(' ').length; if (l > max && j - i > 1) continue; const c = best[i] + 40 + (max - l) ** 2 / 9 + (j < n && norm(w[j - 1]).length <= 3 ? 45 : 0) + (j - i === 1 && n > 1 && l < 8 ? 40 : 0); if (c < best[j]) { best[j] = c; cut[j] = i; } }
  const o = []; for (let j = n; j > 0; j = cut[j]) o.unshift([cut[j], j]); return o;
}
/** Sous-titre de narration : groupes de 2 à 4 mots, mise en page fixe, mots révélés au fil de la voix. */
export function caption(k, { y = 340, cx = W / 2, size = 56, color = k.pal.ink, max = 21, from, to } = {}) {
  const x = k.x, a = from ? k.idx(from) : 0, b = to ? k.idx(to, a) : k.ws.length, G = []; let g = [];
  for (let i = a; i < b; i++) { g.push(i); if (/[.,?!…:;]$/.test(k.ws[i].w) || i === b - 1) { G.push(...split(g.map(j => k.ws[j].w), max).map(([p, q]) => g.slice(p, q))); g = []; } }
  const n = G.findLastIndex(q => k.ws[q[0]].s <= k.t + 1e-6); if (n < 0) return; if (to && k.t >= k.ws[b]?.s) return;
  const ws = G[n].map(i => clean(k.ws[i].w)); let s = size; setFont(x, 'sans', s);
  const full = wid(x, ws.join(' ')); if (full > 880) { s *= 880 / full; setFont(x, 'sans', s); }
  const sp = wid(x, 'a a') - wid(x, 'aa'); let px = cx - wid(x, ws.join(' ')) / 2; x.fillStyle = color; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  ws.forEach((w, j) => { popWord(x, w, px, y, s, k.t - k.ws[G[n][j]].s); px += wid(x, w) + sp; });
}
/** Carton plein écran : un mot (ou `per` mots) à la fois, centré. */
export function flash(k, { bg = k.pal.mint, color = k.pal.ink, size = 150, per = 1, y = H / 2, from = 0, to = k.ws.length } = {}) {
  const x = k.x; fill(k, bg); let i = k.ws.findLastIndex(w => w.s <= k.t + 1e-6); if (i < from || i >= to) return; const a = from + Math.floor((i - from) / per) * per;
  const g = k.ws.slice(a, Math.min(a + per, to)); let s = size; setFont(x, 'sans', s); const txt = g.map(w => w.w.replace(/,$/, '')); const full = wid(x, txt.join(' ')); if (full > 900) { s *= 900 / full; setFont(x, 'sans', s); }
  const sp = wid(x, 'a a') - wid(x, 'aa'); let px = W / 2 - wid(x, txt.join(' ')) / 2; x.fillStyle = color; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  txt.forEach((w, j) => { popWord(x, w, px, y + s * .3, s, k.t - g[j].s); px += wid(x, w) + sp; });
}

// ---------- fonds, caméra ----------
export const fill = (k, c) => { k.x.fillStyle = c; k.x.fillRect(-W * 4, -H * 4, W * 9, H * 9); };
export function cam(k, { x = W / 2, y = H / 2, z = 1, rot = 0 }, fn) { const c = k.x; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.rotate(rot); c.translate(-x, -y); fn(); c.restore(); }
/** zoom sur place : le point (x,y) reste fixe à l'écran */
export const push = (k, z, fn, { x = W / 2, y = 1500 } = {}) => { const c = k.x; c.save(); c.translate(x, y); c.scale(z, z); c.translate(-x, -y); fn(); c.restore(); };
export function studio(k, { dark = 0 } = {}) {          // cyclo blanc du présentateur ; dark:1 = lumières coupées, violet
  const x = k.x; let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f1f3f2'); g.addColorStop(.72, '#eff3ef'); g.addColorStop(.84, '#fbfcfb'); g.addColorStop(1, '#f2f4f4'); x.fillStyle = g; x.fillRect(-W, -H, W * 3, H * 3);
  if (dark) { x.save(); x.globalAlpha = dark; g = x.createRadialGradient(W * .7, H * .42, 80, W / 2, H / 2, 1300); g.addColorStop(0, '#2f1470'); g.addColorStop(1, '#1f0a4c'); x.fillStyle = g; x.fillRect(-W, -H, W * 3, H * 3); x.restore(); }
}
export function room(k, { floor = 1290, lamp = { x: W / 2, y: 620, r: 520 }, dusty = 0 } = {}) {   // mur + plinthe + sol + halo de lampe
  const x = k.x, p = k.pal; let g = x.createLinearGradient(0, floor - 1300, 0, floor); g.addColorStop(0, dusty ? p.dustWall : p.wallTop); g.addColorStop(1, dusty ? '#e0d6d2' : p.wallLow);
  x.fillStyle = g; x.fillRect(-W * 5, -H * 4, W * 11, H * 4 + floor);
  if (lamp && !dusty) { g = x.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, lamp.r); g.addColorStop(0, 'rgba(255,240,204,.95)'); g.addColorStop(.45, 'rgba(255,243,220,.55)'); g.addColorStop(1, 'rgba(255,246,232,0)'); x.fillStyle = g; x.fillRect(lamp.x - lamp.r, lamp.y - lamp.r, lamp.r * 2, lamp.r * 2); }
  g = x.createLinearGradient(0, floor, 0, floor + 760); g.addColorStop(0, dusty ? p.dustFloor : p.floor); g.addColorStop(1, dusty ? '#d8cfbf' : '#e4dcd3'); x.fillStyle = g; x.fillRect(-W * 5, floor, W * 11, H * 4);
  x.fillStyle = dusty ? '#cfc4b8' : p.plinth; x.fillRect(-W * 5, floor - 12, W * 11, 24);
  if (dusty) for (const [cx, cy, s] of [[0, floor - 960, 1], [W, floor - 960, -1]]) web(x, cx, cy, 230, s);
}
function web(x, cx, cy, r, s) { x.save(); x.translate(cx, cy); x.scale(s, 1); x.strokeStyle = 'rgba(90,80,80,.32)'; x.lineWidth = 2; const n = 6; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); } for (let q = 1; q <= 5; q++) { x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2, R = r * q / 5.4; if (!i) x.moveTo(R, 0); else { const m = a - Math.PI / 4 / n; x.quadraticCurveTo(Math.cos(m) * R * .86, Math.sin(m) * R * .86, Math.cos(a) * R, Math.sin(a) * R); } } x.stroke(); } x.restore(); }

// ---------- personnages-boules ----------
/** y = contact au sol. h = hauteur du saut. ring = personnage « arbitre » (blanc cerclé). blur = flou d'avant-plan. */
export function ball(k, { x: bx, y, r, h = 0, sx = 1, sy = 1, color = k.pal.hero, ring = false, blur = 0, shadow = true, a = 1 }) {
  const x = k.x; x.save(); x.globalAlpha *= a;
  if (shadow) { const q = clamp(1 - h / (r * 7), .25, 1), rx = r * .95 * sx * q, g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(58,48,62,${.42 * q})`); g.addColorStop(.6, `rgba(58,48,62,${.26 * q})`); g.addColorStop(1, 'rgba(58,48,62,0)'); x.save(); x.translate(bx, y + r * .05); x.scale(rx, r * .17); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
  x.translate(bx, y - h - r * sy); x.scale(sx, sy);
  if (blur) { const R = r + blur, g = x.createRadialGradient(0, 0, Math.max(0, r - blur), 0, 0, R); const c = color; g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); }
  else if (ring) { const lw = r * .17; x.fillStyle = '#fff'; x.strokeStyle = k.pal.accent; x.lineWidth = lw; x.beginPath(); x.arc(0, 0, r - lw / 2, 0, 7); x.fill(); x.stroke(); }
  else { x.fillStyle = color; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }
  x.restore();
}
/** saut avec anticipation, étirement et écrasement ; à étaler dans ball({...jump(t,t0)}) */
export function jump(t, t0, { h = 170, d = .46 } = {}) {
  const q = t - t0; if (q < 0) return { h: 0, sx: 1, sy: 1 };
  if (q < .1) { const s = Math.sin(q / .1 * Math.PI) * .16; return { h: 0, sx: 1 + s, sy: 1 - s }; }
  const p = (q - .1) / d; if (p < 1) { const v = Math.abs(1 - 2 * p); return { h: h * 4 * p * (1 - p), sx: 1 - .13 * v, sy: 1 + .17 * v }; }
  const u = q - .1 - d, s = .3 * Math.exp(-u * 11) * Math.cos(u * 26); return { h: 0, sx: 1 + s, sy: 1 - s };
}
/** chute depuis le haut puis écrasement élastique */
export function drop(t, t0, { from = 1500, d = .34 } = {}) {
  const q = t - t0; if (q < 0) return { h: from * 1.4, sx: 1, sy: 1 }; const p = q / d; if (p < 1) return { h: from * (1 - p * p), sx: .9, sy: 1.14 };
  const u = q - d, s = .26 * Math.exp(-u * 10) * Math.cos(u * 25); return { h: 0, sx: 1 + s, sy: 1 - s };
}
/** foule en profondeur ; arrive des deux côtés à partir de t0 ; hop = instants où elle sautille */
export function crowd(k, { x: cx = W / 2, y = 1500, n = 12, w = 760, depth = 170, r = 92, seed = 3, t0 = -9, out = Infinity, hop = [] }) {
  const R = rng(seed), P = []; for (let i = 0; i < n; i++) { const f = i / Math.max(1, n - 1); P.push({ x: cx + ((i * .618 + R() * .16) % 1 - .5) * w, y: y - (1 - f) * depth, r: r * lerp(.62, 1, f) * lerp(.9, 1.08, R()), c: k.pal.crowd[Math.floor(R() * 4)], q: R(), s: R() < .5 ? -1 : 1 }); }
  for (const b of P) {
    const a = pr(k.t, t0 + b.q * .35, .55, E.outX), o = pr(k.t, out + b.q * .25, .5, E.in), side = b.x < cx ? -1 : 1; let j = { h: 0, sx: 1, sy: 1 };
    for (const q of hop) if (k.t >= q + b.q * .25) j = jump(k.t, q + b.q * .25, { h: 60 + b.q * 50, d: .32 });
    const px = b.x + side * (1 - a) * 1100 + side * o * 1100; if (px < -300 || px > W + 300) continue; ball(k, { x: px, y: b.y + Math.sin(k.g * 2 + b.q * 9) * 2, r: b.r, color: b.c, ...j });
  }
}
export function heart(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .8, cy - s * 1.05, cx, cy - s * .35); x.bezierCurveTo(cx + s * .8, cy - s * 1.05, cx + s * 1.5, cy - s * .1, cx, cy + s * .9); x.fill(); }
export function hearts(k, { x: cx = W / 2, y = 1330, w = 620, n = 16, t0 = 0, dur = 1.6, size = 26, seed = 5, rise = 190 }) {
  const R = rng(seed), x = k.x; for (let i = 0; i < n; i++) { const a = R(), b = R(), c = R(), q = k.t - t0 - a * dur; if (q < 0 || q > 1) continue; x.save(); x.globalAlpha *= clamp((1 - q) * 2) * lerp(.55, 1, c); x.fillStyle = k.pal.accent; heart(x, cx + (b - .5) * w + Math.sin(q * 5 + c * 6) * 9, y - E.out(q) * rise * lerp(.6, 1, c), size * lerp(.7, 1.1, c) * E.back(clamp(q / .16))); x.restore(); }
}

// ---------- présentateur ----------
/** Dessiner le lockup AVANT le présentateur : le texte passe derrière lui. x = centre, y = pieds, h = hauteur. */
export function presenter(k, { x: px = W / 2, y = 1800, h = 840, dark = 0, aberr = 0, pose = 'idle', nod = [] } = {}) {
  const x = k.x, P = k.assets.presenter; let img = null;
  if (P) { const seq = P[pose] || P.idle; img = seq[Math.floor(k.g * (P.fps || 30)) % seq.length]; }
  const drawTo = c => { if (img) { const w = img.width * h / img.height; c.drawImage(img, px - w / 2, y - h, w, h); } else seated({ ...k, x: c }, px, y, h, nod, pose); };
  if (!dark && !aberr) { floorShade(x, px, y, h); return drawTo(x); }
  const m = x.getTransform(), o = createCanvas(W, H), c = o.getContext('2d'); c.setTransform(m); drawTo(c); c.setTransform(1, 0, 0, 1, 0, 0);
  const tint = (col, al) => { const q = createCanvas(W, H), z = q.getContext('2d'); z.drawImage(o, 0, 0); z.globalCompositeOperation = 'source-atop'; z.globalAlpha = al; z.fillStyle = col; z.fillRect(0, 0, W, H); return q; };
  if (!dark) floorShade(x, px, y, h);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  if (aberr) { x.globalAlpha = .8; x.drawImage(tint('#1ea0ff', 1), -aberr, 0); x.drawImage(tint('#ff6a3a', 1), aberr * .7, 0); x.globalAlpha = 1; }
  x.drawImage(o, 0, 0); if (dark) { x.globalAlpha = dark; x.drawImage(tint('#12052f', .84), 0, 0); } x.restore();
}
function floorShade(x, px, y, h) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(60,64,72,.22)'); g.addColorStop(1, 'rgba(60,64,72,0)'); x.save(); x.translate(px, y - h * .03); x.scale(h * .46, h * .07); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
/** Présentateur de repli, dessiné : silhouette assise, tête pixelisée. pose : 'idle' | 'point' | 'open' ; transitions douces via k. */
const LOOK = { top: ['#2c2b31', '#121216'], leg: ['#39415f', '#1c2137'], skin: '#d9a98a', hair: '#3a2a22', shoe: '#0e0e11' };
function seated(k, px, y, h, nod, pose) {
  const x = k.x, u = h / 1000, L = { ...LOOK, ...(k.pal.look || {}) }; x.save(); x.translate(px, y); x.scale(u, u); x.lineCap = x.lineJoin = 'round';
  const lin = (y0, y1, c) => { const g = x.createLinearGradient(-60, y0, 60, y1); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); return g; };
  const limb = (pts, w0, w1, c) => { x.fillStyle = c; const n = 22, P = []; for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t, [a, b, d] = pts; P.push([m * m * a[0] + 2 * m * t * b[0] + t * t * d[0], m * m * a[1] + 2 * m * t * b[1] + t * t * d[1], lerp(w0, w1, t) / 2]); } x.beginPath(); for (const [a, b, r] of P) { x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); } x.fill(); for (let i = 0; i < n; i++) { const [a, b, r] = P[i], [c2, d, q] = P[i + 1], an = Math.atan2(d - b, c2 - a) + Math.PI / 2, C = Math.cos(an), S = Math.sin(an); x.beginPath(); x.moveTo(a + C * r, b + S * r); x.lineTo(c2 + C * q, d + S * q); x.lineTo(c2 - C * q, d - S * q); x.lineTo(a - C * r, b - S * r); x.fill(); } };
  const chrome = (p, w) => { for (const [c, lw] of [['#767d86', w], ['#dfe4e8', w * .55], ['#fff', w * .16]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(...p[0]); x.bezierCurveTo(...p[1], ...p[2], ...p[3]); x.stroke(); } };
  const br = Math.sin(k.g * 1.9) * 3;                                   // respiration
  // fauteuil
  chrome([[-300, -470], [-330, -260], [-250, -120], [-330, -30]], 17); chrome([[300, -470], [330, -260], [250, -120], [330, -30]], 17); chrome([[-262, -150], [-90, -205], [90, -205], [262, -150]], 13);
  x.fillStyle = lin(-690, -330, ['#3a3a41', '#121215']); x.beginPath(); x.roundRect(-235, -690, 470, 370, 62); x.fill(); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 4; for (const a of [-120, 0, 120]) { x.beginPath(); x.moveTo(a, -680); x.lineTo(a, -350); x.stroke(); }
  x.fillStyle = lin(-400, -270, ['#34343a', '#0b0b0d']); x.beginPath(); x.roundRect(-285, -395, 570, 125, 46); x.fill();
  // jambes : cuisses vers les genoux puis tibias larges
  for (const s of [-1, 1]) { limb([[s * 70, -400], [s * 150, -440], [s * 205, -375]], 150, 158, lin(-460, -300, L.leg)); limb([[s * 205, -375], [s * 226, -220], [s * 214, -70]], 156, 132, lin(-400, -40, L.leg)); x.fillStyle = L.shoe; x.beginPath(); x.moveTo(s * 168, -42); x.quadraticCurveTo(s * 176, -78, s * 222, -76); x.quadraticCurveTo(s * 276, -62, s * 306, -22); x.quadraticCurveTo(s * 312, 0, s * 286, 0); x.lineTo(s * 178, 0); x.quadraticCurveTo(s * 164, -2, s * 168, -42); x.fill(); x.strokeStyle = 'rgba(8,10,22,.35)'; x.lineWidth = 5; for (const [q, w] of [[-250, 30], [-160, 38]]) { x.beginPath(); x.moveTo(s * (222 - w), q); x.quadraticCurveTo(s * 224, q + 20, s * (222 + w), q - 8); x.stroke(); } }
  limb([[-80, -372], [0, -366], [80, -372]], 128, 128, lin(-430, -310, [L.leg[1], L.leg[1]]));
  // buste
  x.save(); x.translate(0, br); x.fillStyle = lin(-820, -380, L.top); x.beginPath(); x.moveTo(-52, -822); x.bezierCurveTo(-120, -806, -172, -786, -178, -720); x.bezierCurveTo(-176, -600, -140, -520, -136, -388 - br); x.quadraticCurveTo(0, -352 - br, 136, -388 - br); x.bezierCurveTo(140, -520, 176, -600, 178, -720); x.bezierCurveTo(172, -786, 120, -806, 52, -822); x.quadraticCurveTo(0, -796, -52, -822); x.fill();
  x.fillStyle = L.skin; x.beginPath(); x.moveTo(-37, -860); x.lineTo(-40, -818); x.quadraticCurveTo(0, -790, 40, -818); x.lineTo(37, -860); x.fill();
  // bras : le droit (à l'image, gauche) gesticule
  let up = pose === 'point' ? 1 : pose === 'open' ? .45 : 0; for (const n of nod) up = Math.max(up, pr(k.t, n - .12, .26, E.inOut) * (1 - pr(k.t, n + .75, .4, E.inOut)));
  const hand = (a, b, r, pt) => { x.fillStyle = L.skin; x.beginPath(); x.ellipse(a, b, 31, 27, r, 0, 7); x.fill(); x.strokeStyle = L.skin; x.lineWidth = 15; if (pt > .3) { x.beginPath(); x.moveTo(a + 6, b - 12); x.lineTo(a + 12, b - 12 - 50 * pt); x.stroke(); } else for (const q of [-14, 0, 14]) { x.beginPath(); x.moveTo(a + 8, b + q * .8); x.lineTo(a + 36, b + 12 + q); x.stroke(); } };
  const ex = lerp(-240, -268, up), ey = lerp(-560, -606, up), hx = lerp(-168, -226, up), hy = lerp(-436, -800, up); hand(hx, hy, .5, up); limb([[-146, -748], [-204, -676], [ex, ey]], 92, 82, lin(-780, -560, L.top)); limb([[ex, ey], [lerp(-240, -276, up), lerp(-500, -690, up)], [hx - lerp(18, 2, up), hy + lerp(-6, 34, up)]], 82, 58, lin(-640, -460, L.top));
  hand(168, -436, -.5, 0); limb([[146, -748], [204, -676], [240, -560]], 92, 82, lin(-780, -560, L.top)); limb([[240, -560], [232, -490], [186, -444]], 82, 58, lin(-640, -460, L.top));
  // tête pixelisée (mosaïque qui scintille légèrement)
  const n = 7, c = 25, R = rng(5 + Math.floor(k.g * 4)), hexa = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)), A = hexa(L.hair), B = hexa(L.skin), bob = Math.sin(k.g * 2.7) * 3 - up * 5;
  for (let r = 0; r < 8; r++) for (let q = 0; q < n; q++) { if ((r === 0 && (q === 0 || q === n - 1)) || (r > 5 && (q === 0 || q === n - 1))) continue; const m = r < 2 || (r < 4 && (q === 0 || q === n - 1)) ? .06 : r === 2 ? .55 : r === 4 && (q === 2 || q === 4) ? .5 : .92, j = (R() - .5) * 34, C = A.map((a, i) => Math.round(clamp(lerp(a, B[i], m) + j, 0, 255))); x.fillStyle = `rgb(${C})`; x.fillRect(-n * c / 2 + q * c, -1010 + r * c + bob, c + .7, c + .7); }
  x.restore(); x.restore();
}

// ---------- décor ----------
export function shadowed(x, b, oy, c, fn) { x.save(); x.shadowBlur = b; x.shadowOffsetY = oy; x.shadowColor = c; fn(); x.restore(); }
export function framePic(k, { x: cx, y: cy, w, h, art, rot = 0, tag = true, sel = 0 }) {      // cadre noir ; art = image ou fonction(ctx,w,h)
  const x = k.x, b = w * .055; x.save(); x.translate(cx, cy); x.rotate(rot); shadowed(x, 30, 16, 'rgba(50,40,40,.35)', () => { x.fillStyle = '#211f21'; x.fillRect(-w / 2, -h / 2, w, h); });
  if (sel) { x.globalAlpha = sel; x.strokeStyle = k.pal.accent; x.lineWidth = 8; x.strokeRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20); x.globalAlpha = 1; }
  x.save(); x.beginPath(); x.rect(-w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b); x.clip(); x.translate(-w / 2 + b, -h / 2 + b); if (typeof art === 'function') art(x, w - 2 * b, h - 2 * b); else if (art) x.drawImage(art, 0, 0, w - 2 * b, h - 2 * b); x.restore();
  if (tag) { x.fillStyle = '#fff'; x.fillRect(w / 2 + 6, h * .32, w * .09, w * .06); } x.restore();
}
/** façade : kind 'temple' (institution) ou 'block' (commerce, club, bureau). door 0..1 = ouverture. */
export function building(k, { x: cx = W / 2, y = 1180, w = 900, kind = 'temple', name = 'NOM', door = 0, sign = k.pal.hero }) {
  const x = k.x, u = w / 900; x.save(); x.translate(cx, y); x.scale(u, u); const R = (c, a, b, q, h) => { x.fillStyle = c; x.fillRect(a, b, q, h); };
  for (let i = 0; i < 4; i++) R(['#efe6db', '#e9dfd3', '#e3d8cb', '#ddd1c3'][i], -470 - i * 26, i * 26, 940 + i * 52, 27);
  if (kind === 'temple') {
    R('#f4ece2', -430, -470, 860, 470); x.fillStyle = '#efe5d9'; x.beginPath(); x.moveTo(-480, -540); x.lineTo(0, -720); x.lineTo(480, -540); x.fill(); x.fillStyle = '#e4d8ca'; x.beginPath(); x.moveTo(-370, -556); x.lineTo(0, -692); x.lineTo(370, -556); x.fill(); R('#e9ddd0', -470, -540, 940, 70); R('#d9ccbd', -470, -478, 940, 10);
    for (const a of [-395, -170, 170, 395]) { const g = x.createLinearGradient(a - 38, 0, a + 38, 0); g.addColorStop(0, '#fbf6ef'); g.addColorStop(.6, '#efe5d9'); g.addColorStop(1, '#dccfbf'); x.fillStyle = g; x.fillRect(a - 34, -470, 68, 470); R('#e9ddd0', a - 46, -470, 92, 24); R('#e4d8ca', a - 46, -24, 92, 24); }
    for (const a of [-282, 282]) { R(sign, a - 42, -410, 84, 300); x.save(); x.translate(a, -260); x.rotate(-Math.PI / 2); setFont(x, 'sans', 38); const s = Math.min(1, 270 / wid(x, name)); x.scale(s, s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 0, 0); x.restore(); }
  } else {
    R('#efe5da', -430, -640, 860, 640); R('#e2d6c9', -450, -664, 900, 34); for (const a of [-340, -210, 140, 270]) R('#ddd0c2', a, -400, 74, 250);
    shadowed(x, 24, 12, 'rgba(50,40,60,.3)', () => { x.fillStyle = sign; x.beginPath(); x.roundRect(-330, -590, 660, 130, 24); x.fill(); }); setFont(x, 'sans', 76); const s = Math.min(1, 580 / wid(x, name)); x.save(); x.translate(0, -522); x.scale(s, s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 0, 0); x.restore();
  }
  R('#d5c6b3', -112, -372, 224, 372); const g = x.createRadialGradient(0, -170, 10, 0, -170, 240); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#fbf6ee'); x.fillStyle = g; x.fillRect(-94, -354, 188, 354);
  const q = 94 * (1 - door); for (const s of [-1, 1]) { x.fillStyle = '#cbb89f'; x.fillRect(s < 0 ? -94 : 94 - q, -354, q, 354); x.strokeStyle = '#b8a48a'; x.lineWidth = 4; if (q > 24) x.strokeRect(s < 0 ? -94 + 10 : 94 - q + 10, -334, q - 20, 314); } x.restore();
}
/** Plan vu du dessus. P = {bounds:[[x,y,w,h]...], walls:[[x1,y1,x2,y2]...], doors:[[x,y,'h'|'v',len]...], rooms:{id:[x,y,w,h]}, blocks:[[x,y,w,h]...]} */
export function plan(k, P, { lit = {}, people = [], wall = 13 } = {}) {
  const x = k.x, p = k.pal; x.fillStyle = p.planFloor; for (const b of P.bounds) x.fillRect(...b);
  for (const [id, a] of Object.entries(lit)) if (a > 0) { x.save(); x.globalAlpha = a; x.fillStyle = id.startsWith('!') ? '#d8cdc6' : p.vip; x.fillRect(...P.rooms[id.replace('!', '')]); x.restore(); }
  x.strokeStyle = p.planWall; x.lineCap = 'square'; x.lineWidth = wall; for (const [a, b, c, d] of P.walls) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  x.fillStyle = p.planFloor; for (const [a, b, o, l] of P.doors) o === 'h' ? x.fillRect(a - l / 2, b - wall / 2 - 1, l, wall + 2) : x.fillRect(a - wall / 2 - 1, b - l / 2, wall + 2, l);
  x.fillStyle = p.planWall; for (const b of P.blocks || []) x.fillRect(...b);
  for (const [id, a] of Object.entries(lit)) if (a > 0 && !id.startsWith('!')) { x.save(); x.globalAlpha = a; x.strokeStyle = p.accent; x.lineWidth = wall; x.strokeRect(...P.rooms[id]); x.restore(); }
  for (const g of people) dots(k, P.rooms[g.room], g);
}
/** visiteurs : mode 'drift' (flânent), 'ring' (attroupement autour d'un point) */
export function dots(k, [rx, ry, rw, rh], { n = 6, r = 11, seed = 1, mode = 'drift', t0 = -9 }) {
  const R = rng(seed), x = k.x; for (let i = 0; i < n; i++) {
    const a = R(), b = R(), c = R(), d = R(); let px = rx + 26 + a * (rw - 52) + Math.sin(k.g * (.5 + c) + d * 7) * 13, py = ry + 26 + b * (rh - 52) + Math.cos(k.g * (.4 + d) + c * 7) * 13;
    if (mode === 'ring') { const q = pr(k.t, t0 + c * .5, .7, E.inOut), an = i / n * 6.283 + k.g * .15, rr = Math.min(rw, rh) * (.27 + (i % 2) * .1); px = lerp(px, rx + rw / 2 + Math.cos(an) * rr, q); py = lerp(py, ry + rh / 2 + Math.sin(an) * rr, q); }
    dot(k, px, py, r, k.pal.crowd[i % 4]);
  }
}
export function dot(k, px, py, r, color = k.pal.hero, ring = false) { const x = k.x; x.save(); x.fillStyle = 'rgba(50,40,60,.16)'; x.beginPath(); x.arc(px + r * .1, py + r * .28, r * 1.06, 0, 7); x.fill(); x.fillStyle = ring ? '#fff' : color; x.beginPath(); x.arc(px, py, ring ? r * .86 : r, 0, 7); x.fill(); if (ring) { x.strokeStyle = k.pal.accent; x.lineWidth = r * .28; x.stroke(); } x.restore(); }

// ---------- interface ----------
export function pill(k, txt, cx, cy, { kind = 'light', size = 40, w, h, blur = 0, a = 1, z = 1 } = {}) {
  const x = k.x; if (a <= 0) return; x.save(); x.globalAlpha *= clamp(a); x.translate(cx, cy); x.scale(z, z); x.font = `${size}px GrotM`; x.letterSpacing = `${size * .03}px`; const T = txt.toUpperCase(); w ??= wid(x, T) + size * 1.7; h ??= size * (kind === 'tag' ? 1.7 : 2.3);
  const bg = { light: '#fff', soft: k.pal.soft, accent: k.pal.accent, tag: k.pal.hero }[kind], fg = kind === 'accent' || kind === 'tag' ? '#fff' : '#3a383b';
  shadowed(x, 26, 10, 'rgba(60,45,90,.17)', () => { x.fillStyle = bg; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, kind === 'tag' ? h / 2 : h * .22); x.fill(); });
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; if (blur > .3) x.filter = `blur(${blur}px)`; x.fillText(T, 0, size * .04); x.restore();
}
/** équation « A + B = C ». terms : [{txt, at (instant ou expression), res:true pour le résultat}] ; floue tant que non dite. */
export function equation(k, terms, { y = 640, gap = 330, vertical = true, size = 54, w = 600 } = {}) {
  const x = k.x; terms.forEach((q, i) => {
    const at = k.at(q.at), on = pr(k.t, at, .22), n = terms.length, cy = vertical ? y + i * gap : y, cx = vertical ? W / 2 : W / 2 + (i - (n - 1) / 2) * gap; const pop = 1 + .09 * Math.sin(clamp((k.t - at) / .24) * Math.PI);
    pill(k, q.txt, cx, cy, { kind: on > .4 ? 'accent' : 'light', size, w, blur: (1 - on) * 13, z: pop, a: pr(k.t, i * .06, .2) });
    if (i < n - 1) { x.save(); x.globalAlpha *= pr(k.t, i * .06 + .1, .2); x.font = `${size * 1.15}px GrotM`; x.fillStyle = '#3a383b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i === n - 2 ? '=' : '+', vertical ? cx : cx + gap / 2, vertical ? cy + gap / 2 : cy); x.restore(); }
  });
}
export function card(k, cx, cy, w, h, fn, { a = 1, z = 1, r = 28 } = {}) { if (a <= 0 || z <= 0) return; const x = k.x; x.save(); x.globalAlpha *= clamp(a); x.translate(cx, cy); x.scale(z, z); shadowed(x, 36, 14, 'rgba(60,45,90,.18)', () => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); x.fill(); }); x.translate(-w / 2, -h / 2); fn?.(x, w, h); x.restore(); }
/** carnet de notes à cases ; checks = instants de cochage */
export function checklist(k, { x: cx, y: cy, w = 200, t0 = 0, checks = [], n = 3 }) {
  const h = w * 1.15, z = pr(k.t, t0, .25, E.back); card(k, cx, cy, w, h, x => { for (let i = 0; i < n; i++) { const y = h * (.2 + i * .3), s = w * .17; x.strokeStyle = '#3a383b'; x.lineWidth = w * .018; x.beginPath(); x.roundRect(w * .13, y - s / 2, s, s, s * .15); x.stroke(); x.fillStyle = '#dcd9ea'; x.beginPath(); x.roundRect(w * .42, y - w * .03, w * .44, w * .06, w * .03); x.fill(); const p = pr(k.t, checks[i] ?? 1e9, .16); if (p > 0) { x.strokeStyle = k.pal.accent; x.lineWidth = w * .045; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(w * .15, y); x.lineTo(w * .15 + s * .32 * Math.min(1, p * 2), y + s * .32 * Math.min(1, p * 2)); if (p > .5) x.lineTo(w * .15 + s * .32 + s * .72 * (p * 2 - 1), y + s * .32 - s * .95 * (p * 2 - 1)); x.stroke(); } } }, { z, r: w * .1 });
}
const ICO = {
  quote: (x, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(-46, -36, 92, 62, 14); x.fill(); x.beginPath(); x.moveTo(-26, 20); x.lineTo(-26, 46); x.lineTo(0, 22); x.fill(); x.fillStyle = '#fff'; x.letterSpacing = '0px'; x.font = '120px Didone'; x.textAlign = 'center'; x.fillText('“', 0, 78); },
  heart: (x, c) => { x.fillStyle = c; heart(x, 0, 2, 42); },
  ball: (x, c, h) => { x.fillStyle = h; x.beginPath(); x.arc(0, -6, 32, 0, 7); x.fill(); x.fillStyle = 'rgba(60,50,60,.25)'; x.beginPath(); x.ellipse(0, 40, 26, 5, 0, 0, 7); x.fill(); },
  clock: (x, c) => { x.strokeStyle = c; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, 38, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, -20); x.lineTo(0, 2); x.lineTo(16, 12); x.stroke(); },
  book: (x, c) => { x.fillStyle = c; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 3, -26); x.quadraticCurveTo(s * 26, -42, s * 48, -30); x.lineTo(s * 48, 30); x.quadraticCurveTo(s * 26, 20, s * 3, 36); x.fill(); } },
  bulb: (x, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, -12, 32, 0, 7); x.fill(); x.fillRect(-15, 12, 30, 16); x.fillStyle = '#3a383b'; x.beginPath(); x.roundRect(-14, 32, 28, 12, 6); x.fill(); },
  chart: (x, c) => { x.fillStyle = '#d5cfea'; x.fillRect(-42, 6, 22, 34); x.fillStyle = '#8f7fce'; x.fillRect(-11, -14, 22, 54); x.fillStyle = c; x.fillRect(20, -40, 22, 80); },
  check: (x, c) => { x.strokeStyle = c; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-34, 2); x.lineTo(-10, 28); x.lineTo(36, -28); x.stroke(); },
  cross: (x, c, h) => { x.strokeStyle = h; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(-28, -28); x.lineTo(28, 28); x.moveTo(28, -28); x.lineTo(-28, 28); x.stroke(); },
  question: (x, c) => { x.fillStyle = c; x.font = '96px Grot'; x.textAlign = 'center'; x.fillText('?', 0, 34); },
  coin: (x, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, 42, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '58px Grot'; x.textAlign = 'center'; x.fillText('€', 0, 21); },
  moon: (x, c) => { x.fillStyle = c; x.beginPath(); x.arc(-4, 4, 42, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, -12, 36, 0, 7); x.fill(); },
  people: (x, c) => { x.fillStyle = '#9e9bac'; x.beginPath(); x.arc(-26, 6, 20, 0, 7); x.arc(26, 6, 20, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(0, -4, 27, 0, 7); x.fill(); },
};
export const ICONS = Object.keys(ICO);
/** tuiles d'icônes blanches. list : [{i:'heart', at:'mot'}] ; draw(ctx) accepté à la place d'un nom */
export function icons(k, list, { y = 690, size = 170, gap = 30 } = {}) { const n = list.length, tot = n * size + (n - 1) * gap; list.forEach((q, i) => { const z = pr(k.t, k.at(q.at), .26, E.back); if (k.t < k.at(q.at)) return; card(k, W / 2 - tot / 2 + size / 2 + i * (size + gap), y, size, size, x => { x.translate(size / 2, size / 2); x.scale(size / 150, size / 150); x.letterSpacing = '0px'; (typeof q.i === 'function' ? q.i : ICO[q.i])(x, k.pal.accent, k.pal.hero); }, { z, r: size * .17 }); }); }
export function phone(k, { x: cx = W / 2, y: cy = 960, w = 430, screen, tilt = 0, a = 1 }) {      // tilt -1..1 = rotation 3D simulée ; screen(ctx,w,h)
  const x = k.x, h = w * 2.08, r = w * .15; x.save(); x.globalAlpha *= a; x.translate(cx, cy); x.transform(1 - Math.abs(tilt) * .45, tilt * .1, 0, 1, 0, 0); const th = tilt * w * .09;
  shadowed(x, 60, 36, 'rgba(40,30,50,.35)', () => { x.fillStyle = '#7e7d84'; x.beginPath(); x.roundRect(-w / 2 + th, -h / 2, w, h, r); x.fill(); }); x.fillStyle = '#131215'; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); x.fill(); const b = w * .03; x.beginPath(); x.roundRect(-w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b, r - b); x.clip(); x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.save(); x.translate(-w / 2 + b, -h / 2 + b); screen?.(x, w - 2 * b, h - 2 * b); x.restore(); x.fillStyle = '#0c0b0d'; x.beginPath(); x.roundRect(-w * .15, -h / 2 + w * .075, w * .3, w * .085, w * .05); x.fill(); x.restore();
}
/** courbe qui se trace. pts : valeurs 0..1 */
export function chart(k, { x: cx = W / 2, y: cy = 1000, w = 780, h = 560, pts, t0 = 0, dur = 1, color = k.pal.accent, label }) {
  const x = k.x, X = i => cx - w / 2 + i / (pts.length - 1) * w, Y = v => cy + h / 2 - v * h, q = pr(k.t, t0, dur, E.inOut) * (pts.length - 1); x.save(); x.strokeStyle = '#3a383b'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2 - 30); x.lineTo(cx - w / 2, cy + h / 2); x.lineTo(cx + w / 2 + 30, cy + h / 2); x.stroke(); if (q > 0) { x.strokeStyle = color; x.lineWidth = 16; x.beginPath(); x.moveTo(X(0), Y(pts[0])); for (let i = 1; i <= Math.floor(q); i++) x.lineTo(X(i), Y(pts[i])); const f = Math.floor(q), m = q - f; let ex = X(f), ey = Y(pts[f]); if (m > 0) { ex = lerp(X(f), X(f + 1), m); ey = lerp(Y(pts[f]), Y(pts[f + 1]), m); x.lineTo(ex, ey); } x.stroke(); x.restore(); ball(k, { x: ex, y: ey + 34, r: 34, shadow: false }); if (label) pill(k, label, ex, ey - 90, { kind: 'tag', size: 32 }); } else x.restore();
}

// ---------- composition ----------
export async function loadAssets(video, dir) {
  const A = { img: {} }; for (const [n, f] of Object.entries(video.images || {})) A.img[n] = await loadImage(path.resolve(dir, f));
  if (video.presenter) { A.presenter = { fps: video.presenter.fps || 30 }; for (const [n, f] of Object.entries(video.presenter.poses)) { const p = path.resolve(dir, f), L = fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter(q => q.endsWith('.png')).sort().map(q => path.join(p, q)) : [p]; A.presenter[n] = await Promise.all(L.map(q => loadImage(q))); } }
  return A;
}
export function makeRenderer(video, tl, assets, fps = 30) {
  const pal = { ...PAL, ...(video.palette || {}) }, env = { pal, assets }, S = tl.scenes, cv = createCanvas(W, H), x = cv.getContext('2d'), sub = createCanvas(W, H), sx = sub.getContext('2d');
  const scene = (c, i, t) => { c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); S[i].draw(makeK(c, S[i], t, env)); c.restore(); };
  const TR = { whip: .42, dive: .4, cut: 0 };
  const layer = (c, t) => {
    let i = S.findLastIndex(s => t >= s.t0 - 1e-9); if (i < 0) i = 0;
    for (const j of [i, i + 1]) {
      const s = S[j], q = s?.in; if (!j || !s || !q || q === 'cut') continue; const o = typeof q === 'string' ? { type: q } : q, d = o.d ?? TR[o.type], a = s.t0 - d / 2; if (t < a || t >= a + d) continue;
      const p = (t - a) / d, A = S[j - 1], ta = t - A.t0, tb = Math.max(0, t - s.t0);
      if (o.type === 'whip') { const e = E.inOut(p), [ux, uy] = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[o.dir || 'up']; c.save(); c.translate(ux * e * W, uy * e * H); scene(c, j - 1, ta); c.restore(); c.save(); c.translate(ux * (e - 1) * W, uy * (e - 1) * H); scene(c, j, tb); c.restore(); }
      else { const fx = o.x ?? W / 2, fy = o.y ?? H / 2, Z = o.z ?? 6; c.save(); if (p < .5) { const z = lerp(1, Z, E.in(p * 2)); c.translate(fx, fy); c.scale(z, z); c.translate(-fx, -fy); scene(c, j - 1, ta); } else { const z = lerp(o.z2 ?? 1.7, 1, E.outX((p - .5) * 2)); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); scene(c, j, tb); } c.restore(); }
      return;
    }
    scene(c, i, t - S[i].t0);
  };
  const moving = t => S.some((s, j) => { if (j && s.in && s.in !== 'cut') { const d = s.in.d ?? TR[s.in.type || s.in]; if (t >= s.t0 - d / 2 - .02 && t < s.t0 + d / 2) return true; } return (s.blur || []).some(([a, b]) => t - s.t0 >= a && t - s.t0 <= b); });
  return t => { if (!moving(t)) { layer(x, t); return cv; } const N = 16, c = S.find((s, j) => j && (s.in?.type || s.in || 'cut') !== 'whip' && Math.abs(s.t0 - t) < 1 / fps)?.t0; for (let i = 0; i < N; i++) { let q = Math.max(0, t + (i / N - .5) * .8 / fps); if (c != null) q = t < c ? Math.min(q, c - 1e-4) : Math.max(q, c); layer(sx, q); x.globalAlpha = 1 / (i + 1); x.drawImage(sub, 0, 0); } x.globalAlpha = 1; return cv; };
}

// node render.mjs video.mjs [--out out.mp4] [--words words.json] [--voice v.wav] [--music m.mp3] [--wps 3.6]
//   contrôle : --sheet 0.5 [--from 0 --to 12]  |  --stills 1.2,4.8  |  --info
import fs from 'fs'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url'; import { createCanvas } from '@napi-rs/canvas';
import * as Eng from './engine.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), av = process.argv.slice(2), file = path.resolve(av[0]), dir = path.dirname(file);
const opt = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1] && !av[i + 1].startsWith('--') ? av[i + 1] : true; };
const fonts = [path.join(here, 'fonts'), path.join(here, '../assets/fonts')].find(f => fs.existsSync(f)); Eng.loadFonts(fonts);
const video = (await import(pathToFileURL(file))).default, wf = opt('words', fs.existsSync(path.join(dir, 'words.json')) ? path.join(dir, 'words.json') : null), wps = +opt('wps', video.wps || 3.6), fps = 30;
const tl = Eng.buildTimeline(video, wf ? JSON.parse(fs.readFileSync(wf)) : null, wps), assets = await Eng.loadAssets(video, dir), frame = Eng.makeRenderer(video, tl, assets, fps), total = Math.round(tl.dur * fps);
const info = () => { console.log(`durée ${tl.dur.toFixed(2)} s · ${tl.scenes.length} scènes · timing ${wf ? 'voix (words.json)' : 'ESTIMÉ'}`); for (const s of tl.scenes) console.log(`${s.t0.toFixed(2).padStart(6)}  ${(s.t1 - s.t0).toFixed(2)}s  ${s.id}`); };
const run = (c, a) => { const r = spawnSync(c, a, { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(-1500)); return r; };

if (opt('info')) { info(); process.exit(); }
if (opt('stills') || opt('sheet')) {
  const a = +opt('from', 0), b = +opt('to', tl.dur), st = +opt('sheet', .5), T = opt('stills') ? opt('stills').split(',').map(Number) : Array.from({ length: Math.ceil((b - a) / st) }, (_, i) => a + i * st);
  const cols = opt('stills') ? Math.min(4, T.length) : 11, cw = opt('stills') ? 432 : 170, ch = cw * 16 / 9; for (let pg = 0; pg * cols * 4 < T.length; pg++) { const Q = T.slice(pg * cols * 4, (pg + 1) * cols * 4), c = createCanvas(cols * (cw + 4), Math.ceil(Q.length / cols) * (ch + 4)), x = c.getContext('2d'); x.fillStyle = '#555'; x.fillRect(0, 0, c.width, c.height); Q.forEach((t, i) => { const X = i % cols * (cw + 4), Y = Math.floor(i / cols) * (ch + 4); x.drawImage(frame(Math.min(t, tl.dur - .01)), X, Y, cw, ch); x.fillStyle = '#e00'; x.font = '15px Grot'; x.fillText(t.toFixed(2), X + 5, Y + 17); }); const o = path.join(dir, `planche${pg ? pg + 1 : ''}.png`); fs.writeFileSync(o, c.toBuffer('image/png')); console.log(o); }
  info(); process.exit();
}
if (opt('part')) {                                       // processus enfant : rend une plage d'images
  const [a, b, out] = opt('part').split(':'); const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${Eng.W}x${Eng.H}`, '-r', fps, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-g', '60', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = +a; i < +b; i++) { const c = frame(i / fps), buf = Buffer.from(c.data()); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); process.exit(await new Promise(r => ff.on('close', r)));
}
// ---------- bruitages synthétisés ----------
function sfxTrack(out) {
  const SR = 48000, N = Math.ceil((tl.dur + .5) * SR), A = new Float32Array(N), R = Eng.rng(7);
  const add = (t, d, g, fn) => { const s = Math.max(0, Math.round(t * SR)); for (let i = 0; i < d * SR && s + i < N; i++) A[s + i] += g * fn(i / SR, i / SR / d); };
  const K = {
    whoosh: t => { let l = 0, b = 0; add(t - .2, .42, .5, (s, p) => { const f = .03 + .3 * Math.sin(p * Math.PI) ** 2; b += f * ((R() * 2 - 1) - l - .55 * b); l += f * b; return l * Math.sin(p * Math.PI) ** 2 * 1.1; }); },
    pop: t => add(t, .09, .3, (s, p) => Math.sin(6.283 * (520 - 260 * p) * s) * Math.exp(-s * 55)), tick: t => add(t, .04, .22, s => Math.sin(6.283 * 2100 * s) * Math.exp(-s * 150) + (R() - .5) * Math.exp(-s * 300)),
    thud: t => add(t, .22, .55, (s, p) => Math.sin(6.283 * (118 - 60 * p) * s) * Math.exp(-s * 20)), off: t => { add(t, .05, .4, s => (R() * 2 - 1) * Math.exp(-s * 130)); add(t, .7, .4, s => Math.sin(6.283 * 52 * s) * Math.exp(-s * 6)); },
    ding: t => add(t, .8, .16, s => (Math.sin(6.283 * 1318 * s) + .5 * Math.sin(6.283 * 1976 * s)) * Math.exp(-s * 6)),
  };
  tl.scenes.forEach((s, i) => { if (i && s.in && s.in !== 'cut') K.whoosh(s.t0); const k = Eng.makeK(null, s, 0, { pal: Eng.PAL, assets }); for (const [n, at, off = 0] of s.sfx || []) { if (!K[n]) throw new Error('bruitage inconnu : ' + n); K[n](s.t0 + k.at(at) + off); } });
  const b = Buffer.alloc(44 + N * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40); for (let i = 0; i < N; i++) b.writeInt16LE(Math.max(-1, Math.min(1, A[i])) * 32000 | 0, 44 + i * 2); fs.writeFileSync(out, b);
}
const out = path.resolve(opt('out', path.join(dir, 'video.mp4'))), tmp = fs.mkdtempSync(path.join(dir, '.rendu-')), jobs = +opt('jobs', 2), silent = path.join(tmp, 'v.mp4'); info(); const t0 = Date.now();
const parts = Array.from({ length: jobs }, (_, j) => [Math.floor(total * j / jobs), Math.floor(total * (j + 1) / jobs), path.join(tmp, `p${j}.mp4`)]);
const codes = await Promise.all(parts.map(([a, b, f]) => new Promise(r => spawn(process.execPath, [fileURLToPath(import.meta.url), file, '--part', `${a}:${b}:${f}`, '--wps', wps, ...(wf ? ['--words', wf] : [])], { stdio: 'inherit' }).on('close', r)))); if (codes.some(Boolean)) { fs.rmSync(tmp, { recursive: true }); throw new Error('rendu interrompu'); }
fs.writeFileSync(path.join(tmp, 'l.txt'), parts.map(p => `file '${p[2]}'`).join('\n')); run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'l.txt'), '-c', 'copy', silent]);
const sfx = path.join(tmp, 's.wav'), voice = opt('voice'), music = opt('music'); sfxTrack(sfx); const inp = ['-i', silent, '-i', sfx], F = [`[1:a]volume=${voice ? .5 : .9}[s]`], mix = ['[s]']; let n = 2;
if (voice) { inp.push('-i', voice); F.push(`[${n++}:a]aresample=48000,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3,asplit=2[v][vk]`); mix.push('[v]'); }
if (music) { inp.push('-stream_loop', '-1', '-i', music); F.push(voice ? `[${n++}:a]aresample=48000,volume=.32[m0];[m0][vk]sidechaincompress=threshold=.03:ratio=6:attack=15:release=260[m]` : `[${n++}:a]aresample=48000,volume=.5[m]`); mix.push('[m]'); } else if (voice) F.push('[vk]anullsink');
F.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=longest,apad,atrim=0:${tl.dur.toFixed(3)},aformat=channel_layouts=mono,pan=stereo|c0=c0|c1=c0${voice || music ? ',loudnorm=I=-14:TP=-1.2:LRA=9' : ''},aresample=48000[a]`);
const tmpOut = out.replace(/\.mp4$/, '.tmp.mp4'); run('ffmpeg', ['-y', '-loglevel', 'error', ...inp, '-filter_complex', F.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmpOut]); fs.renameSync(tmpOut, out); fs.rmSync(tmp, { recursive: true }); console.log(`${out} · rendu en ${((Date.now() - t0) / 1000).toFixed(0)} s`);

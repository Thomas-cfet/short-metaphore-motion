// Exemple complet : « Ta mémoire est une boîte de nuit » (métaphore = club, arbitre = videur / hippocampe)
import * as M from '../../scripts/engine.mjs';
const { W, H, E, kf, pr } = M;

const CLUB = {
  bounds: [[40, 460, 1000, 900], [190, 170, 700, 290], [330, 1360, 420, 230]],
  walls: [[190, 170, 890, 170], [190, 170, 190, 460], [890, 170, 890, 460], [40, 460, 1040, 460], [40, 460, 40, 1360], [1040, 460, 1040, 1360], [40, 1360, 1040, 1360],
    [330, 1360, 330, 1590], [750, 1360, 750, 1590], [330, 1590, 750, 1590], [300, 460, 300, 1360], [780, 460, 780, 1360], [40, 900, 300, 900], [780, 780, 1040, 780], [780, 1080, 1040, 1080], [300, 1120, 780, 1120]],
  doors: [[540, 460, 'h', 130], [540, 1360, 'h', 150], [540, 1590, 'h', 130], [300, 700, 'v', 100], [300, 1230, 'v', 100], [780, 620, 'v', 100], [780, 930, 'v', 100], [780, 1220, 'v', 100], [540, 1120, 'h', 170]],
  rooms: { vip: [190, 170, 700, 290], piste: [300, 460, 480, 660], sas: [300, 1120, 480, 240], entree: [330, 1360, 420, 230], bar: [40, 460, 260, 440], loge: [40, 900, 260, 460], d1: [780, 460, 260, 320], d2: [780, 780, 260, 300], d3: [780, 1080, 260, 280] },
  blocks: [[90, 520, 34, 300], [390, 560, 34, 34], [656, 560, 34, 34], [390, 960, 34, 34], [656, 960, 34, 34], [860, 830, 120, 26], [860, 890, 120, 26], [860, 950, 120, 26]],
};
const PEOPLE = [{ room: 'vip', n: 26, seed: 4 }, { room: 'piste', n: 22, seed: 9 }, { room: 'sas', n: 12, seed: 2 }, { room: 'entree', n: 20, seed: 8 }, { room: 'bar', n: 6, seed: 5 }, { room: 'loge', n: 4, seed: 6 }, { room: 'd1', n: 5, seed: 7 }, { room: 'd2', n: 3, seed: 3 }, { room: 'd3', n: 5, seed: 1 }];
// art original pour les cadres : une page de cours peinte
const cours = (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5a3fb0'); g.addColorStop(1, '#e58b4a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,244,220,.75)'; x.lineWidth = w * .022; for (let i = 0; i < 7; i++) { x.beginPath(); for (let a = 0; a <= 20; a++) { const px = w * (.1 + a / 20 * .8), py = h * (.14 + i * .12) + Math.sin(a * .8 + i * 1.7) * h * .018; a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } x.fillStyle = '#3a383b'; x.beginPath(); x.arc(w * .56, h * .6, w * .22, 0, 7); x.fill(); };

export default {
  title: 'Ta mémoire est une boîte de nuit', wps: 3.5, tail: .45,
  scenes: [
    { id: 'accroche', say: 'Tu révises pendant trois heures,', sfx: [['pop', 'trois']],
      draw(k) { M.studio(k); const z = kf(k.t, [[0, 1.2], [.42, 1, E.out], [k.d, 1.05, E.lin]]);
        M.lockup(k, [{ txt: 'Tu révises pendant', f: 'sans', size: 78, dx: 40 }, { txt: 'trois heures', f: 'serif', w: 860 }], { y: 800, lead: .35 });
        M.push(k, z, () => M.presenter(k, { y: 1800, h: 840, aberr: kf(k.t, [[0, 20], [.28, 0]]), nod: [k.at('trois')] })); } },
    { id: 'noir', say: 'et demain, tu auras tout oublié.', sfx: [['off', 0]],
      draw(k) { M.studio(k, { dark: 1 }); M.lockup(k, [{ txt: 'et demain, tu auras', f: 'sans', size: 78, dx: 30 }, { txt: 'tout oublié.', f: 'serif', w: 880 }], { y: 800, color: '#fff' });
        M.push(k, 1.05 + k.t * .02, () => M.presenter(k, { y: 1800, h: 840, dark: 1 })); } },
    { id: 'carton', say: 'Et c’est', draw(k) { M.flash(k, { bg: k.pal.white, size: 170 }); } },
    { id: 'normal', say: 'parfaitement normal.', sfx: [['pop', 'normal']], draw(k) { M.fill(k, k.pal.deep); M.lockup(k, [{ txt: 'parfaitement', f: 'sans', size: 92 }, { txt: 'normal.', f: 'serif', w: 800 }], { y: 880, color: '#fff' }); } },
    { id: 'boule', in: { type: 'whip', dir: 'up' }, say: 'Disons que ça, c’est un cours.', sfx: [['thud', .32], ['pop', 'un cours']], blur: [[0, .4]],
      draw(k) { M.fill(k, k.pal.lilac); const j = k.t < k.at('c’est') ? M.drop(k.t, 0, { from: 1300, d: .32 }) : M.jump(k.t, k.at('c’est'), { h: 190 });
        M.caption(k, { y: 740, to: 'c’est' }); if (k.t >= k.at('c’est')) M.lockup(k, [{ txt: 'c’est', f: 'sans', size: 88, dx: -10 }, { txt: 'un cours.', f: 'serif', w: 800 }], { y: 640, from: 'c’est' });
        M.ball(k, { x: 540, y: 1240, r: 116, ...j }); } },
    { id: 'club', say: 'Et que ton cerveau est une boîte de nuit.', sfx: [['whoosh', 0], ['whoosh', 'nuit', .28]], hold: .32, blur: [[2.1, 3.2]],
      draw(k) { const end = k.at('nuit') + .24, z = kf(k.t, [[0, .9], [.7, 1, E.out], [end, 1.05, E.lin], [end + .42, 5.6, E.in]]); M.fill(k, k.pal.lilac);
        M.cam(k, { x: 540, y: kf(k.t, [[end, 960], [end + .42, 1155, E.in]]), z }, () => { const a = pr(k.t, 0, .5); k.x.save(); k.x.globalAlpha = a; k.x.fillStyle = '#f1e9e2'; k.x.fillRect(-900, 1290, 2900, 1500); M.building(k, { y: 1290, w: 860, kind: 'block', name: 'LE CERVEAU', sign: k.pal.accent, door: pr(k.t, end - .3, .4) }); k.x.restore(); });
        const g = pr(k.t, .1, .55, E.inOut), o = pr(k.t, end, .3, E.in); M.ball(k, { x: M.lerp(540, 170, g) - o * 700, y: M.lerp(1240, 2060, g) + o * 300, r: M.lerp(116, 420, g), blur: g * 16, shadow: g < .4 });
        if (k.t < end) M.caption(k, { y: 330 }); } },
    { id: 'plan', say: 'À l’intérieur, toutes les infos de ta journée se bousculent à l’entrée.', sfx: [['whoosh', 'se bousculent']], blur: [[0, .25]],
      draw(k) { M.fill(k, k.pal.lilac); const a = k.at('se'); M.cam(k, { x: 540, y: kf(k.t, [[0, 1000], [a - .1, 830, E.outX], [a + .55, 1455, E.inOut]]), z: kf(k.t, [[0, 3], [.75, .92, E.outX], [a - .1, .95, E.lin], [a + .55, 1.95, E.inOut], [k.d, 2.05, E.lin]]) }, () => { M.plan(k, CLUB, { people: PEOPLE }); });
        if (k.t < a) M.caption(k, { y: 230, to: 'se' }); else M.pill(k, 'L’entrée', 540, 420, { kind: 'tag', size: 46, z: pr(k.t, k.at('l’entrée'), .22, E.back), a: k.t >= k.at('l’entrée') ? 1 : 0 }); } },
    { id: 'videur', say: 'Et lui, qui prend des notes, c’est l’hippocampe.', in: 'dive', sfx: [['tick', 'prend', .1], ['tick', 'notes'], ['pop', 'l’hippocampe']],
      draw(k) { const c = k.at('c’est'); if (k.t < c) { M.room(k, { floor: 1240, lamp: { x: 540, y: 560, r: 520 } }); M.caption(k, { y: 420, to: 'c’est' }); M.crowd(k, { x: 230, y: 1560, n: 7, w: 520, r: 100, seed: 11 }); M.ball(k, { x: 700, y: 1480, r: 118, ring: true }); M.checklist(k, { x: 880, y: 1120, w: 230, t0: k.at('qui'), checks: [k.at('prend') + .1, k.at('notes')] }); }
        else { M.fill(k, k.pal.lilac); M.lockup(k, [{ txt: 'c’est', f: 'sans', size: 86, dx: 330 }, { txt: 'l’hippocampe.', f: 'serif', w: 930 }], { y: 700, from: 'c’est' }); M.ball(k, { x: 540, y: 1200, r: 112, ring: true, ...M.jump(k.t, k.at('l’hippocampe'), { h: 90, d: .34 }) }); } } },
    { id: 'dehors', say: 'Une info vue une seule fois ? Il la met dehors.', sfx: [['whoosh', 'dehors'], ['tick', 'fois']],
      draw(k) { const o = k.at('dehors'), q = pr(k.t, o, .5, E.in); M.cam(k, { x: 540 + k.t * 10, z: 1.03 }, () => { M.room(k, { floor: 1240, lamp: { x: 540, y: 720, r: 480 } }); M.framePic(k, { x: 540, y: 770, w: 380, h: 470, art: cours, rot: q * .5 }); M.ball(k, { x: 420 - q * 900, y: 1470, r: 104, ...(k.t < o ? M.jump(k.t, k.at('fois'), { h: 70, d: .3 }) : { h: q * 160, sx: 1.12, sy: .92 }) }); M.ball(k, { x: kf(k.t, [[0, 1240], [.6, 800, E.out], [o - .12, 800], [o + .08, 610, E.in], [o + .5, 780, E.out]]), y: 1480, r: 112, ring: true }); }); M.caption(k, { y: 400 }); } },
    { id: 'alors', say: 'Alors…', draw(k) { M.flash(k, { bg: k.pal.deep, color: '#fff', size: 170 }); } },
    { id: 'conseil', say: 'reviens le lendemain, ferme ton cours, et récite-le de mémoire.', sfx: [['pop', 'reviens'], ['pop', 'ferme'], ['pop', 'récite-le']],
      draw(k) { M.studio(k); M.icons(k, [{ i: 'moon', at: 'reviens' }, { i: 'book', at: 'ferme' }, { i: 'quote', at: 'récite-le' }], { y: 690 }); M.caption(k, { y: 900 }); M.push(k, 1 + k.t * .02, () => M.presenter(k, { y: 1800, h: 800, nod: [k.at('reviens'), k.at('récite-le')] })); } },
    { id: 'reconnu', in: { type: 'whip', dir: 'left' }, say: 'Là, il te reconnaît.', sfx: [['pop', 'reconnaît'], ['ding', 'reconnaît']], hold: .35,
      draw(k) { const a = k.at('reconnaît'); M.cam(k, { z: 1 + k.t * .025 }, () => { M.room(k, { floor: 1240, lamp: { x: 540, y: 720, r: 560 } }); M.framePic(k, { x: 540, y: 770, w: 380, h: 470, art: cours, sel: pr(k.t, a, .2) }); M.crowd(k, { y: 1500, n: 11, w: 900, r: 96, seed: 21, t0: .1, hop: [a] }); M.ball(k, { x: 400, y: 1640, r: 126, ...M.jump(k.t, a, { h: 150, d: .38 }) }); M.ball(k, { x: 700, y: 1640, r: 122, ring: true, ...M.jump(k.t, a + .08, { h: 80, d: .34 }) }); M.hearts(k, { x: 540, y: 1300, w: 800, n: 22, t0: a, dur: .6, size: 30, rise: 260 }); }); M.caption(k, { y: 380 }); } },
    { id: 'vip', in: 'dive', say: 'Et il t’ouvre la salle VIP : ta mémoire à long terme.', sfx: [['ding', 'VIP']], hold: .3,
      draw(k) { M.fill(k, k.pal.lilac); const v = k.at('VIP'), m = pr(k.t, .15, v - .1, E.inOut); M.cam(k, { x: 540, y: kf(k.t, [[0, 1100], [v, 480, E.inOut], [k.d, 420, E.lin]]), z: kf(k.t, [[0, 1.5], [v, 1.32, E.inOut], [k.d, 1.38, E.lin]]) }, () => { M.plan(k, CLUB, { people: PEOPLE, lit: { vip: pr(k.t, v, .25) } }); const y = M.lerp(1290, 330, m); M.dot(k, 540, y, 24); M.dot(k, 590, y + 40, 22, null, true); }); M.caption(k, { y: 330, from: 'ta', size: 62 }); } },
    { id: 'formule', say: 'Rappel, plus espacement, égale mémoire.', hold: .3, sfx: [['pop', 'Rappel'], ['pop', 'espacement'], ['ding', 'mémoire']], draw(k) { M.fill(k, k.pal.lilac); M.equation(k, [{ txt: 'Rappel', at: 'Rappel' }, { txt: 'Espacement', at: 'espacement' }, { txt: 'Mémoire', at: 'mémoire' }], { y: 640, gap: 310 }); } },
    { id: 'fin', in: { type: 'whip', dir: 'down' }, say: 'Et la partie deux, tu sais où la trouver.', sfx: [['pop', 'où la trouver']],
      draw(k) { M.studio(k); M.lockup(k, [{ txt: 'Et la partie deux, tu sais', f: 'sans', size: 72, dx: 10 }, { txt: 'où la trouver.', f: 'serif', w: 900 }], { y: 800 }); M.push(k, 1.02 + k.t * .02, () => M.presenter(k, { y: 1800, h: 840, nod: [k.at('où')] })); } },
  ],
};

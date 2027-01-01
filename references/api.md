# Moteur : référence

`import * as M from './engine.mjs'`. Cadre `M.W`=1080, `M.H`=1920. L'image ne dépend que du temps : pas de `Math.random()` ni de `Date`, utiliser `M.rng(graine)`.

## Fichier vidéo

```js
export default {
  title: '…', wps: 3.6, tail: .5,            // wps : mots/s pour l'estimation sans voix ; tail : durée après le dernier mot
  palette: { accent: '#3301a0', look: { top: ['#2c2b31', '#121216'] } },          // facultatif
  presenter: { fps: 30, poses: { idle: 'dossier/', point: 'image.png' } },          // facultatif
  images: { logo: 'logo.png' },                                                    // facultatif, accès k.assets.img.logo
  scenes: [{ id: 'accroche', say: 'Texte dit, avec sa ponctuation.', draw(k) { … },
    in: 'cut' | 'whip' | 'dive' | { type, dir, x, y, d },   // transition d'entrée
    hold: .3,                 // silence après le dernier mot
    blur: [[0, .4]],          // fenêtres (s) avec flou de mouvement, pour les gestes rapides
    sfx: [['pop', 'mot'], ['whoosh', 0, .1]] }],            // bruitage, instant ou expression, décalage
}
```
`say` contient exactement ce que dit la voix : une expression absente de `say` arrête le rendu avec le nom de la scène. Écrire les nombres en lettres.

## Contexte `k`

`k.t` temps dans la scène, `k.d` durée, `k.p` avancement 0..1, `k.g` temps global, `k.x` contexte canvas 2D (dessin libre), `k.pal` couleurs. `k.at('expression')` donne l'instant où elle est dite. `k.at('mot', 5)` cherche à partir du 6e mot.

## Temps

`pr(t, t0, durée, E.x)` donne 0..1. `kf(t, [[t0,v0],[t1,v1,E.x]])` : images clés. Courbes `E` : `lin in out outX inOut back`. `lerp clamp rng`.

## Texte

- `lockup(k, [{txt, f:'sans'|'serif', size | w, dx, dy, align}], {y, cx, color, from, until, tight, lead})` : bloc mixte. `w` ajuste la taille à une largeur. `lead: .35` montre les mots en avance, pour la première image. Les mots doivent exister dans `say`, dans l'ordre.
- `caption(k, {y, size, color, max, from, to})` : sous-titre. `from` et `to` limitent à une partie de la phrase, pour laisser la suite à un `lockup`.
- `flash(k, {bg, color, size, per})` : carton, `per` mots à la fois.

## Décors et caméra

- `fill(k, couleur)`, `studio(k, {dark})`, `room(k, {floor, lamp:{x,y,r}, dusty})`.
- `push(k, zoom, fn, {x,y})` : zoom sur place, pour le présentateur. `cam(k, {x,y,z,rot}, fn)` : caméra qui vise un point.
- `building(k, {x, y, w, kind:'temple'|'block', name, door, sign})` : façade, `door` 0..1.
- `plan(k, P, {lit:{salle:0..1}, people:[{room,n,seed,mode:'drift'|'ring',t0}]})` avec `P = {bounds, walls, doors:[[x,y,'h'|'v',longueur]], rooms:{id:[x,y,w,h]}, blocks}`. Préfixer un nom par `!` dans `lit` pour l'assombrir. **Dessiner un plan propre à chaque lieu.**
- `dot(k, x, y, r, couleur, ring)` : personnage sur le plan.

## Personnages

- `presenter(k, {y, h, dark, aberr, pose, nod:[instants]})` : à dessiner **après** le `lockup`.
- `ball(k, {x, y, r, h, ring, blur, color, ...jump(t,t0) | ...drop(t,t0)})` : `y` est le contact au sol, `ring: true` pour l'arbitre.
- `crowd(k, {x, y, n, w, r, seed, t0, out, hop:[instants]})`, `hearts(k, {x, y, w, n, t0, dur})`.

## Objets

- `framePic(k, {x,y,w,h, art:fonction(ctx,w,h)|image, rot, sel})` : cadre. Remplaçable par tout objet dessiné avec `k.x`.
- `phone(k, {x,y,w,tilt,screen(ctx,w,h)})`, `card(k, x, y, w, h, fn)`, `checklist(k, {x,y,w,t0,checks})`.
- `pill(k, texte, x, y, {kind:'light'|'accent'|'soft'|'tag', blur})`, `equation(k, [{txt, at}], {y, gap, vertical, w, size})`.
- `icons(k, [{i, at}], {y})` : `quote heart ball clock book bulb chart check cross question coin moon people`, ou une fonction `(ctx, accent, sombre)` centrée sur 0,0.
- `chart(k, {pts, t0, dur, label})` : courbe qui se trace.

Pour un objet absent (valise, marteau, casserole…), le dessiner en formes simples : aplats beiges ou anthracite, ombre douce, coins arrondis, aucun contour.

## Commandes

```
node render.mjs video.mjs --info                         durée et temps de chaque scène
node render.mjs video.mjs --sheet 0.4 [--from 0 --to 12] planches de contrôle (planche.png, planche2.png…)
node render.mjs video.mjs --stills 1.2,8.4               images agrandies
node render.mjs video.mjs [--voice v.wav] [--music m.mp3] [--out f.mp4]
```
`words.json` placé à côté de la vidéo est pris en compte automatiquement.

## Pannes courantes

| Symptôme | Cause |
|---|---|
| « absent du texte dit » | mot du `lockup` ou de `k.at` différent de `say`, ou placé avant le précédent |
| « words.json contient N mots » | `say` modifié après le calage : relancer `timing.mjs` |
| Présentateur trop haut | `cam` utilisé au lieu de `push` |
| Texte caché | hauteur du présentateur au-dessus de 840, ou `lockup` sous y = 800 |

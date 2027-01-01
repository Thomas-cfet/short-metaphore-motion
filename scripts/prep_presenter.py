#!/usr/bin/env python3
"""Prépare un présentateur : détourage + visage pixelisé, en PNG transparents.
  python3 prep_presenter.py photo.jpg|video.mp4 sortie/ [--key white|green|rembg] [--face x,y,w,h] [--no-mosaic] [--fps 30] [--tol 26]
--face : zone du visage en fraction de l'image (0..1). Sans elle, détection automatique, qui DOIT être vérifiée à l'œil.
Un visage non détecté sur une image arrête le script : jamais de visage laissé net par erreur."""
import argparse, os, sys, cv2, numpy as np
p = argparse.ArgumentParser(); p.add_argument('src'); p.add_argument('out'); p.add_argument('--key', default='white', choices=['white', 'green', 'rembg']); p.add_argument('--face'); p.add_argument('--no-mosaic', action='store_true'); p.add_argument('--fps', type=float, default=30); p.add_argument('--tol', type=int, default=45); a = p.parse_args()
os.makedirs(a.out, exist_ok=True); sess = None
if a.key == 'rembg':
    try: from rembg import new_session, remove; sess = new_session('u2net_human_seg')
    except Exception as e: sys.exit(f'rembg indisponible ({e}). Filmer sur fond blanc ou vert et utiliser --key white|green.')
def matte(im):
    h, w = im.shape[:2]
    if a.key == 'rembg': return np.asarray(remove(cv2.cvtColor(im, cv2.COLOR_BGR2RGB), session=sess, only_mask=True))
    if a.key == 'green':
        b, g, r = [c.astype(np.int16) for c in cv2.split(im)]; m = np.clip(255 - (g - np.maximum(b, r) - 18) * 5, 0, 255).astype(np.uint8); return cv2.GaussianBlur(m, (3, 3), 0)
    c = im.astype(np.int16); lo = c.min(2); bright = ((lo > 255 - a.tol) & (c.max(2) - lo < 30)).astype(np.uint8)   # clair et neutre
    n, lab = cv2.connectedComponents(bright, connectivity=4); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); ff = np.where(np.isin(lab, edge[edge > 0]), 255, 0).astype(np.uint8)   # seulement le blanc relié aux bords
    fg = 255 - ff; n, lab, st, _ = cv2.connectedComponentsWithStats((fg > 0).astype(np.uint8))
    if n > 1: fg[(st[lab, cv2.CC_STAT_AREA] < h * w * .0015)] = 0
    return cv2.GaussianBlur(cv2.erode(fg, np.ones((3, 3), np.uint8)), (3, 3), 0)
XML = os.path.join(getattr(getattr(cv2, 'data', None), 'haarcascades', ''), 'haarcascade_frontalface_default.xml'); det = cv2.CascadeClassifier(XML) if os.path.exists(XML) and hasattr(cv2, 'CascadeClassifier') else None; last = None
def head(al):
    """tête estimée d'après la silhouette : du sommet jusqu'à l'élargissement des épaules"""
    ys = np.where((al > 128).sum(1) > 6)[0]
    if not len(ys): return None
    top, H = ys[0], len(al); W = [(al[y] > 128).sum() for y in range(top, min(H, top + H // 2))]; ref = float(np.median(W[len(W) // 40:len(W) // 8] or [0]))
    if ref < 12: return None
    sh = next((i for i, w in enumerate(W) if i > ref * .8 and w > ref * 1.75), None)
    if sh is None or sh > ref * 2.4: return None
    xs = np.where(al[top:top + max(4, int(sh * .7))].max(0) > 128)[0]; x0, x1 = xs[0], xs[-1]; q = x1 - x0; return int(x0 - q * .06), int(top - sh * .03), int(q * 1.12), int(sh * 1.02)
def face(im, al):
    global last; h, w = im.shape[:2]
    if a.face: x, y, q, r = map(float, a.face.split(',')); return int(x * w), int(y * h), int(q * w), int(r * h)
    if det is not None:
        f = det.detectMultiScale(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), 1.08, 5, minSize=(w // 16, w // 16))
        if len(f): x, y, q, r = max(f, key=lambda q: q[2] * q[3]).tolist(); last = (int(x - q * .22), int(y - r * .38), int(q * 1.44), int(r * 1.7)); return last
    b = head(al)
    if b: last = b
    if last is None: sys.exit('Visage introuvable : relancer avec --face x,y,w,h (fractions de l’image), ou --no-mosaic.')
    return last
def mosaic(im, al):
    x, y, q, r = face(im, al); H, W = im.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + q), min(H, y + r); n = 8; m = max(4, round(n * (y1 - y0) / max(1, x1 - x0))); z = im[y0:y1, x0:x1]; s = al[y0:y1, x0:x1]
    im[y0:y1, x0:x1] = cv2.resize(cv2.resize(z, (n, m), interpolation=cv2.INTER_AREA), (x1 - x0, y1 - y0), interpolation=cv2.INTER_NEAREST)
    c = cv2.resize(s, (n, m), interpolation=cv2.INTER_AREA); al[y0:y1, x0:x1] = cv2.resize(np.where(c > 110, 255, 0).astype(np.uint8), (x1 - x0, y1 - y0), interpolation=cv2.INTER_NEAREST)
def frames():
    im = cv2.imread(a.src)
    if im is not None: yield im; return
    c = cv2.VideoCapture(a.src); sf = c.get(cv2.CAP_PROP_FPS) or 30; i = k = 0
    if not c.isOpened(): sys.exit('Fichier illisible : ' + a.src)
    while True:
        ok, im = c.read()
        if not ok: break
        while k / a.fps <= i / sf: yield im.copy(); k += 1
        i += 1
F, box = [], None
for i, im in enumerate(frames()):
    if im.shape[0] > 1500: s = 1500 / im.shape[0]; im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    al = matte(im)
    if not a.no_mosaic: mosaic(im, al)
    ys, xs = np.where(al > 40)
    if len(xs): b = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]; box = b if box is None else [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])]
    f = os.path.join(a.out, f'{i:05d}.png'); cv2.imwrite(f, cv2.merge([*cv2.split(im), al])); F.append(f)
if box is None: sys.exit('Détourage vide : changer --key ou --tol.')
for f in F: q = cv2.imread(f, cv2.IMREAD_UNCHANGED); cv2.imwrite(f, q[box[1]:box[3], box[0]:box[2]])   # même cadre partout, pieds en bas
print(f'{len(F)} image(s) dans {a.out}, {box[2] - box[0]}x{box[3] - box[1]} px. Regarder le résultat avant de rendre.')

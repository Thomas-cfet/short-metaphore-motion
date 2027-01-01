# Short « métaphore » en motion design

Une skill Claude et son moteur de rendu, pour transformer un sujet en vidéo verticale (TikTok, Reels, Shorts) : une seule métaphore filée, chaque mot prononcé déclenche quelque chose à l'écran, un changement de plan toutes les 2 à 3 secondes.

![Quatre images de l'exemple](docs/apercu.jpg)

## Essayer

Il faut Node.js et FFmpeg.

```bash
bash scripts/setup.sh mon-projet
cd mon-projet
node render.mjs exemple.mjs --sheet 0.5          # planche de contrôle
node render.mjs exemple.mjs --out exemple.mp4    # vidéo de 34 s, 1080 x 1920
```

Avec une voix : la transcrire avec Whisper (`word_timestamps=True`), puis `node timing.mjs video.mjs whisper.json`. Chaque plan se recale sur les mots, sans rien changer au code.

## Contenu

| Dossier | Rôle |
|---|---|
| `SKILL.md` | La méthode que Claude suit, de l'idée au contrôle final |
| `references/` | Écriture du script, grammaire visuelle, fonctions du moteur |
| `scripts/engine.mjs` | Dessin : présentateur, mots, salles, plan vu du dessus, transitions |
| `scripts/render.mjs` | Images, bruitages synthétisés, mixage et MP4 |
| `scripts/timing.mjs` | Calage mot à mot sur la voix |
| `scripts/prep_presenter.py` | Détourage et visage pixelisé d'une vraie photo |
| `examples/memoire/` | « Ta mémoire est une boîte de nuit » |

## Droits

Le style s'inspire d'un format vu sur TikTok. Le moteur, le décor, le personnage et le texte de l'exemple sont originaux : rien de la vidéo d'origine n'est repris. Polices Inter Tight et Playfair Display sous licence SIL OFL, textes dans `assets/fonts/`.

Le calage sur une vraie voix reste à éprouver : l'exemple utilise des durées estimées.

---

Projet de Thomas Coiffet, réalisé avec Claude.

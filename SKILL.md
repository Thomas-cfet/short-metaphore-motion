---
name: short-metaphore-motion
description: Crée un short vertical (TikTok, Reels, Shorts) en motion design dans le style « métaphore du musée », sur n'importe quel sujet. Présentateur assis au visage pixelisé sur fond blanc, gros mots en serif italique qui passent derrière lui, cartons violets, monde métaphorique avec boules-personnages, plan vu du dessus, équation finale, transitions filées, le tout calé mot à mot sur la voix. À utiliser quand Thomas demande une vidéo « dans ce style », un short métaphore, un short façon musée, ou une nouvelle vidéo de ce format sur un autre sujet.
---

# Short « métaphore » en motion design

Produit un MP4 1080x1920 à 30 i/s à partir d'un sujet. Le style tient à trois choses : **une seule métaphore filée**, **chaque mot dit déclenche quelque chose à l'écran**, **un changement de plan toutes les 2 à 3 s**. Le moteur fournit les briques, l'essentiel du travail est de trouver la métaphore et de la mettre en scène.

## Fichiers

- `references/ecriture.md` : trouver la métaphore, structure du script, gabarit. **À lire avant d'écrire.**
- `references/style.md` : grammaire visuelle mesurée sur la vidéo d'origine (couleurs, typo, placements, rythme, transitions). **À lire avant de mettre en scène.**
- `references/api.md` : fonctions du moteur, avec leurs paramètres.
- `examples/memoire/video.mjs` : vidéo complète de 34 s, à imiter pour la forme du code, jamais pour le contenu.
- `scripts/` : `setup.sh`, `engine.mjs`, `render.mjs`, `timing.mjs`, `prep_presenter.py`.

## Déroulé

1. **Cadrer.** Il faut le sujet, l'idée à retenir et la langue. Si le sujet est donné, ne pas poser d'autre question : durée 45 à 75 s, français, présentateur dessiné, violet. Annoncer ces choix en une ligne. Vérifier les faits avancés avant de les écrire.
2. **Écrire** le script selon `ecriture.md`, puis montrer à Thomas la métaphore (qui est quoi) et le script. Attendre son accord s'il est présent, car tout le reste en dépend.
3. **Installer** : `bash scripts/setup.sh DOSSIER` crée un projet autonome avec moteur, polices et exemple.
4. **Mettre en scène** dans `DOSSIER/video.mjs` : une entrée par plan, avec le texte dit (`say`) et une fonction `draw(k)`. Tout instant se cale sur un mot avec `k.at('mot')`, jamais sur un nombre de secondes écrit en dur : la vidéo se recale alors seule quand la voix arrive.
5. **Contrôler avant de rendre** : `node render.mjs video.mjs --sheet 0.4` puis regarder les planches, et `--stills 1.2,8.4` pour les plans chargés. Corriger, recommencer.
6. **Voix** (voir plus bas), puis `node timing.mjs video.mjs whisper.json`.
7. **Rendre** : `node render.mjs video.mjs --voice voix.wav --out sujet.mp4` (environ 1 s de calcul par seconde de vidéo). Extraire quelques images du MP4 final, les regarder, puis livrer.

## Voix

Le style ne fonctionne pleinement qu'avec une voix. Par ordre de préférence :

1. **Thomas enregistre** le script (débit vif, environ 4 mots par seconde, sans musique). Transcrire avec Whisper et `word_timestamps=True`, ici si le modèle se télécharge, sinon dans son notebook Colab, puis lancer `timing.mjs`. Il accepte les petites erreurs de transcription et signale un calage sous 85 %.
2. **Voix de synthèse** d'un outil connecté : demander avant, car cela peut consommer des crédits. Transcrire ensuite de la même façon.
3. **Sans voix** : rendre une maquette avec les temps estimés, et le dire clairement en livrant.

Si la voix dit autre chose que le script, corriger `say` pour qu'il corresponde à ce qui est dit.

## Présentateur

- **Par défaut** : personnage dessiné, tête pixelisée, qui lève le doigt sur les mots listés dans `nod`. Couleurs modifiables via `palette.look`.
- **Rendu le plus proche de l'original** : une photo ou une vidéo de Thomas, assis, fond blanc ou vert. `python3 prep_presenter.py source sortie/ --key white` détoure et pixelise le visage. Regarder le résultat : si la mosaïque est mal placée, donner `--face x,y,w,h`. Puis, dans `video.mjs` : `presenter: { fps: 30, poses: { idle: 'sortie/', point: 'autre/' } }`. Le fond vert donne un meilleur plan « lumières coupées ».
- Une image générée convient aussi si la personne est fictive. Rappeler alors de cocher le label « contenu généré par IA » à la publication.

## Règles

- Reproduire le **style**, pas l'œuvre : jamais le logo, le visage, les phrases, le musée ou les tableaux de wsdmr.media. Chaque sujet a sa propre métaphore et son propre décor.
- Pas de musique protégée incrustée. `--music` accepte un fichier dont Thomas a les droits, et la voix passe devant automatiquement. Sinon, livrer sans musique et conseiller d'ajouter un morceau de batterie jazz nerveux depuis la bibliothèque TikTok.
- Ne pas inventer de chiffre, de diplôme ou d'expérience au nom de Thomas dans l'accroche.
- Une seule couleur d'accent, réservée à l'arbitre, à la réussite et aux mots clés.
- Rien d'important sous y = 1560 ni à droite de x = 960 : l'interface de TikTok les recouvre.

## Contrôle final

- [ ] La première image contient déjà du texte et le présentateur.
- [ ] Aucun plan fixe de plus de 3 s sans mouvement ni mot nouveau.
- [ ] Le mot fort est lisible : la tête n'en mord que le bas.
- [ ] Aucun sous-titre ne chevauche un cadre, un mur du plan ou une pastille.
- [ ] La métaphore reste la même du début à la fin, et chaque élément du décor correspond à un élément du sujet.
- [ ] La dernière phrase s'enchaîne avec la première quand la vidéo boucle.

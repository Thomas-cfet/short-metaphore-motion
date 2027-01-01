# Grammaire visuelle (relevée image par image, cadre 1080x1920)

## Couleurs

| Usage | Valeur |
|---|---|
| Texte | `#0a0a0b` sur clair, `#ffffff` sur violet |
| Cartons | blanc `#fdfdff`, menthe `#f1f6f1`, lilas `#fdf8fc`, violet nuit `#1d005c`, violet vif `#371aa6` |
| Accent (arbitre, pastilles, cœurs, sélection) | `#3301a0` |
| Héros | `#3a383b` ; foule `#9e9bac` `#bcb8c9` `#6c6b72` `#8d8a99` |
| Salle | mur `#f4f3ef` vers `#f2eeeb`, plinthe `#dcd3ca`, sol `#e7ded9`, halo `#fff3d6` |
| Salle délaissée | mur `#e5dbda`, sol `#d7d1c5`, toiles d'araignée, pas de halo |
| Plan du dessus | sol `#f2e8e6`, murs `#3b393c`, zone gagnée `#f9e9d0` cerclée d'accent |

Pour changer d'identité, modifier `accent`, `deep` et `violet` dans `palette`, en gardant les mêmes écarts de clarté.

## Typographie

- **Grotesque gras** serré (Inter Tight 700, proche d'Helvetica Bold) pour tout le texte courant.
- **Didone italique noire** (Playfair Display Black Italic) pour **un seul mot fort par phrase**, 2,5 à 5 fois plus grand, posé contre la petite ligne au point de la toucher.
- Bloc mixte : petite ligne 72 à 92 px, mot fort sur 800 à 930 px de large. Décaler la petite ligne (`dx`) pour qu'elle tombe entre les hampes du mot fort.
- Sous-titre de narration : 54 à 62 px, centré, 2 à 4 mots, mise en page fixe et mots révélés un à un.
- Carton d'un mot : 140 à 170 px, centré.
- Capitales réservées aux pastilles et étiquettes.

**Apparition des mots** : sèche, 2 à 3 images avec un léger grossissement. Jamais de fondu, de rebond ou de glissement sur le texte. Le bloc disparaît d'un coup avec le plan.

## Placements

| Élément | Position |
|---|---|
| Bloc mixte au-dessus du présentateur | première ligne à y = 800, mot fort vers y = 960 |
| Présentateur | pieds à y = 1800, hauteur 800 à 840, le sommet du crâne mord le bas du mot fort |
| Sous-titre en décor métaphorique | y = 330 à 420 |
| Sous-titre au-dessus du présentateur | y = 900, tuiles d'icônes à y = 690 |
| Ligne de sol d'une salle | y = 1240 à 1290 |
| Cadre au mur | centre y = 770, 380 x 470 |
| Boules au premier plan | contact au sol y = 1450 à 1640, rayon 100 à 126 |

## Mouvement

- **Caméra toujours en mouvement**, même imperceptible : zoom de 2 à 5 % sur la durée du plan.
- Première image : zoom arrière 1,2 vers 1 en 0,4 s avec franges bleues et orange.
- Lumières coupées : passage instantané au violet, présentateur en silhouette, texte blanc.
- Boules : anticipation (0,1 s), étirement en vol, écrasement élastique à l'arrivée. L'ombre rétrécit quand la boule monte.
- Avant-plan : la boule du héros grossit jusqu'à occuper un coin, floue, comme une caméra par-dessus l'épaule.
- Plan du dessus : départ très proche, dézoom rapide puis lent, chaque point flâne en continu.
- Foule : arrive des deux côtés, s'arrête, sautille, lâche des cœurs quand ça marche.
- Pastilles : texte **flou** tant que l'idée n'est pas dite, puis violet et léger rebond.

## Transitions

| Transition | Quand | Réglage |
|---|---|---|
| Coupe franche sur le mot | par défaut, et toujours entre cartons | `in` absent |
| Filé avec flou | studio vers métaphore, changement de tentative | `in: {type:'whip', dir:'up'}` |
| Plongée dans un point | plan vers salle, cadre vers plan | `in: {type:'dive', x, y}` |
| Passage de porte | entrée dans le lieu, une seule fois | zoom sur la porte ouverte puis coupe |

Compter une transition marquée toutes les 5 à 8 s, pas davantage.

## Rythme

Environ 4 mots par seconde. Cartons de 0,5 à 1,2 s, plans de décor de 2 à 4 s. Le présentateur revient toutes les 10 à 25 s et occupe environ un cinquième du temps.

## Son

Voix sèche très en avant, batterie jazz rapide en dessous, bruitages discrets : `whoosh` aux filés (automatique), `pop` sur le mot fort, `thud` à l'atterrissage, `tick` pour les cases, `off` pour les lumières, `ding` pour la réussite.

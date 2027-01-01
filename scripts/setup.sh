#!/usr/bin/env bash
# bash setup.sh DOSSIER_PROJET  -> dossier prêt à rendre (moteur, polices, exemple, dépendance de dessin)
set -e; S="$(cd "$(dirname "$0")" && pwd)"; D="${1:?dossier du projet}"; mkdir -p "$D/fonts"
cp "$S"/{engine,render,timing}.mjs "$S/prep_presenter.py" "$S/package.json" "$D/"; cp "$S"/../assets/fonts/* "$D/fonts/"
sed 's#\.\./\.\./scripts/engine\.mjs#./engine.mjs#' "$S/../examples/memoire/video.mjs" > "$D/exemple.mjs"
command -v ffmpeg >/dev/null || { echo "ffmpeg manquant : l'installer avant de rendre"; exit 1; }
cd "$D" && npm install --silent --no-audit --no-fund && node render.mjs exemple.mjs --stills 1.5 >/dev/null && rm -f planche.png && echo "Prêt : $D"

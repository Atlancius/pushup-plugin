#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_NAME=eval GIT_AUTHOR_EMAIL=eval@example.invalid GIT_COMMITTER_NAME=eval GIT_COMMITTER_EMAIL=eval@example.invalid
git init -q -b main
printf '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8"><title>Test</title></head>\n<body><h1>Atelier</h1></body></html>\n' > index.html
printf '.pushup/\n' > .gitignore
git add -A && git commit -q -m init
git switch -q -c pushup/01-micro && git switch -q main
mkdir -p .pushup
cat > .pushup/state.json <<'JSON'
{
  "version": 1,
  "branche_cible": "main",
  "phase": "passes",
  "famille": "html",
  "preview": null,
  "outils": { "captures": false, "pencil": false, "figma": false, "mcp_21st": false },
  "intentions": null,
  "direction": null,
  "notes": { "depart": 40, "actuelle": 40 },
  "passes": [ { "id": "01-micro", "axe": "micro", "statut": "ouverte", "branche": "pushup/01-micro", "boucles": 0 } ]
}
JSON

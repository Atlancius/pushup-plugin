---
name: status
description: Affiche en lecture seule où en est Pushup dans ce site (phase, note, passes, branches, preview) et la prochaine action.
disable-model-invocation: true
---

# Pushup : statut

Lecture seule : ne modifie aucun fichier, ne change pas de branche, ne lance ni n'arrête rien.

Si `${CLAUDE_PLUGIN_ROOT}` apparaît tel quel (Codex), c'est le dossier du plugin, deux niveaux au-dessus du dossier de ce fichier.

Sans outil Bash dans la session : lis `.pushup/state.json` avec l'outil de lecture. Fichier absent : « Pushup n'a pas encore été lancé ici. Tape /pushup pour commencer. » Sinon, résume la phase, les notes et les passes à partir du fichier, et précise que l'état de la preview et des branches n'a pas pu être vérifié.

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" get`
   - Code 3 : « Pushup n'a pas encore été lancé ici. Tape /pushup pour commencer. » Fin.
   - État invalide : affiche les détails d'erreur et explique que le wizard refusera de continuer tant que l'état n'est pas corrigé.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" validate`
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/preview.mjs" status`
4. `git rev-parse --abbrev-ref HEAD`, `git branch --list "pushup/*"`, `git status --short`

Réponds en quelques lignes :

- phase actuelle et branche cible ;
- note de départ et note actuelle ;
- passes : fusionnées, abandonnées, ouverte (avec sa branche) ;
- branche courante ; alerte si une passe est ouverte et que tu n'es pas sur sa branche ;
- preview : allumée (URL) ou éteinte ;
- prochaine action : une phrase, par exemple « Tape /pushup pour reprendre à la phase intentions. »

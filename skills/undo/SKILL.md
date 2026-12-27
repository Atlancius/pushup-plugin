---
name: undo
description: Annule la dernière passe Pushup fusionnée par un revert Git, après aperçu et confirmation. Ne réécrit jamais l'historique.
disable-model-invocation: true
---

# Pushup : annuler la dernière passe

Script : `node "${CLAUDE_PLUGIN_ROOT}/scripts/pass.mjs" …`, depuis la racine du site. Si `${CLAUDE_PLUGIN_ROOT}` apparaît tel quel (Codex), c'est le dossier du plugin, deux niveaux au-dessus du dossier de ce fichier.

Sans outil Bash dans la session : aucune annulation n'est possible. Lis `.pushup/state.json` : absent, réponds « Pushup n'a pas encore été lancé ici, rien à annuler » ; présent, indique la dernière passe fusionnée et explique que l'annulation demande une session où les commandes sont autorisées. Ne modifie rien.

1. Aperçu, sans rien modifier :

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/pass.mjs" undo
   ```

   - Erreur « une passe est ouverte » : explique qu'il faut d'abord la terminer (`/pushup`).
   - Erreur « se placer sur … » ou « fichiers non enregistrés » : montre la situation et propose la marche à suivre ; ne change de branche et ne commite qu'avec un oui.
   - « aucune passe fusionnée » : rien à annuler, fin.

2. Montre la passe concernée (son résumé) et la liste des fichiers qu'elle a touchés. Explique en une phrase : « Je crée un commit qui défait exactement cette passe ; l'historique reste intact et on peut ré-annuler plus tard. »

3. Demande la confirmation (choix fermé : annuler cette passe, ou garder). Sur oui :

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/pass.mjs" undo --confirme
   ```

   - Code 4 (conflit avec des changements plus récents) : rien n'a changé. Explique-le, puis propose d'annuler d'abord les passes plus récentes, une par une.

4. Relance la preview (`preview.mjs start`) et donne l'URL pour vérifier. Si la passe annulée était la direction, signale que `.pushup/direction.md` décrit une direction qui n'est plus en place : propose de relancer `/pushup`.

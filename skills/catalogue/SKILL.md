---
name: catalogue
description: Propose des effets concrets pour un site web — animations et apparitions au scroll, parallaxe, transitions, micro-interactions, typographie expressive, fonds 3D ou shaders — tirés du catalogue Pushup de recettes testées, filtrés par ambiance, stack, poids et coût mobile. Utiliser dès qu'on demande quels effets, animations ou idées de design ajouter à un site, ou comment le rendre plus immersif.
---

# Pushup — catalogue de recettes

Lecture seule : ne modifie aucun fichier du site.

Sans outil Bash dans la session : lis `${CLAUDE_PLUGIN_ROOT}/catalogue/index.json` (couche A) et filtre toi-même sur les mêmes critères ; le catalogue personnel n'est alors pas consultable.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/catalogue.mjs" search [--axe typo-da|scroll-motion|micro|3d-shaders] [--niveau subtil|affirme|spectaculaire] [--famille html|react|vue|svelte|astro] [--ambiance a,b] [--max-kb N] [--mobile faible|moyen|eleve] [--limite N] [--dir "<catalogue personnel>"]
```

- Ajoute `--dir "${user_config.catalogue_dir}"` si ce réglage est renseigné.
- Dans un site où Pushup tourne, prends par défaut la famille et l'ambiance de l'état (`state.mjs get famille`, `state.mjs get intentions.ambiance`).
- Ambiances possibles : cinematique, editorial, organique, technique, luxe, ludique, brutal, minimal, chaleureux, futuriste.

Présente les résultats en liste courte : titre, axe, niveau, poids, coût mobile, couche (A = livrée avec Pushup, B = catalogue personnel) et, pour la couche B, la source et la licence. Pour le détail d'une recette, lis son fichier (`show <id>` donne le chemin).

Une recette de la couche B reste soumise aux conditions de sa source : ne la recopie pas ailleurs que dans le site de la personne.

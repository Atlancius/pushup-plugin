---
name: 3d-shaders
description: Passe 3D et shaders de Pushup — fonds WebGL, shaders animés, perspective CSS 3D, objets et particules — sur sa propre branche, avec garde desktop, fallback statique, budget et validation visuelle. Chargé par le skill pushup, pas en direct.
user-invocable: false
---

# Pushup — passe 3D et shaders

Suis `${CLAUDE_PLUGIN_ROOT}/references/passe.md` avec l'axe `3d-shaders`.

Repères pour la procédure :

- `<plugin>` = `${CLAUDE_PLUGIN_ROOT}`
- `<catalogue_dir>` = `${user_config.catalogue_dir}`
- `<axe>` = `3d-shaders`

## Règle d'or : l'immersion ne coûte rien au contenu

Le site doit être complet, rapide et lisible **sans** la 3D. La 3D s'ajoute par-dessus, puis s'efface au moindre doute.

## Architecture obligatoire

1. **Fallback statique d'abord** : une image, un dégradé CSS ou une capture du rendu, affichée au rendu serveur. C'est elle que voient le mobile, le mouvement réduit et les navigateurs sans WebGL.
2. **Garde** : montage seulement si `(min-width: 768px) and (pointer: fine)`, pas de `prefers-reduced-motion: reduce`, et WebGL disponible (`canvas.getContext('webgl2') || getContext('webgl')`).
3. **Montage différé** : après le premier rendu et un temps d'inactivité (`requestIdleCallback`, repli `setTimeout` de 1 s), import dynamique de la bibliothèque (`import('three')`), jamais dans le bundle initial.
4. **Économie** : DPR plafonné à 1,5 ou 2 ; boucle de rendu arrêtée hors écran (`IntersectionObserver`) et onglet caché (`visibilitychange`) ; ressources libérées au démontage (`dispose()`, `loseContext()`).
5. **Canvas décoratif** : `aria-hidden="true"`, `pointer-events: none` s'il est en fond, et jamais d'information portée par la 3D seule.

## Choix selon le niveau

- **affirmé** : perspective CSS 3D (tunnel, carrousel incliné, grille inclinée) ou un shader de fond plein écran en WebGL brut, sans bibliothèque (quelques ko).
- **spectaculaire** : scène Three.js (particules, objet, verre, lumière), une seule par page, sur le hero ou une section clé.

Budget : un shader WebGL brut coûte environ 4 ko, Three.js environ 160 ko. Annonce le poids et vérifie le budget restant avant de proposer une scène Three.js.

## Pièges propres à l'axe

- Écran noir quand le contexte WebGL est perdu : écoute `webglcontextlost` et rebascule sur le fallback.
- Texte posé sur un shader animé : contraste vérifié sur l'image la plus claire et la plus sombre du cycle, ou voile sous le texte.
- Ventilateur qui s'emballe sur portable : surveille la charge, baisse le DPR et la complexité.
- Recettes dérivées (couche B ou importées) : crédite la source dans `.pushup/rapport/passes.md`.

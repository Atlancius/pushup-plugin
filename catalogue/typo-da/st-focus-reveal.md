---
id: st-focus-reveal
titre: "Focus Reveal"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, cinematique, minimal]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Focus Reveal

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une ligne de texte dont tous les mots sont flous et estompés, sauf un.
- Le mot net est entouré de quatre équerres d'angle, comme le collimateur de mise au point d'un viseur.
- Le cadre voyage d'un mot à l'autre en s'étirant pendant le trajet : largeur et hauteur s'animent avec la position.
- Par défaut, cycle automatique. En mode `manual`, le survol ou le focus clavier choisit le mot.
- Démo sur fond noir : un grand titre « Bring It Into Focus » en cycle, puis une ligne plus petite pilotée au survol, équerres jaune acide #e9ff3d.

## Quand l'utiliser

- Une phrase dont les mots restent floutés et atténués jusqu'à ce qu'un cadre de mise au point à quatre coins d'appareil photo vienne se poser sur l'un d'eux et le rende net, en cycle automatique ou au survol. Boîtes de mots mesurées dans le DOM, transitions CSS sur transform, taille, filtre et opacité ; React seul en dépendance.
- Éviter sur le texte courant : réserver aux titres et aux accroches.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune dépendance d'animation. CSS simple importé par le composant.
- Trois fichiers : composant, CSS, index.
- Contenu : `sentence` (« Focus Reveal »), découpée sur les espaces. `manual` false.
- Rendu : `blur` 5 px, `borderColor` #150cc7, `color` #ffffff.
- Animation : `duration` 500 ms, `pause` 1000 ms, `easing` cubic-bezier(0.22, 1, 0.36, 1).
- Cadre : `padding` [0.2, 0.15] em (x, y), `dim` 0.6 (opacité de repos), `gap` 0.4 em entre mots.
- Typo optionnelle : `fontFamily`, `fontSize` (nombre = px), `lineHeight` 1.2, `letterSpacing` (nombre = em). Sans ces props, le composant hérite de la page.
- `as` (balise, `p` par défaut ; `h1`/`h2` pour un titre), `className`, `style`.
- Variables CSS non exposées en props : épaisseur de trait max(2px, 0.036em) et longueur de bras 0.3em.

### Mécanique

1. La racine est `position: relative` pour devenir l'offsetParent de chaque mot.
2. Chaque mot est un span inline-block dans le flux normal. Marge droite = `gap`, sauf le dernier.
3. Mesure : lire la taille de police résolue de la racine en px, en déduire le padding en px.
4. Pour chaque mot : x = offsetLeft − padX, y = offsetTop − padY, largeur = offsetWidth + 2 padX, hauteur = offsetHeight + 2 padY.
5. Les boîtes sont stockées en state. Un mot passé à la ligne donne naturellement le bon y.
6. Trois déclencheurs de mesure :
   - au montage, en layout effect (effect simple côté serveur pour éviter l'avertissement SSR) ;
   - à la résolution de `document.fonts.ready`, car la police web change toutes les largeurs ;
   - via un ResizeObserver sur la racine.
7. Le cadre est un span absolu en haut à gauche. Il reçoit `translate3d(x, y, 0)` plus une largeur et une hauteur explicites.
8. Transition sur transform, width et height avec la même durée et le même easing : le cadre s'étire en route.
9. Les quatre équerres sont quatre petits carrés de côté « bras ». Chacun garde deux bordures sur quatre et est collé à un coin.
10. Mots inactifs : flou et opacité réduite. Mot actif : flou 0 et opacité 1. Les deux propriétés transitionnent.
11. Cycle auto : intervalle de `duration` + `pause`, qui avance l'index modulo le nombre de mots. Un mot reste lisible une seconde après l'arrivée du cadre.
12. Le cycle ne démarre pas en mode manuel, ni avec moins de deux mots, ni en mouvement réduit.

### Interaction et accessibilité

- Mode manuel : chaque mot reçoit `tabIndex` 0 et réagit à `mouseenter` et à `focus`. Curseur pointeur.
- Le contour de focus natif est supprimé : c'est le cadre qui sert d'indicateur.
- Le cadre est `aria-hidden`. Le texte complet reste dans le DOM, lisible, sélectionnable et copiable.
- Mouvement réduit traité deux fois :
  - en JS, le cycle ne démarre pas, la composition reste statique ;
  - en CSS, les transitions passent à 1 ms, pour que le mode manuel réponde instantanément.
- Pas de boucle d'animation ni de travail hors écran : seulement des transitions CSS et un intervalle.

### Reconstruire avec un agent

1. Créer le composant : découpage de la phrase, refs de mots, state `boxes` et `active`, variables CSS dérivées des props.
2. Implémenter la mesure (étapes 3 à 5) et ses trois déclencheurs, avec le hook isomorphe layout/effect.
3. Rendre le cadre seulement quand la boîte active existe, avec ses quatre équerres.
4. Ajouter l'intervalle de cycle et ses conditions d'arrêt.
5. CSS : variables par défaut, transitions des mots et du cadre, positionnement des équerres, bloc reduced-motion.
6. Démo : deux instances, une auto en grand, une manuelle plus petite à 85 % d'opacité.
7. Critères de fin :
   - Le cadre tombe exactement sur chaque mot, y compris après le chargement de la police et un redimensionnement.
   - Il s'étire pendant le trajet au lieu de changer de taille à l'arrivée.
   - Tab parcourt les mots en mode manuel.
   - En mouvement réduit, rien ne bouge seul.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Positionner le cadre en em ou en CSS pur : faux pour toute autre police et dès qu'une ligne se coupe.
- Oublier `document.fonts.ready` : le cadre reste calé sur la police de secours. C'est le bug le plus courant.
- Appliquer le padding en CSS au lieu de la mesure : la géométrie ne tient plus avec des tailles en clamp.
- Ne traiter le mouvement réduit qu'à un seul endroit : un des deux modes continue d'animer.
- Vouloir encadrer plusieurs mots à la fois : impossible. Les joindre par une espace insécable pour qu'ils comptent comme un seul.
- Supprimer l'outline sans que le cadre soit visible (couleur trop proche du fond) : le focus clavier devient invisible. Vérifier le contraste de `borderColor`.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

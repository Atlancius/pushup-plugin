---
id: st-expanded-cards
titre: "Expanded Cards"
axe: micro
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, editorial, luxe]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Expanded Cards

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un rail horizontal de cinq cartes hautes. Une seule est ouverte et montre une photo pleine avec, en bas, une phrase de description puis une petite icône au trait suivie d'un titre.
- Les autres sont réduites à de fines lamelles assombries, chacune avec un numéro sur deux chiffres en haut.
- Au survol, au toucher ou à la tabulation, une lamelle s'élargit pendant que les cartes à sa droite glissent pour lui faire place.
- L'image se dézoome et glisse en place, le voile sombre se lève. La description arrive un temps après, l'icône avant le titre.
- La carte quittée lâche son texte immédiatement.

## Quand l'utiliser

- Rail de hautes lamelles dont une est ouverte en carte complète : au survol, au toucher ou à la tabulation, une lamelle s'élargit, ses voisines glissent, l'image se dézoome et la légende arrive après coup. Sans aucun recalcul de mise en page grâce à clip-path et translateX pilotés par deux variables CSS, ressort en easing linear(), React seul.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. Les dix icônes sont dessinées à la main en SVG.
- Utilitaire partagé `lib/shape.js` réduit à `springEasing`.
- Fichiers : `ExpandedCards.jsx`, `ExpandedCards.css`, `icons.jsx`, `presets.js`, `index.js`.
- Props, longueurs en fraction de la largeur du rail :
  - Contenu : `items` (objets `image` et `alt`, ou `art` en valeur CSS `background` ; plus `title`, `description`, `icon`, `href`, `id`).
  - Rail : `height` 0.67 (hauteur sur largeur), `railWidth` 0.094, `gap` 0.022, `padding` 0.024, `iconSize` 0.028, `cornerRadius` 0.024.
  - Mouvement : `speed` 0.72 s, `bounce` 0.16, `zoom` 1.12, `parallax` 0.4 (0.75 dans la démo), `captionDelay` 0.3.
  - Comportement : `startIndex` 0, `revertOnLeave` faux, `showNumbers` vrai, `onChange(index, item)`.
- Icônes disponibles par nom : shield, chat, bag, tag, sparkle, compass, layers, orbit, play, arrow ; trait de 1.7 sur une boîte de 24, en `currentColor`. Un nœud React peut aussi être passé tel quel.
- Presets : `void` (fond noir), `slate` (#0e1117), `paper` (fond #f2f3f6, texte resté blanc sur images sombres), `ember` (radial brun). Un preset est surtout deux voiles : `dim` sur les lamelles fermées et `scrim` en bas pour la lisibilité.

### Mécanique

1. Largeur ouverte = reste du rail : 100 moins (nombre − 1) × (lamelle + écart), jamais sous la largeur de lamelle. Avec cinq cartes, 53.6 %.
2. Chaque carte a en permanence la largeur ouverte et est positionnée en absolu dans le rail. Seules deux variables changent.
3. Première variable, la position : rang × (lamelle + écart), plus la différence ouverte − lamelle pour les cartes à droite de la carte active. Appliquée en `translate3d`.
4. Seconde variable, la part visible : largeur ouverte pour la carte active, largeur de lamelle sinon. Elle pilote un `clip-path: inset` qui masque le débord à droite, avec coins arrondis.
5. Les variables CSS ne s'animent pas elles-mêmes, mais les propriétés qui les lisent oui. Transition sur `transform` et `clip-path` à la durée `speed` et à l'easing ressort.
6. Ressort : `springEasing(bounce)` échantillonné en `linear()`. Avec 0.16, amortissement d'environ 0.90 : la carte glisse sans rebond visible.
7. Image : une seule transformation lit la part visible. Translation horizontale de (visible − largeur) × parallaxe × 0.5, donc une lamelle montre une tranche proche du centre de la photo. Puis zoom 1.12, ramené à 1 quand la carte s'ouvre via une variable dédiée.
8. Voile sombre (opacité 1 à 0) et dégradé bas (0.4 à 1) suivent la même transition.
9. Recentrage : fermée, la lamelle est à peine plus large que son icône. Numéro et icône sont décalés de ((lamelle − icône) / 2 − marge) pour paraître centrés, décalage retiré à l'ouverture.
10. Légende : mise en page une seule fois à la largeur ouverte, jamais refondue. Sortie rapide (26 % de la durée, sans retard). Entrée lente (72 % de la durée, retard de `captionDelay` × durée ; le titre attend 1.45 fois plus). Description qui monte depuis 24 %, titre qui glisse depuis −14 %.
11. `contain: layout paint style` sur chaque carte, sans `size` (la hauteur vient du rail).
12. Typographie bornée : tailles en `cqw` avec `clamp` entre 11 et 17 px.

### Interaction et accessibilité

- Ouverture au survol (`pointerenter`) et au focus : la tabulation parcourt le rail et ouvre au passage.
- Carte avec `href` : lien. Premier toucher sur un lien non ouvert : ouverture sans navigation. Le second toucher navigue. Le suivi se fait par une ref, à jour dans le même clic.
- Carte sans lien : `role="button"`, focusable, Entrée ou Espace pour ouvrir.
- `aria-expanded` suit l'état, `aria-label` reprend le titre. Rail en `role="group"`. Numéros, voiles et icônes masqués aux lecteurs d'écran.
- Contour de focus intérieur de 2 px. Option `revertOnLeave` pour revenir à la carte de départ à la sortie du pointeur.
- Mouvement réduit : durée quasi nulle, pas de retard, ni zoom ni parallaxe.
- Pas d'animation continue, donc rien à suspendre hors écran.

### Reconstruire avec un agent

1. Écrire `springEasing` en `linear()`.
2. Écrire les icônes au trait et le résolveur qui accepte un nom ou un nœud.
3. Écrire le composant : état actif, ref d'ouverture, calcul des largeurs, du recentrage et des positions, variables CSS par carte.
4. Écrire la feuille de style : rail à ratio fixe, cartes à largeur ouverte avec `clip-path` et `translate3d` animés, image à parallaxe et zoom, voiles, légende à timing asymétrique, bloc mouvement réduit.
5. Écrire les quatre presets.
6. Pour la démo, copier cinq photos portrait WebP dans le dossier public du projet, ou utiliser `art`.
7. Critères de fin : aucune refonte du texte pendant l'ouverture (vérifier au ralenti dans les outils de performance : ni layout ni reflow). Le survol d'une lamelle voisine n'est jamais capté par le débord invisible de la carte ouverte. Sur tactile, le premier toucher ouvre et le second navigue. La tabulation ouvre carte par carte.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Animer `width` ou `flex` refait la mise en page à chaque image et le texte se réécrit visiblement.
- Remplacer `clip-path` par `overflow: hidden` : le débord invisible capte les survols des voisines.
- Ajouter une `box-shadow` sur la carte : `contain: paint` la coupe.
- Ajouter `size` au confinement écrase la hauteur des cartes.
- Le nombre de cartes réduit automatiquement la largeur ouverte ; avec beaucoup de cartes, prévoir une lamelle plus fine.
- Ne jamais lier à distance les photos de la démo.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: st-hover-tabs
titre: "Hover Tabs"
axe: micro
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [minimal, editorial, technique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Hover Tabs

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- À gauche, une colonne de noms de services. À droite, une grande photo dans un cadre clair aux coins arrondis.
- Au survol, au focus ou au tap, un nom devient l'onglet actif.
- L'onglet actif prend la couleur du cadre et s'ouvre pour montrer une ligne de description.
- Il se raccorde au cadre par deux coins concaves, au-dessus et en dessous : onglet et cadre forment une seule surface, comme un intercalaire de classeur.
- La photo passe en fondu à celle de l'onglet, avec un léger dézoom.
- Démo : quatre services d'un paysagiste, chacun avec sa photo de jardin, preset `paper` sur blanc.

## Quand l'utiliser

- Liste de services à côté d'une image encadrée : l'onglet actif prend la couleur du cadre, s'ouvre sur sa description et rejoint le cadre par deux congés concaves, tandis que l'image passe en fondu à celle de l'onglet. DOM et CSS seuls (congés en pseudo-éléments, ouverture par grid-template-rows 0fr vers 1fr) ; React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune autre dépendance. Police Inter. Transitions CSS uniquement.
- Items : `{title, description, image, alt}`.
- Props :
  - `preset` (`paper`), `theme`, `startIndex` 0, `onChange(index)`.
  - Mise en page : `aspect` 2.1, `tabsWidth` 0.25 (part de la largeur), `tabsTop` 0.07 (part de la hauteur).
  - Cadre : `frame` 8 px (épaisseur), `radius` 24 px, `tabRadius` 12 px.
  - Mouvement : `speed` 0.45 s.
- Presets (fond / surface / titre / texte) :
  - `paper` #ffffff / #e5e5e5 / #111111 / #5f5f63.
  - `ink` #0c0c0e / #1e1f23 / #f4f4f5 / #a0a2a9.
  - `linen` #f7f2ea / #e9dfcf / #2b2016 / #7a6955.
- La « surface » est à la fois le cadre et l'onglet actif : une seule couleur obligatoire pour que la forme jointe se lise.

### Mécanique

1. Grille en deux colonnes : onglets (`tabsWidth` en %) puis panneau, ratio global `aspect`.
2. La colonne d'onglets est une pile flex étirée, avec un padding haut de `tabsTop`.
3. Chaque onglet est un bouton en grille à deux rangées : titre, puis rangée de description à 0fr.
4. Padding de l'onglet : 18 px en haut et en bas, 14 px à droite, 22 px à gauche.
5. Coins arrondis à gauche seulement, de `tabRadius`. Le côté droit reste droit pour toucher le cadre.
6. Onglet actif : la rangée de description passe à 1fr et le fond prend la couleur de surface. La hauteur suit le texte réel sans aucune mesure JS.
7. Transitions sur la couleur de fond et sur `grid-template-rows`, avec un ease-out fort de même durée. Textes longs et courts s'ouvrent à la même vitesse.
8. Le conteneur de description a une hauteur minimale nulle et masque son débordement.
9. Le texte apparaît en fondu en descendant de 4 px.
10. Congés : deux pseudo-éléments carrés de côté `tabRadius`, collés au bord droit de l'onglet, l'un juste au-dessus et l'autre juste en dessous.
11. Chacun est rempli d'un dégradé radial centré sur son coin extérieur gauche (haut pour celui du dessus, bas pour celui du dessous) : transparent jusqu'au rayon − 0,5 px, puis couleur de surface.
12. On obtient un carré dont on a retiré un quart de cercle. Ces congés ne s'affichent, en fondu, que sur l'onglet actif.
13. Panneau : padding = `frame`, rayon = `radius`, fond = surface.
14. L'intérieur est arrondi à (radius − frame) pour garder des coins concentriques.
15. Images empilées en absolu, en cover. Inactives : opacité 0, échelle 1.04.
16. L'image active passe à opacité 1 et échelle 1. L'échelle transitionne sur deux fois la durée, en ease-out fort.
17. Sous 640 px de conteneur : une seule colonne, ratio libre, onglets entièrement arrondis, congés masqués, panneau en ratio 1.5 avec 12 px de marge haute.

### Interaction et accessibilité

- Colonne `role="tablist"` verticale, onglets `role="tab"` avec `aria-selected`. Panneau `role="tabpanel"` lié à l'onglet actif par `aria-labelledby`.
- Seule l'image active a un `alt` (alt, sinon le titre). Les autres sont `aria-hidden`.
- Le survol ne réagit qu'à la souris. Le tactile passe par le clic, le clavier par le focus.
- Outline supprimé, titre souligné en `:focus-visible`.
- `prefers-reduced-motion` : transitions d'onglet, de texte et d'images à 0 s.
- Aucune boucle JS.

### Reconstruire avec un agent

1. Écrire le composant : fusion preset et theme, état actif borné, `pick` qui ignore l'index courant et appelle `onChange`, variables CSS.
2. Rendre la liste de boutons (titre, description) et le panneau d'images empilées.
3. CSS : grille, onglet en `grid-template-rows` animé, congés en dégradés radiaux, panneau à rayons concentriques, fondu et échelle des images, requête de conteneur, reduced-motion.
4. Écrire les trois presets.
5. Démo : quatre services avec photos, sur une scène blanche.
6. Critères de fin :
   - Onglet actif et cadre forment une forme continue, sans marche ni liseré aux jonctions.
   - Une description longue s'ouvre aussi bien qu'une courte.
   - L'image change en fondu au survol.
   - Tab parcourt les onglets et les active.
   - Sous 640 px, la mise en page s'empile proprement.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Couleur d'onglet actif différente de celle du cadre : la jonction devient un rectangle qui touche un autre rectangle.
- Faire les congés en SVG ou en `clip-path` : ils ne suivent pas l'onglet qui bouge et s'ouvre.
- Animer `height` avec une valeur mesurée : inutile, et plus fragile que la technique 0fr → 1fr.
- Oublier la demi-unité de lissage dans le dégradé : le bord du quart de cercle crénèle.
- Les identifiants `ht-tab-N` ne sont pas uniques : deux instances sur une même page cassent le lien panneau-onglet. Préfixer avec `useId`.
- Pas de navigation aux flèches, alors que le motif ARIA d'onglets l'attend. Tous les onglets sont dans l'ordre de tabulation.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

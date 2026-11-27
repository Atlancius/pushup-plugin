---
id: st-hover-list
titre: "Hover List"
axe: micro
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, minimal, luxe]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Hover List

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une liste éditoriale de services. Au repos, chaque ligne affiche un grand numéro gris, un titre en capitales grises et un bouton rond fléché en bout de ligne.
- Au survol, la ligne passe en noir et grandit en hauteur. La description apparaît sous le titre.
- Une photo arrive en pivotant depuis un angle raide pour se poser légèrement penchée à droite du texte.
- La flèche du bouton se redresse.
- En passant à la ligne suivante, la première se replie pendant que l'autre s'ouvre.
- Au tactile, un premier tap ouvre la ligne, un second suit le lien.
- Démo : trois lignes d'un studio son, chacune avec sa photo, sur crème.

## Quand l'utiliser

- Liste de services numérotée dont la ligne survolée s'assombrit, s'agrandit, révèle sa description et fait pivoter une photo depuis un angle raide jusqu'à une légère inclinaison. DOM et transitions CSS (hauteur sur un ressort échantillonné en linear()), tailles en cqw ; React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune autre dépendance. Police Inter.
- Le helper partagé `springEasing` génère l'easing ressort, appelé avec un rebond de 0.25.
- Items : `{title, text, image ou art, href, newTab, number}`. Le numéro par défaut est l'index sur deux chiffres.
- Props :
  - `preset` (`cream`), `theme`, `label` (« Services »).
  - Mise en page, en fractions de largeur : `rowHeight` 0.155, `expandedHeight` 0.37, `imageWidth` 0.37, `imageRatio` 0.62, `imageLeft` 0.53. Plus `radius` 16 px.
  - Typo : `numberSize` 0.057, `titleSize` 0.043, `uppercase` true, `dividers` true, `arrow` true.
  - Mouvement : `duration` 0.45 s, `swingFrom` 66°, `restAngle` −5°, `swingDuration` 1 s, `defaultOpen` −1.
- Presets (fond / repos / actif / flèche) :
  - `cream` #fbf9f3 / #acacac / #0e0e0e / #0e0e0e.
  - `night` #0e0f11 / #4a4c52 / #f3f3f3 / #f3f3f3.
  - `cobalt` #eef1fb / #a3abc6 / #14215c / #2f4cdb.

### Mécanique

1. Toutes les longueurs passent en variables CSS en cqw. La racine porte `container-type: inline-size`.
2. Chaque `li` a une hauteur égale à la hauteur de repos, transitionnée vers la hauteur ouverte sur l'easing ressort. Les lignes suivantes sont poussées par la vraie mise en page.
3. Le lien remplit la ligne en grille : colonne numéro de 11 %, colonne texte flexible, colonne flèche auto, alignés en haut.
4. Padding haut = 27 % de la hauteur de repos.
5. Séparateurs : pseudo-éléments de 1 px qui commencent à 11 %, alignés sur les titres comme dans un registre. Un trait en haut de chaque ligne, un en bas de la dernière.
6. Numéro et titre en gras. Le numéro est plus grand et plus serré. Leur couleur transitionne en 0,35 s.
7. Description limitée en largeur pour ne pas passer sous la photo.
8. Elle apparaît en fondu (0,25 s) et monte de 10 px (0,4 s), avec 0,12 s de retard à l'ouverture.
9. Flèche : disque d'au moins 32 px. Rotation de −45° fermée, 0° ouverte, transition élastique de 0,45 s.
10. Photo : en absolu, centrée verticalement sur la demi-hauteur ouverte, à `imageLeft`. Elle ignore le pointeur pour ne pas voler le survol de la ligne du dessous.
11. Photo fermée : opacité 0, rotation = swingFrom, échelle 0,7, transition « ease-in » courte de 0,35 s.
12. Photo ouverte : opacité 1, rotation = restAngle, échelle 1. Durée `swingDuration` avec un ease-out marqué, et l'opacité sur 60 % de cette durée.
13. La photo démarre tournée à 66° : elle paraît lancée plutôt que simplement fondue. L'inclinaison finale de −5° évite l'effet vignette collée.
14. État React : l'index survolé (initialisé à `defaultOpen`) et l'index « tapé ».
15. `pointerenter` (hors tactile) ouvre la ligne. `pointerleave` de la section revient à `defaultOpen`. Le focus d'un lien ouvre aussi sa ligne.
16. Clic tactile : si la ligne n'est pas ouverte, on empêche la navigation, on l'ouvre et on la marque. Le tap suivant suit le lien.
17. Requête de conteneur sous 560 px : la photo est masquée, la description prend toute la largeur.

### Interaction et accessibilité

- `section` avec `aria-label`, liste `ul`/`li` de vrais liens. Photo et flèche `aria-hidden`.
- Focus clavier : l'outline est supprimé, le titre est souligné en `:focus-visible`, et la ligne s'ouvre au focus.
- Ouverture par changement de hauteur réel : pas de chevauchement, ordre de lecture intact.
- `prefers-reduced-motion` : transitions de ligne, photo et texte ramenées à 0,01 s.
- Aucune boucle JS : rien à suspendre hors écran.

### Reconstruire avec un agent

1. Ajouter `springEasing` (oscillateur amorti échantillonné en `linear()`) et le calculer une fois au niveau du module.
2. Écrire le composant : variables CSS, état survol et tap, gestionnaires pointeur, focus et clic tactile, rendu des lignes.
3. Écrire le CSS : hauteur animée, grille du lien, séparateurs décalés, couleurs repos/actif, description retardée, flèche rotative, photo pivotante, requête de conteneur, reduced-motion.
4. Écrire les presets.
5. Démo : trois services avec photo sur fond crème.
6. Critères de fin :
   - Au survol, la ligne pousse les suivantes sans chevauchement.
   - La photo arrive en pivotant de 66° à −5°.
   - Passer d'une ligne à l'autre replie la première pendant que la seconde s'ouvre.
   - Sous 560 px de large, plus de photo.
   - Au tactile, il faut deux taps pour naviguer.
   - Tab ouvre les lignes une par une.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Laisser la photo capter le pointeur : elle déborde sur la ligne suivante et vole son survol.
- Animer avec `transform` en même temps que `rotate`/`scale` : utiliser les propriétés individuelles.
- Tailles en px : le rendu éditorial se casse en colonne étroite.
- L'index « tapé » n'est jamais remis à zéro : après avoir tapé une ligne, un nouveau tap dessus navigue directement, même si une autre ligne a été ouverte entre-temps.
- Écart notes/code : les notes disent que la photo pivote sur le ressort de `shape.js`. Dans le CSS, le ressort ne sert qu'à la hauteur des lignes ; la photo utilise un cubic-bezier(0.16, 1, 0.3, 1).

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

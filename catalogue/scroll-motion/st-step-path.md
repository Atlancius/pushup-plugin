---
id: st-step-path
titre: "Step Path"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [technique, editorial, chaleureux]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Step Path

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Quatre étapes numérotées traversent la largeur, chacune un peu plus basse que la précédente, comme un escalier.
- Au-dessus, une fine ligne pointillée saute de point en point en arcs qui montent tôt puis retombent.
- À l'entrée dans la vue, la ligne se dessine depuis le premier point, et chaque étape apparaît quand la ligne l'atteint.
- Ensuite, un tronçon plus sombre des pointillés parcourt la ligne en boucle, avec des extrémités adoucies.
- Sur écran étroit, les étapes s'empilent et la ligne descend le long du bord gauche en S peu marqués.
- Démo : processus de torréfaction en quatre étapes, numéros au format « 01) », preset `paper`. Aucune image.

## Quand l'utiliser

- Étapes de processus en escalier reliées par une ligne pointillée en arcs qui se dessine à l'entrée dans la vue, puis un tronçon plus sombre aux bouts doux qui court sans fin dessus. DOM plus un SVG mesuré sur le texte rendu, masques SVG, React seul.
- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. Police Inter. Un SVG en ligne par-dessus une grille CSS, un IntersectionObserver.
- `steps` : `{ title, text, number }`. `preset` 'paper', `theme`, `label` ("Process").
- Disposition, en fraction de la largeur : `drop` 0.071 (décalage vertical par index), `dotInset` 0.06 (point à droite du texte), `dotRaise` 0.033 (point au-dessus). `curve` 0.24 (hauteur d'un saut en fraction de sa propre largeur), `stackBelow` 640 px.
- Ligne, en pixels : `dash` 7, `gap` 7, `thickness` 1, `dotSize` 11. `restOpacity` 0.16.
- Mouvement : `trigger` 'view' | 'mount' | 'none', `drawDuration` 1.8 s, `travel` 6.2 s (0 = off), `trail` 0.3 (longueur du tronçon en fraction de la ligne).
- Presets : `paper` (fond #ffffff, titre #111315, ligne #111315), `night` (#0c0d10, ligne #e8e9ec), `signal` (#f3f1ea, ligne et points #2f6b45).

### Mécanique

1. **Grille en escalier.** Une colonne par étape. Chaque étape reçoit une marge haute = `drop` × index. Typo : titre en 700, interlettrage serré ; texte limité à environ 21 em.
2. **Mesure dans un `useLayoutEffect`.** On relance au redimensionnement de la racine et de chaque étape, et à `document.fonts.ready`.
   - Mode large : un point par étape, à (gauche de l'étape + dotInset × W, haut de l'étape − dotRaise × W).
   - Mode empilé : un point à x = dotSize, à mi-hauteur du titre.
3. **Tracé.**
   - Mode large, un saut = une Bézier cubique dont les deux poignées sont au-dessus du point de départ. Première poignée à 25 % de dx, élevée de curve × dx. Seconde à 76 %, élevée de 88 % de cette hauteur. L'arc culmine tôt et plonge vers le point suivant : il se lit comme un bond, pas comme un arc-en-ciel.
   - Mode empilé : un S dont les poignées s'écartent de 2 × dotSize à gauche puis à droite, à 35 % de l'écart vertical.
4. **Moment d'arrivée de chaque point.** On crée un chemin SVG hors DOM. On mesure sa longueur totale, puis la longueur cumulée segment par segment. On obtient une fraction 0–1 pour chaque point. Cette fraction × drawDuration donne le `transition-delay` du point et de son étape (+0,08 s pour l'étape).
5. **Dessin par masque.** Le pointillé (couleur ligne, opacité de repos) est dans un groupe masqué par un tracé blanc épais (2 × dotSize), normalisé à `pathLength` 1. Ses tirets valent 1/1 et son décalage passe de 1 à 0 en linéaire sur `drawDuration` quand la classe « montré » arrive. Les points sont des cercles qui passent d'une échelle 0 à 1 avec un léger dépassement.
6. **Tronçon voyageur aux bouts doux.**
   - Un second pointillé, à pleine opacité, est masqué par quatre tracés blancs à 25 % d'opacité, tous centrés sur le même point. Leurs longueurs valent trail × (j + 1) / 4. Là où ils se superposent, le tronçon est le plus sombre : les bouts sont fondus, pas coupés.
   - Une boucle rAF (dt plafonné à 1/30) attend la fin du dessin, puis avance une tête sur [0, 1 + trail] en `travel` secondes. Elle réécrit les tirets (longueur, puis un grand vide) et le décalage de chaque masque.
7. **SVG** absolu sur toute la racine, `overflow: visible`, sans pointeur, de la taille mesurée. Les identifiants de masque sont rendus uniques par un suffixe aléatoire.

### Interaction et accessibilité

- Aucune interaction pointeur : composant de lecture.
- Section avec `aria-label`, liste ordonnée réelle, titres h3. Le SVG est `aria-hidden`.
- Déclenchement : seuil de visibilité 0,35, déclenché une seule fois. 'mount' démarre à la frame suivante, 'none' affiche tout.
- Mouvement réduit : tout est affiché d'emblée, sans transitions ni tronçon voyageur.
- Hors écran : la boucle du tronçon ne calcule rien.

### Reconstruire avec un agent

1. Rendre la liste en grille CSS avec la marge en escalier et les variables de couleur.
2. Écrire la mesure : points depuis `offsetLeft` et `offsetTop`, construction du chemin, fractions d'arrivée par longueur cumulée.
3. Rendre le SVG : définitions de masques (dessin et tronçon), groupe masqué contenant les deux pointillés, cercles.
4. Ajouter le déclencheur (observateur) et les transitions retardées.
5. Ajouter la boucle du tronçon voyageur, qui écrit les attributs directement sur les tracés du masque.
6. Critères de fin : changer le texte ou la largeur déplace la ligne pour suivre les vraies positions. Chaque étape apparaît pile quand la ligne l'atteint. Le tronçon sombre a des bouts fondus. Sous 640 px, la ligne descend en S sur la gauche.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne jamais coder les positions des points en dur : elles viennent du texte rendu.
- Tirets, écart et épaisseur restent en pixels. Proportionnels, ils deviendraient grossiers sur grand écran et poussière sur mobile.
- Mesurer avant le chargement des polices décale les points : il faut remesurer à `fonts.ready`.
- Avec `pathLength` = 1, les valeurs de tirets du masque sont des fractions de la ligne, pas des pixels.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

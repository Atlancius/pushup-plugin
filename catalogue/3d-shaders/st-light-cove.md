---
id: st-light-cove
titre: "Light Cove"
axe: 3d-shaders
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, luxe, futuriste]
dependances: [three]
poids_js_kb: 160
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Light Cove

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Sur fond noir, un faisceau dense de fines lignes colorées descend un mur du fond, s'incurve là où le mur rejoint le sol, puis s'élance sur le sol vers le spectateur en s'évasant.
- Des impulsions parcourent chaque ligne vers la caméra : tête vive, longue traîne qui s'estompe.
- Le sol reflète doucement le mur. Un bloom donne sa lueur à chaque ligne.
- La vue s'incline légèrement vers le pointeur. C'est un fond : le contenu se pose par-dessus via `children`.

## Quand l'utiliser

- Fond animé de traînées lumineuses : des dizaines de couloirs de lumière descendent un mur, tournent dans une gorge courbe et s'étalent sur un sol réfléchissant, parcourus d'impulsions, avec un halo de bloom. Un seul canvas WebGL brut (GLSL ES 1.00) : bandes orientées caméra dans le vertex shader, rendu additif, double flou gaussien et tone mapping, React seul en dépendance.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Vite + React 19 en JSX. Aucune dépendance hors React : pas de three.js ni de lib de post-traitement.
- WebGL 1 ou 2 avec shaders GLSL ES 1.00. Sans WebGL, un dégradé statique de rayures prend le relais.
- Fichiers : `LightCove.jsx`, `LightCove.css`, `renderer.js`, `shaders.js`, `presets.js`, `index.js`, plus un petit utilitaire `src/lib/gl.js` (compilation et liaison de programme avec attribut 0 nommé `aPos`, quad unité en triangle strip, cible de rendu RGBA8 linéaire, conversion hex vers RGB).
- Props et défauts :
  - Couloirs : `lanes` 110, `spread` 2.2, `width` 0.02.
  - Gorge : `wallHeight` 4, `curve` 0.7, `floorLength` 7.
  - Caméra : `fov` 40, `eyeHeight` 1.2, `distance` 9, `lookUp` 0.15, `lean` 0.25, `aspect` 1.556.
  - Lumière : `pulseSpacing` 2.4, `pulseRate` 0.9, `tail` 5, `base` 0.16, `gain` 1.5, `reflect` 0.4, `blur` 3.5, `halo` 1.1, `exposure` 1.5, `speed` 1.
  - `preset` "harbor", `theme`, `label`, `children`.
- Presets (hex uniquement, jusqu'à six couleurs ; répéter une couleur la rend plus fréquente) :
  - harbor : fond noir, bleus `#1f6bff` `#0d2a8c` `#3fa0ff`, ambres `#ff7a1a` `#ffb066`.
  - ember : oranges et rouges. neon : rose `#ff2fb0`, cyan `#2ff3ff`, violet. lunar : blancs et gris bleutés.

### Mécanique

- **Géométrie de la gorge** (paramètre t de 0 à 1 le long du couloir, longueur totale = mur droit + quart de cercle + sol) :
  - mur droit de hauteur (wall − rayon), descente verticale à z = 0 ;
  - quart de cercle de rayon `curve` : y = r − r·sin(a), z = r − r·cos(a) ;
  - sol à y = 0, z croissant vers la caméra.
  - Chaque couloir a un x fixe : la perspective seule transforme ces parallèles en faisceau vertical sur le mur et en éventail au sol.
- **Construction des couloirs** (CPU, une fois par changement de mise en page) :
  - 120 segments par couloir, deux sommets par pas (côté −1 et +1), indices 16 bits ; le nombre de couloirs est plafonné pour rester sous 65535 sommets.
  - Hasard déterministe à base de sinus. x = signe(r) × |r|^1.35 × spread, avec r dans [−1, 1] : la puissance resserre le centre.
  - Par couloir : case de palette, phase (0 à 8), échelle de largeur (0.55 à 1.45).
- **Vertex shader « bande face caméra »** : on place le point sur la gorge et un voisin à t + 0.004, on projette les deux, on prend la normale à la direction écran, puis on pousse le sommet de ± demi-largeur en pixels.
  - Largeur pixel = max(1.2, width × échelle × hauteurVue / w × 1.6) : la ligne rétrécit avec la distance sans jamais passer sous un filet.
  - Mode miroir : y inversé pour dessiner le reflet.
  - Varyings : côté, distance parcourue, t, case, phase, indicateur mur/sol, progression de descente.
- **Fragment shader** :
  - Profil transverse : cœur exp(−9x²) plus gaine exp(−2.2x²) × 0.35.
  - Impulsions : q = distance / espacement − temps × cadence + phase ; intensité = fract(q)^tail.
  - Fondu aux extrémités : smoothstep sur 0 à 0.08 de t et extinction de 0.82 à 1.
  - Couleur = palette × (base + impulsion) × profil × fondu × gain.
  - Reflet : seulement mur et courbe, multiplié par reflect × progression², donc plus vif au pied du mur.
- **Caméra** : œil à (lean.x × 0.9, eyeHeight + lean.y × 0.4, distance), visée (lean.x × 0.3, eyeHeight + lookUp, 0). Matrices perspective et lookAt écrites à la main, near 0.1, far 100.
- **Trois passes** :
  1. Couloirs en blending additif (ONE, ONE) sur noir dans une cible pleine résolution, puis une seconde fois en miroir si reflect > 0.
  2. Bloom à demi-résolution : gaussienne 9 taps séparable (poids 0.227, 0.316, 0.07 ; décalages 1.385 et 3.231), horizontale puis verticale, répétée deux fois avec un pas doublé au second tour.
  3. Composition : scène + halo × halo, tone mapping 1 − exp(−c × exposure), puis posé sur le fond par écran (fond + c × (1 − fond)).
- **Boucle** : rAF, dt plafonné à 1/30 s, DPR plafonné à 2, ResizeObserver sur la racine. L'inclinaison suit le pointeur normalisé [−1, 1] par lissage exponentiel (taux 2.5/s).

### Interaction et accessibilité

- Racine `role="img"` avec `aria-label` ; canvas en `aria-hidden`.
- Pointeur : inclinaison douce ; retour au centre quand il sort.
- `prefers-reduced-motion` : le temps s'arrête et la vue ne s'incline plus.
- IntersectionObserver : aucun rendu hors écran.
- Perte de contexte WebGL gérée : ressources effacées puis reconstruites à la restauration.
- Repli sans WebGL : rayures verticales en `repeating-linear-gradient` des deux premières couleurs, masquées en dégradé haut-bas.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance.
2. Écrire l'utilitaire `gl.js` : programme avec carte des uniformes, quad, cibles de rendu, hex vers RGB.
3. Écrire la construction CPU des couloirs (positions, attributs de couloir, indices) avec la distribution resserrée.
4. Écrire les shaders : vertex face caméra sur la gorge, fragment d'impulsions, flou 9 taps, composition tone-mappée.
5. Écrire le renderer : contexte opaque sans profondeur, trois cibles (scène pleine, deux demi), passes dans l'ordre, gestion de perte de contexte.
6. Écrire le composant : boucle rAF, inclinaison au pointeur, observateurs de taille et de visibilité, repli CSS.
7. Critères de fin : un faisceau vertical bleu et ambre se courbe en éventail vers le bas ; les impulsions avancent vers la caméra ; les zones de chevauchement saturent sans barre blanche plate ; aucune ligne lointaine ne scintille.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne pas dessiner les lignes en `gl.LINES` : leur épaisseur est fixe et ne diminue pas avec la profondeur. La bande face caméra est indispensable.
- Garder le plancher de 1.2 px, sinon les couloirs lointains clignotent.
- L'uniforme tableau de palette se nomme `uPal[0]` sur certains pilotes : chercher les deux noms.
- Au dernier point (t ≥ 0.996), extrapoler le voisin vers l'arrière, sinon la direction est nulle.
- Sans tone mapping, les recouvrements écrêtent en blanc.
- Indices 16 bits : ne pas dépasser 65535 sommets, d'où le plafond sur le nombre de couloirs.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: st-particle-globe
titre: "Particle Globe"
axe: 3d-shaders
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [technique, futuriste, cinematique]
dependances: [three]
poids_js_kb: 160
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Particle Globe

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une Terre faite de dizaines de milliers de points sur une sphère transparente, sans texture ni modèle 3D.
- Les contours des continents sont nets, les intérieurs clairsemés, quelques points « villes » plus brillants.
- Le bord du disque s'éclaircit (environ 3,4 fois le centre), comme quand on regarde une coquille de points en biais.
- L'hémisphère arrière reste visible mais atténué.
- Quelques poussières flottent autour de la sphère comme repères de profondeur.
- Le canvas est transparent hors de la sphère : il se pose sur n'importe quel fond.

## Quand l'utiliser

- Terre en nuage de points lumineux sur une coquille transparente qui tourne lentement, côtes nettes, intérieurs clairsemés, bord éclairci par accumulation additive. WebGL2 brut en TypeScript, sprites de points sur une grille de Fibonacci masquée par un masque terre/mer 1 bit embarqué, zéro dépendance.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Vite 5, TypeScript 5.6 strict, WebGL2 brut. Aucune dépendance d'exécution, pas de three.js ni de bibliothèque géo.
- Shaders importés en chaînes brutes via le suffixe `?raw` de Vite.
- Fichiers : `globe.ts`, `land.ts`, `land-mask.ts`, `shader-surface.ts`, `shaders/globe.vert.glsl`, `shaders/globe.frag.glsl`.
- API : `new Globe(canvas, options?)`, propriété `pointCount`, objet `options` mutable, méthode `dispose()`.
- Options par défaut, en trois groupes :
  - Nuage (changement = reconstruction des tampons) : `count` 55000, `coastDensity` 1.0, `inlandDensity` 0.22, `coastFalloff` 4.5 cellules, `cityChance` 0.05, `dust` 260, `dustSpread` 2.4 rayons.
  - Rendu (uniformes) : `radius` 0.34 du petit côté, `pointSize` 2.1 px CSS, `falloff` 1.6, `brightness` 2.16, `backDim` 0.72, `perspective` 0.16.
  - Mouvement : `spin` 0.042 tour par seconde (environ 15 degrés par seconde), `tilt` 18 degrés, `twinkle` 0.12.
  - Structure : `maxDpr` 2, figé à la construction.

### Mécanique

- Masque terre/mer :
  - Raster équirectangulaire 512 × 256 en 1 bit des terres Natural Earth 110m, 8 cellules par octet, petit-boutiste, encodé en base64 dans un fichier TS généré.
  - Ligne 0 au pôle Nord, colonne 0 à 180° Ouest. Environ 33 % de terres.
  - Ce fichier est produit une fois par un script Node séparé, jamais au runtime.
- Distance à la côte :
  - Au chargement, transformée de chanfrein en deux passes (avant, arrière) sur les 131 072 cellules.
  - Poids 1 en orthogonal et racine de 2 en diagonale.
  - La longitude boucle aux bords, la latitude non.
- Conversion direction vers cellule : latitude par arc sinus de y, longitude par atan2 de z et x, puis indices bornés.
- Construction du nuage, avec un PRNG déterministe de type mulberry32 à graine fixe :
  - Grille de Fibonacci sur `count` points : y régulier en cosinus de latitude, angle d'or entre points. Pas d'amas aux pôles.
  - Rejet si la cellule est de la mer.
  - Densité = intérieur + (côte − intérieur) × exponentielle décroissante de la distance divisée par `coastFalloff`. Tirage au sort contre cette densité.
  - Luminosité majoritairement faible : base 0.10 plus 0.55 fois un aléatoire à la puissance 2.4. Avec probabilité `cityChance`, tirage entre 0.6 et 1.0.
  - Chaque point stocke position, luminosité et phase aléatoire.
- Poussières : directions uniformes, rayon entre 1.08 et `dustSpread`, biaisé vers l'extérieur (puissance 0.6), luminosité faible.
- Rotation : matrice 3×3 de rotation autour de l'axe polaire, puis bascule autour de X. L'ordre compte pour tourner autour d'un axe fixe incliné sans tanguer.
- Vertex shader :
  - Perspective faible : échelle 1 / (1 − perspective × profondeur).
  - Position écran = xy × rayon × échelle.
  - Atténuation arrière interpolée de (1 − backDim) à 1 selon la profondeur.
  - Scintillement sinusoïdal par point, fréquence 2.1, phase propre.
  - Taille de sprite au moins 1 px.
- Fragment shader :
  - Disque rond à bord doux, alpha = (1 − distance)^falloff, rejet hors disque.
  - Teinte interpolée d'un bleu froid (0.42, 0.68, 1.0) vers un blanc bleuté (0.82, 0.91, 1.0) selon l'intensité.
  - Sortie prémultipliée.
- Mélange additif ONE, ONE : le recouvrement des points produit l'éclaircissement du bord sans terme de rim.
- Classe de base `ShaderSurface` :
  - Contexte WebGL2 alpha prémultiplié, sans antialiasing.
  - Plafond de DPR, ResizeObserver, horloge qui ne saute pas après une pause.
  - Delta borné à 0.1 s pour le retour d'onglet en arrière-plan.

### Interaction et accessibilité

- Aucune interaction pointeur : composant décoratif.
- Libellé `aria-label` sur le canvas décrivant la Terre en rotation.
- `prefers-reduced-motion` : une seule image statique. Suivi des changements de préférence en direct (arrêt ou reprise).
- Pas de pause automatique hors écran dans l'original : l'ajouter côté hôte (IntersectionObserver qui appelle `stop` et `start`) si la page est longue.
- `dispose()` libère tampons, VAO, programme, observateurs, et perd le contexte.

### Reconstruire avec un agent

1. Écrire un script Node ponctuel qui rasterise les polygones de terres Natural Earth 110m en masque 512 × 256 bits, avec la même convention de lignes et colonnes, et l'exporte en base64 dans `land-mask.ts`.
2. Écrire `land.ts` : décodage base64, test de bit, chanfrein deux passes avec bouclage en longitude seulement, conversion direction vers cellule.
3. Écrire `ShaderSurface` : compilation, liaison, redimensionnement au DPR plafonné, horloge, mouvement réduit, mélange surchargeable.
4. Écrire `Globe` : PRNG à graine fixe, grille de Fibonacci, densité côtière, luminosités, poussières, tampons dans un VAO, clé de reconstruction.
5. Écrire les deux shaders : perspective faible, atténuation arrière, scintillement, sprite rond, rampe froid vers chaud, mélange additif.
6. Conteneur carré plus grand que la sphère visible, fond noir pour la démo.
7. Critères de fin :
   - Continents reconnaissables, rotation vers la droite d'environ un tour en 24 s.
   - Bord nettement plus lumineux que le centre.
   - Pas de méridien brillant parasite dans le Pacifique.
   - Pas d'amas polaire.
   - Image figée avec mouvement réduit.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Un mauvais bouclage de longitude dans le chanfrein crée une fausse côte sur l'antiméridien, visible comme un méridien brillant une fois par tour.
- Une grille latitude/longitude au lieu de Fibonacci surcharge les pôles.
- Basculer avant de tourner fait tanguer le globe.
- `brightness` trop haut sature le bord en blanc pur, à cause du mélange additif.
- Ne pas reconstruire les tampons à chaque image : seuls les champs du groupe nuage le justifient.
- Le canvas doit avoir une taille CSS avant construction. Un conteneur ajusté à la sphère coupe les poussières sur un bord rectangulaire.
- Écart notes/code : la base `ShaderSurface` importe par défaut le vertex shader du globe au lieu d'un triangle plein écran générique. Sans effet, car `Globe` passe toujours son propre shader.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

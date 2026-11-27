---
id: st-noise-blobs
titre: "Noise Blobs"
axe: 3d-shaders
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [organique, ludique, futuriste]
dependances: [three]
poids_js_kb: 160
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Noise Blobs

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Des blobs brillants, chacun une sphère poussée en crêtes ondulées, rayée du pôle à l'autre par une palette qui boucle, avec des creux ombrés entre les bandes : une bille de peinture marbrée.
- Les bandes spiralent lentement pendant que les blobs tournent et ondulent.
- Le blob sous le pointeur s'agite plus vite et gonfle un peu. Tous glissent légèrement à l'opposé du pointeur, les plus gros davantage, pour la profondeur.
- Le contenu passé en enfants se pose par-dessus et reste cliquable.

## Quand l'utiliser

- Fond de boules brillantes de peinture coulée : des sphères déformées en crêtes ondulées par du bruit, rayées d'une palette en boucle (ambre, sombre, bleu, sombre), qui tournent, ondulent, réagissent au pointeur et glissent en parallaxe. Un canvas WebGL brut qui dessine de vrais maillages 3D (sphère UV par blob), déplacés et éclairés dans le vertex shader avec des normales reconstruites ; React seul en dépendance.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Vite + React 19 en JSX, WebGL 1 ou 2 avec GLSL ES 1.00. Aucune dépendance hors React : ni three.js ni paquet de bruit.
- Fichiers : `NoiseBlobs.jsx`, `NoiseBlobs.css`, `renderer.js`, `shaders.js`, `presets.js`, `index.js`, plus `src/lib/gl.js` (programme, hex vers RGB).
- Props du composant : `blobs` ([{}] par défaut), `children`, `preset` "night", `theme`, `label`, `aspect` 1.333 (null pour remplir la hauteur), `speed` 1, `stir` 1.6, `swell` 0.06, `parallax` 0.015, `bob` 0.008.
- Champs d'un blob (valeurs par défaut exportées sous `blobDefaults`) : `x` 0.5, `y` 0.5 (fractions de largeur et hauteur), `size` 0.3 (rayon en fraction de hauteur), `palette` "dusk" ou quatre couleurs, `bands` 7, `amp` 0.035, `freq` 1.1, `mix` 0.15, `twist` 0.8 rad, `tilt` 0.25 rad, `speed` 1, `shift` 0, `gloss` 0.4, `rim` 0.55, `seed` 0.
- Palettes exportées (quatre arrêts, crête à creux) : dusk `#ffb357` `#1a0b04` `#2f7dff` `#02081f` ; honey ; deep ; coral ; lagoon.
- Presets (fond, texte) : night `#050505` / `#ececec` ; ink `#0a0c14` ; paper `#efece6`.

### Mécanique

- **Maillage** : sphère UV de 144 segments × 108 anneaux, indices 16 bits, partagée par tous les blobs.
- **Bruit** : bruit de gradient 3D (gradients hachés par sinus sur le réseau entier, interpolation quintique).
- **Repère torsadé** : rotation autour de l'axe vertical d'un angle y × twist + spin, d'où les spirales. Spin = 0.25 × horloge du blob.
- **Champ de déplacement** au point p du repère :
  - n = bruit(q × freq + décalage dépendant de la graine et du temps × 0.35) ; n2 = bruit à fréquence ×2.1, plus faible ;
  - phase = (y + 0.32 n + 0.04 n2) × bands × π + 0.6 × temps ;
  - déplacement = amp × (sin(phase) × (1 − mix) + 2n × mix) ;
  - le point est poussé le long de sa normale de sphère : p × (1 + déplacement).
- **Normale reconstruite** : deux tangentes au point, deux voisins décalés de 0.012 sur la sphère puis déplacés de la même façon ; produit vectoriel des différences, orienté vers l'extérieur. La lumière suit chaque crête.
- **Projection orthographique en pixels** : inclinaison vers le spectateur (rotation autour de x), position écran = centre + (x, −y) × rayon, z = profondeur du blob − 0.1 × z local. Profondeur = 0.5 − taille × 0.4 : les gros blobs passent devant.
- **Fragment** :
  - couleur de base = palette en boucle évaluée à phase / 2π + shift ; quatre segments, chacun mélangé par smoothstep(0.15, 0.85) pour garder des bandes nettes ;
  - lumière enveloppée : 0.2 + 0.8 × borne((n·l + 0.45) / 1.45), lumière en haut à gauche devant ;
  - spéculaire Blinn-Phong puissance 24 × gloss ;
  - bord assombri : mix(1, smoothstep(0, 0.55, n·v), rim) ;
  - reflet rasant : (1 − n·v)³ × 0.25 × base.
- **Rendu** : test de profondeur LESS, pas de culling, pas de blending, effacement transparent. Un draw par blob avec ses uniformes. Le fond reste en CSS.
- **Boucle CPU par blob** :
  - horloge propre, initialisée à index × 3.7 ;
  - survol : distance pointeur-centre < 1.05 × rayon ; valeur lissée (taux 2.5/s) ;
  - horloge += dt × vitesse globale × vitesse du blob × (1 + survol × (stir − 1)) ;
  - rayon × (1 + survol × swell) ;
  - parallaxe : décalage = −pointeur lissé (taux 3/s, normalisé −1 à 1) × parallax × hauteur × proximité, avec proximité = borne(taille / 0.35, 0.2, 1.4) ;
  - flottement vertical sin(0.5 t + graine) × bob × hauteur.

### Interaction et accessibilité

- Canvas `aria-hidden` ; `role="img"` seulement si un `label` est fourni (sinon le contenu enfant porte le sens).
- Les blobs écoutent le pointeur sans le capturer : les enfants reçoivent les clics.
- `prefers-reduced-motion` : vitesse à zéro, les blobs se figent ; la parallaxe au pointeur reste.
- IntersectionObserver : rendu suspendu hors écran.
- Perte de contexte WebGL gérée par reconstruction.
- Repli sans WebGL : disques en dégradé radial des quatre couleurs de la palette, positionnés et dimensionnés en unités de conteneur.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance, et écrire `gl.js`.
2. Générer la sphère UV (positions et indices) et le renderer (profondeur, sans culling, un draw par blob, perte de contexte).
3. Écrire le vertex shader : bruit de gradient, repère torsadé, champ, normale par voisins, inclinaison, projection orthographique.
4. Écrire le fragment shader : palette bouclée lissée, lumière enveloppée, spéculaire, bord, reflet.
5. Écrire le composant : fusion avec `blobDefaults`, horloges par blob, survol, gonflement, parallaxe, flottement, contenu enfant.
6. Critères de fin : les bandes alternent clair et sombre avec des creux ombrés ; elles ondulent et spiralent ; le blob survolé accélère visiblement ; les gros blobs passent devant et bougent plus en parallaxe ; un bouton posé par-dessus reste cliquable.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne pas calculer les normales analytiquement ni dans le fragment : sans reconstruction, la lumière ignore les crêtes.
- Ne pas activer le culling : le maillage inversé change d'enroulement, le test de profondeur suffit.
- Ne jamais appeler `loseContext()` au nettoyage (React StrictMode).
- L'uniforme tableau peut s'appeler `uStops[0]` selon le pilote : chercher les deux noms.
- Rester sous 65535 sommets si l'on densifie la sphère.
- Petite incohérence de commentaires dans l'original : un passage dit qu'une boucle de palette couvre deux bandes, le shader dit une bande par tour. C'est le shader qui fait foi.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: st-shader-halftone
titre: "Shader Halftone"
axe: 3d-shaders
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, brutal, technique]
dependances: []
poids_js_kb: 4
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/shaders"
---

# Shader Halftone

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/shaders). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Famille de cinq fonds animés WebGL2 qui impriment un champ de bruit déformé en points de trame tournés, dont l'aire suit la tonalité. Boucle parfaite de 20 s, un seul moteur commun : seules la palette, la graine et la saturation changent d'une variante à l'autre.

## Quand l'utiliser

- Famille de cinq fonds animés WebGL2 qui impriment un champ de bruit déformé en points de trame tournés, dont l'aire suit la tonalité. Boucle parfaite de 20 s, un seul moteur commun : seules la palette, la graine et la saturation changent d'une variante à l'autre.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Le moteur commun

#### Composant React

- Un seul fichier client (`"use client"`), aucune dépendance hors React : ni three.js, ni texture, ni image. Tout est calculé dans le fragment shader.
- Props : `className`, `style`, `speed` (multiplicateur de vitesse, défaut 1), `maxDpr` (plafond du ratio de pixels, défaut 2).
- Rendu : un `<canvas>` en bloc, 100 % largeur et hauteur, `aria-hidden="true"`. Le parent doit avoir une hauteur ; usage typique en fond absolu derrière un titre (`absolute inset-0 -z-10`).
- Contexte `webgl2` demandé sans alpha, sans antialias, sans profondeur ni stencil, en `high-performance`. Si WebGL2 manque, le composant ne fait rien.
- Géométrie : un seul triangle plein écran. Le vertex shader déduit les sommets de `gl_VertexID` ; un VAO vide est lié, trois sommets dessinés.
- Constantes JS : `PERIOD` (durée de la boucle en secondes), `SEED` (graine entière), `BLUR` (rayon de flou en fraction de la hauteur ; 0 désactive tout le chemin hors écran).
- Uniformes envoyés à chaque image : `u_resolution`, `u_time` (progression fois période), `u_progress` (0 à 1 sur la boucle), `u_period`, `u_seed`.
- Boucle : `requestAnimationFrame`, temps écoulé fois `speed`, modulo `PERIOD`, divisé par `PERIOD`.
- Pause hors écran : un `IntersectionObserver` (seuil 0) arrête la boucle. À la reprise, l'horloge est recalée pour ne pas sauter en avant du temps passé hors champ.
- Mouvement réduit : si `prefers-reduced-motion: reduce`, on dessine une seule image à progression 0 et on s'arrête. Le changement de préférence est écouté en direct.
- Redimensionnement : un `ResizeObserver` recalcule la taille en pixels (taille CSS fois ratio plafonné, arrondie, minimum 1) et redessine l'image fixe si la boucle est arrêtée.
- Nettoyage complet au démontage : boucle, observateurs, écouteur, programmes, VAO, textures et framebuffers.
- Flou optionnel : passe gaussienne séparable (horizontale puis verticale) sur deux cibles hors écran, nombre de taps proportionnel au rayon (4 à 48), puis re-dither ordonné en sortie pour éviter le banding. Ici `BLUR = 0` pour tous les membres, donc ce chemin n'est jamais compilé.

#### Bibliothèque partagée du shader

Commune à toute la gamme Scrolltide (identique dans les familles flame et mesh) :

- Hachage entier sur `uvec4` (pas de hash flottant en `fract`, qui dégénère sur les grandes coordonnées et produit des blocs carrés). Biais de 0x8000 sur les indices pour éviter les négatifs.
- Bruit de valeur 4D à 16 coins, interpolation quintique, sortie environ -1 à 1.
- fbm à octaves : gain 0,5, lacunarité 2, décalage de 19,19 par octave, et rotation du seul plan xy entre octaves (matrice 0,8 / 0,6) pour casser la grille. Les axes z et w portent la boucle.
- Boucle parfaite : la progression parcourt un cercle de rayon `LOOP_RADIUS` dans les deux dimensions supplémentaires du bruit. Après une période, le point d'échantillonnage revient exactement au départ. La progression passe par `fract` pour que 1 et 0 donnent des flottants identiques.
- Couleur : saturation par luminance Rec. 709, contraste autour de 0,5, vignette radiale douce.
- Grain statique (hash par pixel, sans temps) pour rester léger à l'encodage vidéo. Dither Bayer 8×8 disponible, mais la famille halftone ne l'utilise pas.

#### Algorithme du fragment shader

1. Grille de trame : on tourne les coordonnées pixel de `ANGLE` radians, puis on les divise par `DOT` pour obtenir une cellule par point. La position dans la cellule est recentrée sur zéro.
2. Échantillonnage au centre de cellule : on ramène le centre de la cellule en espace pixel (rotation inverse), puis en coordonnées centrées et normalisées par la hauteur, multipliées par `SCALE`. La graine décale ce point (environ 5,5 et 3,2 fois `u_seed`). Tous les pixels d'une cellule lisent donc la même tonalité : le point sort rond et uniforme.
3. Champ « marée » : deux fbm à 2 octaves donnent un vecteur de déformation ; on échantillonne un fbm à `OCTAVES` octaves au point déformé par `WARP` fois ce vecteur ; on multiplie par `FIELD_GAIN` et on ajoute 0,5. Résultat borné entre 0 et 1.
4. Rayon du point : racine carrée de la tonalité, fois 0,5, fois `DOT_SIZE`. La racine fait suivre l'aire du point à la tonalité, comme une vraie presse.
5. Encre : masque lissé sur environ 1,5 pixel (exprimé en unités de grille) entre le rayon et la distance au centre de cellule.
6. Couleurs : le papier mélange `PAL_0` vers `PAL_1` selon la tonalité ; l'encre mélange `PAL_2` vers `PAL_3`. On compose papier et encre par le masque.
7. Rehaut : au-delà de `HILIGHT`, on glisse vers `PAL_4` avec une force maximale `HILIGHT_GAIN`.
8. Post : saturation, contraste, vignette si activée, puis grain. Pas de dither ordonné : deux motifs réguliers superposés produiraient du moiré.

#### Rôle des paramètres `#define` et valeurs de la famille

| Paramètre | Rôle | Valeur (tous) |
|---|---|---|
| `PAL_0`, `PAL_1` | papier clair, puis papier teinté | voir variantes |
| `PAL_2`, `PAL_3` | encre des tons faibles, puis des tons forts | voir variantes |
| `PAL_4` | rehaut dans les pics | voir variantes |
| `SCALE` | zoom du champ (plus grand = formes plus petites) | 1.15 |
| `LOOP_RADIUS` | ampleur du changement sur une boucle | 0.65 |
| `DOT` | pas de la grille en pixels | 9.0 |
| `DOT_SIZE` | rayon maximal relatif du point | 1.35 |
| `ANGLE` | rotation de la trame (rad, environ 15°) | 0.26 |
| `OCTAVES` | détail du champ principal | 4 |
| `WARP` | force de la déformation | 1.40 |
| `FIELD_GAIN` | amplitude de la tonalité | 1.45 |
| `HILIGHT` | seuil de départ du rehaut | 0.82 |
| `HILIGHT_GAIN` | force maximale du rehaut | 0.55 |
| `SATURATION` | saturation finale | 1.04 (mono : 1.00) |
| `CONTRAST` | contraste final | 1.02 |
| `VIGNETTE_ON` | vignette active | 0 |
| `VIGNETTE`, `VIGNETTE_SOFT` | force et douceur si activée | 0.18, 0.60 |
| `GRAIN`, `GRAIN_SCALE` | amplitude et taille du grain | 0.030, 1.0 |

Constantes JS communes : `PERIOD = 20`, `BLUR = 0`.

### Variantes

#### Halftone Tide (`halftone-tide`)

Rendu visé : marée lente en points de trame, encre bleu nuit sur papier crème, avec des points rouges dans les tons forts et un rehaut jaune. Le grand classique sérigraphie rétro.

- Palette : `PAL_0` #F3ECE0, `PAL_1` #EFE2CC, `PAL_2` #1A2440, `PAL_3` #E2452F, `PAL_4` #FFD23F.
- `SEED = 1`. Aucun autre écart.

#### Halftone Sun (`halftone-sun`)

Rendu visé : sérigraphie orange brûlant sur papier chaud, la variante la plus bruyante.

- Palette : `PAL_0` #FFF4E0, `PAL_1` #FFE9C4, `PAL_2` #A32D0C, `PAL_3` #EF6F26, `PAL_4` #FFD23F.
- `SEED = 18`. Aucun autre écart.

#### Halftone Mono (`halftone-mono`)

Rendu visé : encre noire sur papier blanc cassé, façon papier journal avec une marée qui coule dessous. Rehaut gris moyen.

- Palette : `PAL_0` #F7F5F1, `PAL_1` #ECE9E3, `PAL_2` #111111, `PAL_3` #3D3D3D, `PAL_4` #9A9A9A.
- `SEED = 10`.
- `SATURATION = 1.00` : seul membre sans boost de saturation, logique pour un rendu monochrome.

#### Halftone Forest (`halftone-forest`)

Rendu visé : encre vert profond sur feuille vert pâle, avec une surimpression vert citron dans les pics.

- Palette : `PAL_0` #EEF3E4, `PAL_1` #DFE9D0, `PAL_2` #16341F, `PAL_3` #2F7A44, `PAL_4` #B8E04B.
- `SEED = 25`. Aucun autre écart.

#### Halftone Cyan (`halftone-cyan`)

Rendu visé : bleu process sur papier blanc, avec un rehaut magenta qui évoque un défaut de repérage d'impression offset.

- Palette : `PAL_0` #FFFFFF, `PAL_1` #EEF6FF, `PAL_2` #0B3D91, `PAL_3` #00A3D9, `PAL_4` #FF5CAE.
- `SEED = 5`. Aucun autre écart.

### Reconstruire avec un agent

1. Écrire un composant React client unique `components/Halftone<Nom>.tsx`, sans dépendance, qui crée un contexte WebGL2 sans alpha ni antialias.
2. Coder le triangle plein écran par `gl_VertexID`, avec un VAO vide et trois sommets.
3. Écrire la bibliothèque partagée : hash entier `uvec4`, bruit de valeur 4D quintique, fbm avec rotation xy entre octaves, cercle de boucle dans zw, saturation, contraste, vignette, grain statique.
4. Écrire le fragment halftone selon les huit étapes ci-dessus, en exposant chaque paramètre en `#define`.
5. Injecter la palette de la variante (hex convertis en vec3 0-1) et les valeurs du tableau.
6. Brancher la boucle `requestAnimationFrame` sur `PERIOD = 20`, la progression 0-1 et la graine.
7. Ajouter `IntersectionObserver` (pause et recalage d'horloge), `ResizeObserver` (taille plafonnée par `maxDpr`) et `prefers-reduced-motion` (image fixe à progression 0).
8. Nettoyer toutes les ressources GL et les observateurs au démontage.

Critères de fin :

- Points ronds et nets, d'une taille unique par cellule, sur une grille visiblement inclinée.
- Les tons moyens ne paraissent pas trop clairs (aire proportionnelle à la tonalité).
- Aucun saut visible entre la dernière image et la première après 20 s.
- Aucun moiré ni bloc carré sur un écran 1080p ou retina.
- Animation stoppée hors écran et en mouvement réduit, sans erreur console.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Échantillonner la tonalité par pixel au lieu du centre de cellule : chaque point devient une tache floue de champ, et l'effet trame disparaît.
- Utiliser le rayon proportionnel à la tonalité, sans racine carrée : les tons moyens sortent beaucoup trop clairs.
- Laisser la grille droite (`ANGLE` à 0) : ça lit comme une moustiquaire, pas comme de l'imprimé.
- Ajouter un dither ordonné par-dessus la trame : moiré garanti.
- Utiliser un hash flottant classique en `fract` : il dégénère aux grandes coordonnées des octaves hautes et dessine des coutures carrées.
- Faire dériver le bruit en ligne droite pour l'animer : la boucle ne se referme jamais. Il faut le cercle dans les dimensions 3 et 4.
- Animer le grain avec le temps : alourdit énormément une éventuelle vidéo H.264 sans gain visible.
- Les cinq originaux sont identiques hors palette, graine et saturation de mono ; ne pas chercher d'autre différence.
- Les originaux exigent une copie octet pour octet ; cette recette décrit seulement le principe, une reconstruction donnera un rendu proche mais pas identique au pixel.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

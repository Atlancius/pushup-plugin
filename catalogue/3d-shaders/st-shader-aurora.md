---
id: st-shader-aurora
titre: "Shader Aurora"
axe: 3d-shaders
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, futuriste, organique]
dependances: []
poids_js_kb: 4
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/shaders"
---

# Shader Aurora

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/shaders). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Famille de cinq fonds animés WebGL2 en rideaux d'aurore : six bandes verticales gaussiennes qui ondulent selon la hauteur, additionnées sur un ciel sombre puis compressées par un roll-off. Boucle de 12 s, sans flou ; palette, graine, INTENSITY et ROLLOFF changent d'un membre à l'autre.

## Quand l'utiliser

- Famille de cinq fonds animés WebGL2 en rideaux d'aurore : six bandes verticales gaussiennes qui ondulent selon la hauteur, additionnées sur un ciel sombre puis compressées par un roll-off. Boucle de 12 s, sans flou ; palette, graine, INTENSITY et ROLLOFF changent d'un membre à l'autre.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Le moteur commun

#### Composant React

- Un seul fichier `components/<Nom>.tsx`, directive `"use client"`, export par défaut, aucune dépendance hors React, aucune texture.
- Props : `className`, `style`, `speed` (défaut 1), `maxDpr` (défaut 2).
- Rendu : un `<canvas>` bloc, 100 % × 100 %, `aria-hidden="true"`. Le parent fixe la hauteur. Usage type : `absolute inset-0 -z-10` derrière un titre.
- Contexte `webgl2` sans alpha, antialias, profondeur ni stencil, préférence haute performance. Sans WebGL2, rien ne s'affiche.
- Constantes de module : `PERIOD = 12` (secondes), `SEED` (par membre), `BLUR = 0`.

#### Géométrie et boucle

- Triangle plein écran déduit de `gl_VertexID`, VAO vide, `drawArrays` de trois sommets.
- Progression = (temps × speed) mod `PERIOD` / `PERIOD`. Uniformes : `u_resolution`, `u_time`, `u_progress`, `u_period`, `u_seed`.
- `IntersectionObserver` (seuil 0) pour arrêter hors écran, horloge recalée modulo la période à la reprise.
- Mouvement réduit : boucle arrêtée, image fixe à la progression 0, préférence écoutée en direct.
- `ResizeObserver` : taille en pixels = taille CSS × min(devicePixelRatio, maxDpr), redessin de l'image 0 si à l'arrêt.
- Démontage : programmes, VAO, observateurs libérés.

#### Pas de flou

- Avec `BLUR = 0`, le programme de flou n'est pas compilé et aucune texture hors écran n'est créée. La scène est dessinée directement à l'écran. Le code du flou séparable reste présent dans le fichier mais inactif ; il est décrit dans la recette metal.

#### Bibliothèque partagée du fragment shader

- Hachage entier (uint) sur coins de grille entiers, biais 0x8000.
- Bruit de valeur 4D quintique, fBm avec rotation du plan xy entre octaves, décalage 19.19, lacunarité 2, gain 0.5.
- Boucle sans couture : les dimensions zw du bruit parcourent un cercle de rayon `LOOP_RADIUS`, angle 2π × fract(progress).
- Saturation Rec. 709, contraste autour de 0.5, vignette radiale, grain et dither Bayer 8×8 statiques.
- La rampe cinq couleurs de la bibliothèque n'est pas utilisée par cette famille.

#### Algorithme aurora, étape par étape

1. Coordonnées centrées, hauteur normalisée à 1, multipliées par `SCALE`. La graine ne décale pas le plan ici.
2. Point de boucle sur le cercle de rayon `LOOP_RADIUS`.
3. Quatre couleurs de lumière : `PAL_1` à `PAL_4`. `PAL_0` est le ciel.
4. Six rideaux, indexés 0 à 5. Pour chacun :
   - Position de repos : six emplacements répartis régulièrement sur la largeur (centre de chaque sixième, ramené de -1 à 1), multipliés par `BAND_SPREAD`, puis décalés d'un hachage de (index, graine) centré et multiplié par `JITTER`. Tirer la position directement du hachage regrouperait souvent les rideaux et laisserait un tiers d'écran noir.
   - Ondulation : un fBm à trois octaves échantillonné le long de y (y × `BAND_FREQ`, index × 11), multiplié par `SWAY`. Comme il dépend de la hauteur, le rideau se penche et se plie en montant au lieu de glisser d'un bloc.
   - Bande : gaussienne de la distance horizontale au centre ondulé, largeur `WIDTH`.
   - Fondu vertical : (1 − uv.y) puissance `FADE`. Plus lumineux en bas, il se dissout vers le haut.
   - Filaments : 1 + `FILAMENT` × fBm à deux octaves (x × 6, y × 1.5 + index × 5). Ce sont des stries verticales fines.
   - Contribution : couleur (index modulo 4) × bande × fondu × filaments, ajoutée à l'accumulateur.
5. Lumière totale × `INTENSITY`.
6. Roll-off : lumière / (1 + lumière × `ROLLOFF`). On compresse au lieu de borner, pour que les croisements restent colorés au lieu de virer au blanc.
7. Couleur = `PAL_0` + lumière. L'addition, et non le mélange, rend les croisements plus vifs, comme une vraie aurore.
8. Post : saturation, contraste, vignette, grain, dither.

#### Rôle des paramètres `#define`

| Paramètre | Valeur typique | Rôle |
|---|---|---|
| `PAL_0` | voir membres | Couleur du ciel, base de l'addition |
| `PAL_1` à `PAL_4` | voir membres | Couleurs des rideaux, en cycle sur les six bandes |
| `SCALE` | 1.00 | Zoom global |
| `LOOP_RADIUS` | 0.70 | Ampleur du mouvement sur une boucle |
| `BAND_SPREAD` | 1.40 | Étalement horizontal des six rideaux |
| `BAND_FREQ` | 0.55 | Fréquence verticale de l'ondulation |
| `SWAY` | 0.30 | Amplitude de l'ondulation latérale |
| `WIDTH` | 0.16 | Largeur de chaque rideau |
| `FADE` | 0.60 | Vitesse du fondu vers le haut |
| `FILAMENT` | 0.90 | Force des stries verticales |
| `INTENSITY` | 1.55 à 2.60 | Gain de la lumière avant roll-off |
| `ROLLOFF` | 0.40 à 0.95 | Compression des hautes lumières, plus haut = plus doux |
| `JITTER` | 0.35 | Décalage aléatoire de la position de repos |
| `SATURATION` | 1.08 | Saturation finale |
| `CONTRAST` | 1.02 | Contraste final |
| `VIGNETTE_ON` | 1 | Active la vignette |
| `VIGNETTE` / `VIGNETTE_SOFT` | 0.30 / 0.70 | Force et douceur, la plus forte des trois familles |
| `GRAIN` / `GRAIN_SCALE` | 0.040 / 1.0 | Grain statique |
| `DITHER_LEVELS` / `DITHER_SCALE` | 16.0 / 1.0 | Quantification et taille de trame |

### Les membres

#### Aurora Solar

- Fichier `components/AuroraSolar.tsx`, composant `AuroraSolar`.
- Rendu visé : lumière ambrée qui monte dans un ciel presque noir, plus proche d'un incendie lointain que d'une aurore polaire.
- Ciel `#100802`. Rideaux : `#FFB347`, `#FF7A1A`, `#FFD88A`, `#FFF0C9`.
- Graine 14. Différences : `INTENSITY 1.75`, `ROLLOFF 0.85`.

#### Aurora Rose

- Fichier `components/AuroraRose.tsx`, composant `AuroraRose`.
- Rendu visé : rideaux rose et magenta sur un ciel prune, le côté chaud de la même nuit.
- Ciel `#0D0510`. Rideaux : `#FF5C8A`, `#C94BD8`, `#FF9EC4`, `#FFD6E8`.
- Graine 9. Différences : `INTENSITY 1.80`, `ROLLOFF 0.80`.

#### Aurora Noir

- Fichier `components/AuroraNoir.tsx`, composant `AuroraNoir`.
- Rendu visé : la même lumière sans couleur, portée seulement par le dither.
- Ciel `#050505`. Rideaux : `#D8D8D8`, `#8A8A8A`, `#FFFFFF`, `#B4B4B4`.
- Graine 6. Différences : `INTENSITY 1.55`, `ROLLOFF 0.95` (le plus doux), `SATURATION 1.00`.

#### Aurora Ice

- Fichier `components/AuroraIce.tsx`, composant `AuroraIce`.
- Rendu visé : rideaux bleu froid et blanc, presque sans couleur, le plus propre de la série.
- Ciel `#030A14`. Rideaux : `#7FE8FF`, `#3F9CFF`, `#CFEFFF`, `#FFFFFF`.
- Graine 21. Différences : `INTENSITY 1.60`, `ROLLOFF 0.90`.

#### Aurora Veil

- Fichier `components/AuroraVeil.tsx`, composant `AuroraVeil`.
- Rendu visé : rideaux vert et violet penchés sur un ciel presque noir, plus vifs là où ils se croisent. Assez lent pour rester derrière un titre. C'est le membre de référence.
- Ciel `#04060D`. Rideaux : `#31E0A8`, `#2F7DE0`, `#A24DE8`, `#57F0D8`.
- Graine 4. Différences : `INTENSITY 2.60` (le plus fort), `ROLLOFF 0.40` (le plus dur).

### Reconstruire avec un agent

1. Créer le composant React client, son canvas, ses quatre props et le contexte WebGL2.
2. Écrire le vertex shader du triangle plein écran et lier un VAO vide.
3. Écrire la bibliothèque : hachage entier, bruit 4D, fBm bouclé, saturation, contraste, vignette, grain et dither.
4. Écrire le fragment : boucle de six rideaux avec position régulière plus jitter, ondulation dépendant de y, bande gaussienne, fondu vertical, filaments, accumulation additive.
5. Appliquer `INTENSITY`, le roll-off, l'addition au ciel, puis le post.
6. Placer les `#define` de la table, puis la palette, la graine, `INTENSITY` et `ROLLOFF` du membre.
7. Garder `BLUR = 0` : pas de chaîne hors écran.
8. Brancher boucle, pause hors écran, mouvement réduit, redimensionnement, nettoyage.

Critères de fin :

- L'image à la progression 1 est identique à celle de la progression 0.
- Six rideaux répartis sur toute la largeur, sans zone noire d'un tiers d'écran.
- Les rideaux se plient en montant, ils ne glissent pas en bloc.
- Les croisements sont plus lumineux et restent colorés.
- Lumière plus forte en bas, dissoute vers le haut.
- Pause hors écran, image fixe avec mouvement réduit.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Mélanger les rideaux au lieu de les additionner : les croisements tirent vers le gris.
- Borner la lumière au lieu du roll-off : les cœurs deviennent blancs dès que deux rideaux se croisent.
- Tirer la position de repos uniquement du hachage : la plupart des graines regroupent les rideaux.
- Faire dépendre l'ondulation du temps seul : on obtient une bande floue qui coulisse, pas une aurore.
- Quatre rideaux au lieu de six : l'écran est surtout vide et l'aurore ressemble à un trait de néon isolé.
- Le fondu suit l'origine bas-gauche de WebGL (uv.y = 0 en bas). Inverser l'axe met la lumière en haut.
- Avec `FILAMENT 0.90`, le facteur de filament peut passer sous 0 quand le fBm approche -1. La lumière devient alors légèrement négative par endroits. Le contraste borne le résultat, mais il ne faut pas pousser `FILAMENT` au-delà de 1.
- La graine passe par `hash21`, qui tronque. Elle doit rester entière, sinon deux graines proches donnent le même placement.
- Écart notes/code : le commentaire d'en-tête du shader s'intitule « Aurora Veil » dans les cinq fichiers. C'est l'en-tête de famille.
- Écart notes/code : dans Aurora Noir, les couleurs ne sont pas rangées du sombre au clair (`PAL_3` blanc, `PAL_4` gris). Sans rampe, ce n'est pas un bug : l'ordre décide seulement quel rideau prend quel gris.
- `JITTER` est déclaré après les paramètres de dither dans la liste des `#define`, alors qu'il est utilisé plus haut dans le calcul. Ça marche, mais il est facile de l'oublier en reconstruisant.
- L'original exige une copie à l'octet près. Cette consigne vise le générateur, pas la recette.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

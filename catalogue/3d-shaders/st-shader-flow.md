---
id: st-shader-flow
titre: "Shader Flow"
axe: 3d-shaders
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [organique, cinematique, futuriste]
dependances: []
poids_js_kb: 4
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/shaders"
---

# Shader Flow

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/shaders). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

Un fond plein cadre fait de voiles de couleur qui se plient lentement dans un quasi-noir. La majeure partie de l'image reste sombre ; la couleur se lit comme de la lumière derrière le voile, pas comme de la peinture. Des éclats clairs apparaissent sur les crêtes, là où le flux s'accumule. Un grain fixe et une trame ordonnée assez grossière donnent un aspect imprimé plutôt qu'un dégradé lisse.

C'est la colonne vertébrale de la famille « gradient » de Scrolltide. Les cinq variantes partagent la même géométrie et ne diffèrent que par la palette, la graine et, pour la version grise, la saturation.

## Quand l'utiliser

- Famille de cinq fonds animés WebGL2 à base de bruit fractal replié deux fois sur lui-même (domain warping), qui donne des nappes liquides presque noires éclairées par endroits. Même moteur et mêmes réglages pour les cinq ; seuls la palette, la graine et parfois la saturation changent. Boucle parfaite de 30 s, pause hors écran, image fixe en mouvement réduit.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Le moteur commun

#### Composant React

- Un seul fichier `components/<Nom>Flow.tsx`, directive `"use client"`, sans aucune dépendance hors React (pas de three.js, pas de texture).
- Export par défaut d'un composant qui rend un `<canvas>` en `display: block`, 100 % × 100 %, `aria-hidden="true"`. Le parent doit avoir une hauteur ; usage typique : canvas en `absolute inset-0 -z-10` derrière un titre.
- Props : `className`, `style`, `speed` (multiplicateur de vitesse, défaut 1), `maxDpr` (plafond de densité de pixels, défaut 2).
- Constantes de module : `PERIOD = 30` (secondes), `SEED` (propre à chaque variante), `BLUR = 0`.
- Contexte `webgl2` sans alpha, sans antialias, sans depth ni stencil, en `powerPreference: "high-performance"`. Sans WebGL2, le composant ne rend rien de plus que le canvas vide.

#### Géométrie

- Un triangle plein écran sans tampon de sommets : le vertex shader tire les coordonnées des bits de `gl_VertexID`. Un VAO vide est lié, on dessine 3 sommets.

#### Boucle et cycle de vie

- `progress` = temps écoulé (× `speed`) modulo `PERIOD`, divisé par `PERIOD`.
- Uniformes : `u_resolution`, `u_time` (= progress × période), `u_progress`, `u_period`, `u_seed`. Le fragment n'utilise en pratique que la résolution, la progression et la graine.
- Taille du canvas = taille CSS × min(devicePixelRatio, maxDpr), arrondie, au moins 1 px. Un `ResizeObserver` redimensionne et redessine l'image 0 si l'animation est arrêtée.
- Pause hors écran par `IntersectionObserver` (seuil 0). À la reprise, l'horloge est recalée modulo la période pour éviter un saut.
- Mouvement réduit : avec `prefers-reduced-motion: reduce`, la boucle s'arrête et une seule image à progress 0 est dessinée. La préférence est suivie en direct.
- Démontage : arrêt de la boucle, déconnexion des observers, suppression des programmes, du VAO, des textures et des framebuffers.

#### Flou optionnel

- Un flou gaussien séparable en deux passes (jusqu'à 97 prises, rayon = `BLUR` × hauteur, re-trame en sortie) est prévu mais ne s'active que si `BLUR > 0`. Dans toute la famille Flow, `BLUR = 0` : on peut l'omettre.

#### Bibliothèque partagée du fragment shader

Identique à celle de la famille Swirl :

- Hachage entier sur `uvec4` (mélange de type murmur, biais 0x8000), pour éviter les blocs carrés des hachages flottants.
- Bruit de valeur 4D, 16 coins, interpolation quintique, sortie environ -1..1.
- fBm 4D : lacunarité 2, gain 0,5, rotation du plan xy par la matrice (0,8 ; 0,6 ; -0,6 ; 0,8) et décalage de 19,19 à chaque octave ; z et w ne tournent pas.
- `loopAxis` : point sur un cercle de rayon `LOOP_RADIUS` dans les dimensions z et w, angle 2π × fract(progress). C'est ce qui rend l'image N identique à l'image 0.
- Rampe à cinq teintes par `smoothstep` entre `STOP_1..4`, saturation (luminance Rec. 709), contraste autour de 0,5, vignette radiale, grain fixe par pixel, trame Bayer 8×8.

#### Algorithme du fragment Flow, étape par étape

1. Coordonnées centrées, hauteur normalisée à 1, multipliées par `SCALE`, puis décalées de (seed × 13,37 ; seed × 7,71).
2. Point de boucle calculé avec `LOOP_RADIUS`.
3. Premier warp : deux fBm bouclés de `OCT_WARP` octaves, l'un au point, l'autre décalé de (5,20 ; 1,30), forment un champ vectoriel q.
4. Second warp, nourri par le premier : deux fBm bouclés au point + `WARP_A` × q, décalés de (1,70 ; 9,20) et (8,30 ; 2,80), forment un champ r. C'est cette étape qui fait « couler » le bruit au lieu de le faire bouillir.
5. Champ final : un fBm bouclé de `OCT_BASE` octaves au point + `WARP_B` × r.
6. Mise en forme : valeur × `FIELD_GAIN` + 0,5, bornée à 0..1, puis élevée à la puissance `GAMMA`. Le gain étale un bruit qui reste naturellement serré autour de 0 ; le gamma enfonce les tons moyens pour garder les deux tiers du cadre vraiment sombres.
7. Éclats : on ajoute la longueur de r × `FLOW_W`. Les zones claires tombent ainsi sur les crêtes du flux.
8. Couleur par la rampe à cinq teintes.
9. Saturation, contraste, vignette (seulement si `VIGNETTE_ON`), puis grain, puis trame, dans cet ordre. Alpha 1.

#### Rôle des paramètres `#define` (valeurs de la famille)

- `PAL_0` à `PAL_4` : les cinq teintes, du quasi-noir au presque blanc.
- `SCALE 0.95` : zoom du motif.
- `LOOP_RADIUS 0.85` : amplitude du mouvement sur une période.
- `OCT_WARP 3` : octaves des deux warps.
- `OCT_BASE 4` : octaves du champ final.
- `WARP_A 1.90` : force du premier repli (q vers r).
- `WARP_B 2.30` : force du second repli (r vers le champ final).
- `FIELD_GAIN 1.75` : étalement du champ avant la rampe.
- `GAMMA 1.35` : assombrissement des tons moyens.
- `FLOW_W 0.09` : intensité des éclats sur les crêtes.
- `STOP_1..4` : 0.30, 0.50, 0.72, 0.99. Le dernier seuil très haut réserve le blanc aux crêtes.
- `SATURATION 0.98`, `CONTRAST 1.02`.
- `VIGNETTE_ON 0` (désactivée), `VIGNETTE 0.25`, `VIGNETTE_SOFT 0.55` (inutilisés tant que la vignette est coupée).
- `GRAIN 0.055`, `GRAIN_SCALE 1.0`.
- `DITHER_LEVELS 12.0`, `DITHER_SCALE 1.0`.

### Les shaders de la famille

Sauf mention contraire, chaque variante reprend toutes les valeurs ci-dessus, avec `PERIOD = 30`.

#### Orchid Flow (`OrchidFlow`)

- Rendu : voiles violets éclairés par derrière, qui se replient dans un quasi-noir.
- Palette : `#08040d`, `#2e0f45`, `#8226b5`, `#d962d9`, `#ffe2fb`.
- Graine : 29.
- Paramètres différents : aucun. Sert de référence pour les valeurs ci-dessus.

#### Magma Flow (`MagmaFlow`)

- Rendu : les mêmes nappes, version brûlante : roche noire, veines rouges, croûte claire.
- Palette : `#080302`, `#3d0a04`, `#c02616`, `#f2761e`, `#ffe3a8`.
- Graine : 7.
- Paramètres différents : aucun.

#### Jade Flow (`JadeFlow`)

- Rendu : eau vert-noir traversée de lueurs jade.
- Palette : `#02090a`, `#06332f`, `#0f8a74`, `#4fd6b0`, `#e8fff7`.
- Graine : 16.
- Paramètres différents : aucun.

#### Cobalt Flow (`CobaltFlow`)

- Rendu : nappes bleu profond dans le quasi-noir, avec des éclats blancs là où le flux s'empile. Lecture « imprimée » plus que dégradé.
- Palette : `#01030a`, `#04123f`, `#0b3fd6`, `#4d8dff`, `#eef4ff`.
- Graine : 0.
- Paramètres différents : aucun.

#### Ash Flow (`AshFlow`)

- Rendu : fumée et argent. La version sans couleur, pour un site qui apporte sa propre palette.
- Palette : `#070708`, `#24252a`, `#5f6168`, `#b3b6bd`, `#f6f7f9`.
- Graine : 3.
- Paramètres différents : `SATURATION 1.00` (au lieu de 0.98).

### Reconstruire avec un agent

1. Créer `components/<Nom>Flow.tsx` en client component, sans dépendance, avec les props `className`, `style`, `speed`, `maxDpr`.
2. Écrire le vertex shader du triangle plein écran piloté par `gl_VertexID`, lier un VAO vide.
3. Écrire la bibliothèque : hachage entier, bruit de valeur 4D quintique, fBm 4D avec rotation xy, `loopAxis` avec `fract`, rampe à cinq teintes, saturation, contraste, vignette, grain fixe, trame Bayer 8×8 repliée modulo 2.
4. Écrire le fragment Flow selon les neuf étapes ci-dessus, tous les réglages en `#define` en tête.
5. Coder la boucle `requestAnimationFrame` avec `progress = (t mod 30) / 30` et envoyer les uniformes.
6. Ajouter `ResizeObserver`, `IntersectionObserver` (pause et recalage) et `prefers-reduced-motion` (image fixe à progress 0).
7. Libérer toutes les ressources au démontage.
8. Pour une variante : ne changer que `SEED`, les cinq `PAL_*` et, si gris, `SATURATION`.

Critères de fin :

- Captures à progress 0 et 1 identiques au pixel près.
- Environ deux tiers du cadre restent sombres ; le blanc n'apparaît que sur des crêtes fines.
- Pas de blocs carrés ni de paliers durs, y compris en grande résolution.
- Pause hors écran sans saut à la reprise ; image fixe en mouvement réduit.
- Aucune erreur de compilation shader.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- `FLOW_W` au-delà d'environ 0,15 : la longueur de r dépasse 1, et tout le cadre monte en haut de la rampe.
- Oublier `FIELD_GAIN` : le fBm reste tassé autour de 0 et presque tous les pixels tombent dans deux teintes.
- Un seul warp au lieu de deux : le motif bouillonne au lieu de couler.
- Inverser grain et trame : la trame quantifie d'abord, puis le grain salit les aplats. Grain d'abord, trame ensuite.
- Hachages flottants classiques ou trame Bayer non repliée : blocs carrés et bandes plates en 1080p et au-delà.
- Animer le grain ou la trame : mauvais pour l'encodage vidéo et inutile à l'œil.
- `LOOP_RADIUS` trop grand (au-delà de 1,5 environ) : le mouvement devient agité.
- Écart notes/code : dans les cinq fichiers, le commentaire d'en-tête du shader s'intitule « Cobalt Flow », même pour Orchid, Magma, Jade et Ash. C'est un reste du modèle d'origine, sans effet.
- Écart notes/code : ce commentaire dit que les nombres viennent d'un `meta.json`. Ce fichier n'est pas livré ; tout est figé en `#define`.
- Écart notes/code : la description de Cobalt parle d'une trame « lourde », mais ses réglages (`DITHER_LEVELS 12.0`) sont les mêmes que ceux des quatre autres variantes.
- Les `#define` de vignette existent mais restent inactifs (`VIGNETTE_ON 0`) ; le flou est aussi présent mais inactif (`BLUR = 0`).

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

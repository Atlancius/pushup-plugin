---
id: st-shader-mesh
titre: "Shader Mesh"
axe: 3d-shaders
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [organique, luxe, minimal]
dependances: []
poids_js_kb: 4
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/shaders"
---

# Shader Mesh

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/shaders). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

Un fond plein cadre fait de grands champs de couleur très doux qui glissent les uns dans les autres. Aucun bord net, aucun filament : la seule texture visible est une trame régulière, façon impression, posée sur des dégradés lisses. Le mouvement est lent et revient exactement à son point de départ toutes les 12 secondes. C'est le « cheval de trait » de la bibliothèque : un fond derrière un titre, pas un spectacle.

## Quand l'utiliser

- Famille de 19 fonds animés WebGL2 : cinq taches de couleur qui dérivent sur des cercles, mélangées par pondération inverse à la distance, légèrement déformées par un bruit fractal bouclé, puis tramées (grain statique + dither Bayer 8x8). Moteur et algorithme identiques sur les 19 ; seuls la palette, la graine et, pour trois membres, quelques réglages changent. Boucle parfaite de 12 s.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Le moteur commun

#### Composant React

- Un seul fichier `components/<Nom>.tsx`, directive `"use client"`, aucune dépendance hors React (pas de three.js, pas de texture, pas d'image).
- Il rend un `<canvas>` en `display: block`, 100 % × 100 %, `aria-hidden="true"`. Le parent doit avoir une hauteur ; usage type : canvas en `absolute inset-0 -z-10` sous le contenu.
- Props : `className`, `style`, `speed` (multiplicateur de vitesse, défaut 1), `maxDpr` (plafond du ratio de pixels, défaut 2).
- Constantes de module : `PERIOD` (s), `SEED` (entier), `BLUR` (fraction de la hauteur ; 0 désactive tout le chemin hors écran).
- Contexte `webgl2` demandé sans alpha, sans antialias, sans depth ni stencil, `powerPreference: "high-performance"`. Si WebGL2 manque, le composant ne fait rien (le fond reste celui du parent).

#### Géométrie

- Pas de buffer de sommets : un triangle unique plus grand que l'écran, dont les coins sont calculés depuis `gl_VertexID` (bits 0 et 1). Un VAO vide est lié, puis `drawArrays(TRIANGLES, 0, 3)`.

#### Uniformes

- `u_resolution` (taille du canvas en pixels physiques), `u_progress` (0 à 1 dans la boucle), `u_time` (progress × période), `u_period`, `u_seed`.
- Seuls `u_resolution`, `u_progress` et `u_seed` servent vraiment dans le fragment shader.

#### Boucle et cycle de vie

- À chaque frame : redimensionnement si besoin (taille CSS × dpr plafonné, arrondie, minimum 1), temps écoulé × `speed`, puis progress = reste de la division par la période, ramené à 0-1.
- `IntersectionObserver` (seuil 0) : hors écran, la boucle `requestAnimationFrame` s'arrête.
- À la reprise, l'horloge est recalée modulo la période pour ne pas sauter en avant du temps passé hors écran.
- `prefers-reduced-motion: reduce` : arrêt de la boucle et dessin d'une seule image fixe à progress 0. Le changement de préférence est écouté en direct.
- `ResizeObserver` sur le canvas : redessine l'image 0 si la boucle est arrêtée.
- Nettoyage complet au démontage : programmes, VAO, textures, framebuffers, observateurs, écouteur.

#### Flou optionnel (inactif dans toute la famille)

- Si `BLUR > 0` : rendu dans une texture RGBA8, puis gaussienne séparable en deux passes (horizontale, verticale), rayon = BLUR × hauteur, 4 à 48 taps, sigma ≈ taps / 3, textures en CLAMP_TO_EDGE.
- La dernière passe re-trame sur 128 niveaux pour éviter le banding créé par le flou.
- Les 19 membres ont `BLUR = 0` : ce code est livré mais jamais exécuté.

### L'algorithme du fragment shader

#### Bibliothèque partagée

1. **Hachage entier** : un hash 32 bits sur `uvec4` (multiplications par constantes dorées, xor-shifts), biaisé de 0x8000 pour éviter les indices négatifs. Raison : les hash flottants classiques perdent leur précision aux coordonnées élevées des octaves hautes et produisent des carrés visibles.
2. **Bruit de valeur 4D** : 16 coins, interpolation quintique, sortie environ -1 à 1.
3. **fBm** : jusqu'à 8 octaves, lacunarité 2, gain 0,5, normalisé par la somme des amplitudes. Entre octaves, rotation du plan xy (matrice 0,8 / 0,6) et décalage de 19,19 pour casser la grille. Les axes z et w ne tournent pas.
4. **Boucle parfaite** : les deux dimensions supplémentaires du bruit parcourent un cercle de rayon `LOOP_RADIUS` dont l'angle vaut TAU × fract(progress). Après une période, le point d'échantillonnage revient exactement au départ : pas de fondu, pas de saut. Le `fract` garantit que progress 1 donne les mêmes bits que progress 0.
5. **Orbite** : même astuce dans le plan image, un point qui tourne sur un cercle avec une phase et un nombre de lobes.
6. **Couleur** : saturation par mélange avec la luminance (coefficients Rec. 709), contraste autour de 0,5 avec clamp, vignette radiale optionnelle.
7. **Grain et dither statiques** : aucun des deux ne dépend du temps (sinon l'encodage vidéo explose). Le grain est un hash par pixel. Le dither est un Bayer 8x8 construit récursivement depuis un Bayer 2x2 dont la coordonnée est d'abord ramenée modulo 2 (sinon le calcul perd sa précision vers 1080p et fait des blocs).

#### Le shader Mesh lui-même

1. Coordonnées centrées, corrigées de l'aspect, hauteur normalisée à 1, multipliées par `SCALE`.
2. Calcul du point de boucle (cercle de rayon `LOOP_RADIUS`).
3. **Warp doux** : deux fBm bouclés à 2 octaves seulement (le second décalé d'environ (7,3 ; 2,1)), échantillonnés à `p × WARP_SCALE`, donnent un vecteur ajouté à p avec l'amplitude `WARP`. Deux octaves volontairement : plus de détail créerait des filaments.
4. **Cinq taches** : pour chaque indice i de 0 à 4, une position de base tirée par hash de (i, graine) et (i + 100, graine), ramenée à -1..1 et multipliée par `SPREAD`. Une phase tirée de (i + 200, graine). La tache tourne autour de sa base sur une orbite de rayon `ORBIT`, un tour par période.
5. **Mélange** : poids = 1 / distanceᶠ avec f = `FALLOFF`, distance majorée de 0,001 pour ne jamais diviser par zéro. Couleur = somme pondérée des cinq couleurs de palette / somme des poids.
6. **Post** : saturation (`SATURATION`), contraste (`CONTRAST`), vignette si `VIGNETTE_ON`, grain (`GRAIN`), puis dither (`DITHER_LEVELS`). Le dither vient en dernier : sur des champs aussi lisses, c'est lui qui porte toute la surface.

#### Rôle des paramètres `#define`

- `PAL_0` à `PAL_4` : les cinq couleurs, une par tache (pas de rampe, chaque tache a sa couleur).
- `SCALE` (1,00) : zoom global.
- `LOOP_RADIUS` (0,55) : ampleur du changement du warp sur une boucle ; au-delà d'environ 1,5, ça bout au lieu de couler.
- `SPREAD` (0,95) : dispersion des centres des taches.
- `ORBIT` (0,26) : rayon du trajet de chaque tache.
- `FALLOFF` (3,40) : dureté du mélange ; plus haut, les zones de chaque couleur sont plus franches.
- `WARP_SCALE` (0,70) et `WARP` (0,55) : fréquence et amplitude de la déformation organique.
- `SATURATION` (1,12), `CONTRAST` (1,00).
- `VIGNETTE_ON` (0), `VIGNETTE` (0,20), `VIGNETTE_SOFT` (0,60) : vignette coupée partout.
- `GRAIN` (0,040), `GRAIN_SCALE` (1,0).
- `DITHER_LEVELS` (14,0), `DITHER_SCALE` (1,0).

Les valeurs entre parenthèses sont les valeurs typiques de la famille. Partout : `PERIOD = 12`, `BLUR = 0`.

### Les 19 shaders

#### Mesh Drift — `mesh-drift` (`MeshDrift`)

- Rendu : le modèle de référence. Cinq pastels vifs qui se traversent, surface tramée comme un imprimé. Calme, sans arête.
- Palette : #F4A23C, #F2E04B, #F08FC0, #5EC8E5, #8DDBA4.
- Graine 3. Paramètres typiques.

#### Arctic Mesh — `arctic-mesh` (`MeshArctic`)

- Rendu : bleu glacier et blanc presque désaturés, pensé pour du texte foncé.
- Palette : #CFE4F0, #EEF6FB, #9DC2DA, #FFFFFF, #B8CFE0.
- Graine 53. Paramètres typiques.

#### Blush Mesh — `blush-mesh` (`MeshBlush`)

- Rendu : rose poudré, taupe et crème, à peine présent.
- Palette : #F2D3CC, #FAE8E2, #D9A7A0, #FDF6F3, #C9B2A8.
- Graine 83. Paramètres typiques.

#### Candy Mesh — `candy-mesh` (`MeshCandy`)

- Rendu : rose chewing-gum, bleu ciel, citron et lilas. Le plus sucré.
- Palette : #FF9ECB, #9ED8FF, #FFF07A, #FFD6EA, #C4A8FF.
- Graine 103. Paramètres typiques.

#### Citrus Mesh — `citrus-mesh` (`MeshCitrus`)

- Rendu : citron, citron vert et un cœur orange chaud, avec une touche menthe. Le pastel le plus fort.
- Palette : #F6E14B, #B6E04A, #FFB02E, #FDF6CD, #7FD4A0.
- Graine 59. Paramètres typiques.

#### Digital Lavender — `digital-lavender` (`MeshLavender`)

- Rendu : pervenche et lilas relevés d'un bleu froid. Calme, très tendance.
- Palette : #B9AEE8, #D9D2F5, #8578C9, #EFEAFC, #A3C4F0.
- Graine 43. Paramètres typiques.

#### Dusk Mesh — `dusk-mesh` (`DuskMesh`)

- Rendu : coucher de soleil replié sur lui-même, violet profond sous magenta, rose et une bande basse dorée.
- Palette : #241047, #7A2B8E, #D44F70, #F2994A, #FFD79B.
- Graine 19.
- Écarts : `SPREAD` 0,92, `FALLOFF` 3,60, `WARP` 0,58, `SATURATION` 1,10.

#### Indigo Mesh — `indigo-mesh` (`MeshIndigo`)

- Rendu : indigo et violet en clé basse, pour interfaces sombres.
- Palette : #1B1F4B, #3B3F8C, #6B6FD0, #151735, #A8AEF0.
- Graine 97. Paramètres typiques.

#### Matcha Mesh — `matcha-mesh` (`MeshMatcha`)

- Rendu : vert matcha sur crème et beige.
- Palette : #A9C46C, #D4E0A8, #7D9C47, #F3F0DC, #C9D98F.
- Graine 101. Paramètres typiques.

#### Mint Haze — `mint-haze` (`MintHaze`)

- Rendu : crème et verts verre de mer qui respirent l'un dans l'autre. Le plus discret, fait pour porter du texte.
- Palette : #F6F2E2, #DCEAD0, #9ED7BB, #6EC6CC, #FBF7EC.
- Graine 7.
- Écarts : `SPREAD` 0,98, `FALLOFF` 3,10 (mélange plus fondu), `WARP` 0,50, `SATURATION` 1,05.

#### Mocha Mesh — `mocha-mesh` (`MeshMocha`)

- Rendu : bruns chauds et crème qui se replient ensemble, version la plus calme du « mocha ».
- Palette : #C8A58C, #E6D4C2, #8D6B53, #F4EBE0, #B08968.
- Graine 41. Paramètres typiques.

#### Neon Mesh — `neon-mesh` (`MeshNeon`)

- Rendu : vert acide, rose fluo et cyan sur quasi-noir. Le seul qui crie.
- Palette : #0A0A12, #39FF9E, #FF2E88, #25D5FF, #1A1030.
- Graine 71. Paramètres typiques.

#### Noir Mesh — `noir-mesh` (`NoirMesh`)

- Rendu : la même dérive sans couleur, du graphite au blanc papier, portée entièrement par la trame.
- Palette : #08080A, #F4F4F6, #17171B, #D9D9DE, #5E5E66.
- Graine 13.
- Écarts (le plus modifié) : `SPREAD` 1,05, `ORBIT` 0,30, `FALLOFF` 3,80, `WARP` 0,68, `CONTRAST` 1,14, `GRAIN` 0,055, `DITHER_LEVELS` 10,0 (trame plus visible).

#### Ocean Mesh — `ocean-mesh` (`MeshOcean`)

- Rendu : sarcelle profonde et aqua, froid et lourd.
- Palette : #0D4A5C, #1C8A9E, #5EC8C8, #0A2B38, #B8ECDF.
- Graine 79. Paramètres typiques.

#### Plum Mesh — `plum-mesh` (`MeshPlum`)

- Rendu : prune profonde jusqu'au rose, assez sombre pour du texte blanc.
- Palette : #5C2A4E, #8E3F6B, #C76A95, #F0C2D6, #33162C.
- Graine 61. Paramètres typiques.

#### Rust Mesh — `rust-mesh` (`MeshRust`)

- Rendu : rouille et terre cuite sur sable, chaud et dense.
- Palette : #B5502A, #D98555, #8A3418, #EFD6BD, #6B2412.
- Graine 89. Paramètres typiques.

#### Sage Mesh — `sage-mesh` (`MeshSage`)

- Rendu : sauge, avoine et argile. Neutres terreux, rien ne dépasse.
- Palette : #A8BDA0, #D6DFC9, #7F9B78, #F0EFE2, #C9B9A0.
- Graine 67. Paramètres typiques.

#### Sorbet Mesh — `sorbet-mesh` (`MeshSorbet`)

- Rendu : pêche, corail et crème avec un jaune doux, comme un sorbet qui fond.
- Palette : #FFB59E, #FFD9C0, #F78CA6, #FFF1E4, #FFD166.
- Graine 47. Paramètres typiques.

#### Sunset Mesh — `sunset-mesh` (`MeshSunset`)

- Rendu : orange vers rose vers violet, les vingt dernières minutes de lumière.
- Palette : #FF7B4F, #FFB25C, #E2526F, #8A3FA8, #FFE0A8.
- Graine 73. Paramètres typiques.

### Reconstruire avec un agent

1. Écrire le composant React WebGL2 décrit plus haut : canvas, contexte sans alpha, triangle plein écran via `gl_VertexID`, VAO vide.
2. Brancher la boucle : progress = (temps × speed modulo PERIOD) / PERIOD, pause via IntersectionObserver, recalage de l'horloge à la reprise, image fixe à progress 0 en mouvement réduit, ResizeObserver, nettoyage.
3. Écrire la bibliothèque GLSL : hash entier sur uvec4, bruit de valeur 4D quintique, fBm avec rotation xy et décalage par octave, cercle de boucle avec `fract`.
4. Écrire le shader Mesh : warp 2 octaves, cinq taches (base et phase depuis la graine entière, orbite d'un tour par période), mélange en 1 / dᶠ.
5. Ajouter le post dans l'ordre : saturation, contraste, vignette (désactivée), grain statique, dither Bayer 8x8.
6. Exposer les paramètres en `#define` et injecter la palette d'un membre (hex → vec3 0-1, diviser par 255).
7. Optionnel : le chemin de flou à deux passes, à laisser coupé (`BLUR = 0`).
8. Décliner un membre = changer palette, graine et, au besoin, les quelques réglages listés.

Critères de fin :

- La frame à progress 1 est identique au pixel près à la frame à progress 0 (comparer deux captures).
- Aucune arête, aucun carré visible en 1080p et au-delà ; seule la trame régulière se voit.
- Animation arrêtée hors écran (vérifier que rAF ne tourne plus) et image fixe avec mouvement réduit activé.
- Changer la graine recompose l'image sans toucher aux couleurs.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- **Graine entière obligatoire.** Le hash 2D tronque ses entrées : une graine fractionnaire, ou des clés non entières, donnent la même position à toutes les taches.
- **Hash flottant classique interdit** : il dégénère aux grandes coordonnées et dessine des rectangles qui survivent au warp.
- **Bayer sans modulo 2 préalable** : perte de précision flottante vers 1080p, blocs rectangulaires qui ressemblent à un encodeur cassé.
- **Grain ou dither animés** : à proscrire, ils ruinent la compression vidéo et n'apportent rien à l'œil.
- **Plus de 2 octaves dans le warp** : on perd la douceur qui définit la famille.
- **Distance sans le +0,001** : un pixel pile sur un centre produit un trou noir.
- **`fract` oublié sur l'angle** : cos(TAU) ≠ cos(0) en flottant, l'écart est amplifié par la pondération et crée un saut visible à la jointure.
- **Écart notes/code** : `u_time` et `u_period` sont envoyés mais inutilisés dans le fragment shader ; le flou et la vignette sont livrés mais coupés dans tous les membres.
- **Noms de composant non uniformes** : la plupart suivent `Mesh<Couleur>`, mais `DuskMesh`, `NoirMesh`, `MintHaze`, `MeshDrift` et `MeshLavender` (pour le slug `digital-lavender`) dérogent. Ne pas déduire le nom du fichier depuis le slug.
- **Parent sans hauteur** : le canvas fait 0 px, rien ne s'affiche.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

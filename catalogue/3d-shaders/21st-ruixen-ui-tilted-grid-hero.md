---
id: 21st-ruixen-ui-tilted-grid-hero
titre: "Hero Tilted Grid Hero (Ruixen)"
axe: 3d-shaders
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [futuriste, cinematique, technique]
dependances: []
poids_js_kb: 4
cout_mobile: moyen
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@ruixen.ui/components/tilted-grid-hero"
---

# Hero Tilted Grid Hero (Ruixen)

> Recette importée du catalogue de Jeff Martini, d'après Ruixen (https://21st.dev/@ruixen.ui/components/tilted-grid-hero). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une bande d'images 16:9 traverse le hero de droite à gauche, sans fin.
- Au centre, les images sont de face ; vers les bords, elles se courbent et grossissent comme si la bande s'enroulait vers la caméra.
- Les deux extrémités s'effacent par un masque linéaire.
- La bande est décorative ; le contenu (titre, boutons) se pose par-dessus via `children`.
- La bande apparaît en fondu (`500ms`) une fois la taille mesurée, jamais avec une mise en page fausse.

## Quand l'utiliser

- Hero avec une rangée d'images qui défile sur la face intérieure d'un cylindre : plate au centre, recourbée vers le spectateur aux bords, fondue aux extrémités. Technique clé : chaque tuile découpée en 16 lamelles orientées en 3D, une seule animation CSS `rotateY` par tuile, rayon et nombre de tuiles calculés par `ResizeObserver` en unités de conteneur `cqw` / `cqh`.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Aucune dépendance npm ; `cn` depuis `@/lib/utils`.
- Fichier : `src/components/ui/tilted-grid-hero.tsx`, directive `"use client"`, export `TiltedGridHero` (nommé et défaut), types `TiltedGridImage` et `TiltedGridHeroProps`.
- Props : `images` (requis, `src` et `alt?`), `speed = 4` (secondes pour avancer d'une tuile), `tileHeight = 26` (% de la hauteur), `aspectRatio = 16 / 9`, `gap = 6` (% de la hauteur de tuile), `axis = 56` (% vertical du centre de la bande), `curve = 80` (degrés, borné 5–85), `fade = 12` (% de largeur), `children`, `className`, attributs de `div`.
- Constantes : `SLICES = 16` lamelles par tuile, `CAMERA = 1.6` (distance caméra en multiples du rayon), `MAX_WIDTH = 55` (% de largeur max d'une tuile), plafond de 60 tuiles.
- La racine pose `containerType: "size"` pour que `cqw` et `cqh` mesurent le hero.
- Classes Tailwind clés : `bg-muted` sous les images, `rounded-l-lg` / `rounded-r-lg` sur les lamelles extrêmes.

### Mécanique

1. Géométrie : on cherche le rayon de cylindre tel que le bord du cadre tombe à l'angle `curve` vu depuis la caméra ; la formule combine sinus et cosinus de l'angle et la constante `CAMERA`, exprimée en part de largeur.
2. Hauteur de tuile : minimum entre `tileHeight` % de la hauteur et la hauteur qui donne une largeur de 55 % du hero (protège les écrans étroits).
3. Angles en degrés : `unit` (arc couvert par une hauteur de tuile), pas d'une tuile (largeur plus écart), `limit` (angle au-delà duquel une tuile est entièrement hors champ), `sweep` (demi-longueur de la boucle, arrondie à un nombre entier de tuiles).
4. Toutes les longueurs sont des multiples de la hauteur de tuile, écrites en `calc(n * min(<tileHeight>cqh, <x>cqw))`, donc le rendu suit le conteneur sans JavaScript au redimensionnement.
5. Placement sur le cylindre : translation en Z vers l'axe, rotation Y, translation inverse ; c'est la même fonction pour les lamelles et pour l'animation.
6. Chaque tuile (`preserve-3d`) contient 16 lamelles verticales, toutes centrées puis tournées de leur propre petit angle ; chacune affiche sa tranche de l'image grâce à une image pleine taille décalée vers la gauche. Chaque lamelle (sauf la dernière) déborde d'1 px pour masquer les lignes de jointure.
7. Une keyframe unique par instance (nom suffixé par `useId`) fait tourner la tuile de `-sweep` à `+sweep` ; la visibilité est coupée sur les tronçons hors champ pour que le bouclage et le passage derrière la caméra restent invisibles.
8. Toutes les tuiles partagent la keyframe ; seul un délai négatif proportionnel à leur rang les répartit le long de l'arc. Durée totale = nombre de tuiles × `speed`.
9. `onAnimationIteration` calcule le tour courant à partir de `elapsedTime` et donne à la tuile l'image suivante de la liste, pendant qu'elle est cachée ; une liste longue défile donc entièrement même avec peu de tuiles.
10. Toutes les images sont préchargées au montage via `new Image()`.
11. Le conteneur de bande porte la perspective (rayon × `CAMERA`, en `cqw`), l'origine de perspective sur l'axe, et le masque.

### Interaction et accessibilité

- Bon point : la bande est `aria-hidden` et `pointer-events-none` ; les `alt` ne servent qu'à la première lamelle.
- Bon point : en mouvement réduit, l'animation est mise en pause, les tuiles restent placées en arc.
- Manque : aucune pause au survol ni bouton pause.
- Responsive : géré par les unités de conteneur et le plafond de largeur de tuile ; sur mobile, plusieurs tuiles restent visibles.

### Reconstruire avec un agent

1. Écrire la fonction de mesure pure (rayon, unité angulaire, pas, limite, balayage, nombre de tuiles plafonné) et la tester sur 375, 1200 et 2560 px.
2. Poser `container-type: size` sur la racine et une hauteur explicite au hero.
3. Générer la keyframe par instance, avec la plage de visibilité.
4. Rendre les tuiles en `preserve-3d`, puis les lamelles et leurs images décalées.
5. Brancher le `ResizeObserver`, l'état de mesure et le fondu d'apparition.
6. Ajouter la rotation d'images à chaque itération, et le préchargement.
7. Rendre `children` dans un calque `relative z-10` au-dessus de la bande.
8. Critères de fin : aucune jointure visible entre lamelles, aucun saut au bouclage, image jamais changée à l'écran, pause en mouvement réduit, 60 fps sur un portable moyen.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Coût DOM : 16 lamelles et 16 images par tuile, jusqu'à 60 tuiles, soit près de mille balises `img` ; réduire `SLICES` ou le plafond sur mobile.
- `children` est rendu après une bande en position absolue : sans `relative` et `z-index`, le contenu passe sous la bande.
- La racine doit avoir une hauteur : avec `container-type: size`, une hauteur automatique tombe à zéro.
- Avant la première mesure, une mise en page de repli calculée sur 1200 × 560 sert à produire les nœuds, masqués par l'opacité nulle.
- `onAnimationIteration` déclenche un rendu React par tuile et par tour ; acceptable, mais à surveiller avec beaucoup de tuiles.
- Navigateurs sans requêtes de conteneur : les longueurs en `cqw` / `cqh` échouent.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: st-tilt-carousel
titre: "Tilt Carousel"
axe: 3d-shaders
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [ludique, luxe, technique]
dependances: []
poids_js_kb: 4
cout_mobile: moyen
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Tilt Carousel

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une rangée de cartes photo qui se recouvrent largement.
- Au centre, une carte nette, pleine taille et avancée.
- En s'éloignant du centre, chaque carte penche, recule, rétrécit, puis se floute et s'efface. La rangée se lit comme une lentille, pas comme une bande.
- Elle dérive seule, se glisse ou se lance à la souris ou au doigt, et le clavier la fait avancer carte par carte.
- Démo : sept gros plans de fleurs sur blanc, preset `white`.

## Quand l'utiliser

- Rangée de cartes qui se chevauchent et dérivent : la carte centrale avance, les autres penchent, reculent, rétrécissent puis se floutent et s'effacent vers les bords, comme vues à travers une lentille. DOM en CSS 3D piloté par une seule boucle requestAnimationFrame, React seul.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. `perspective` CSS, transforms 3D, unités cqw.
- `items` : URL ou `{ src, alt, href, target }`. `preset` 'white', `theme`, `label` ("Image carousel").
- Disposition, en fraction de largeur : `aspect` 1.556 (largeur/hauteur du composant), `cardWidth` 0.198, `cardRatio` 1.29, `radius` 20 px, `step` 0.0886 (écart entre centres, inférieur à une largeur de carte), `lift` 0.073, `sink` 0.036, `perspective` 1.42.
- Inclinaison : `tilt` 7°, `spread` 2.1 cartes. `sideScale` 0.76.
- Flou : `blur` 4 px, `blurFrom` 0.35. Fondu : `fadeFrom` 1.4, `fadeTo` 2.6, `edgeOpacity` 0.1.
- Mouvement : `autoplay` 0.19 carte/s (négatif = sens inverse), `pauseOnHover` false, `dragSensitivity` 1, `inertia` 0.5 s, `keyboard` true.
- Presets : `white` (fond #ffffff, carte #f0f0f0, ombre noire à 16 %), `charcoal` (#121214, ombre à 60 %), `blush` (#f8ece9, ombre brun-rouge à 18 %).

### Mécanique

1. **Emplacements dupliqués.** Le nombre de copies couvre deux fois la portée visible : n × ⌈(2·fadeTo + 2) / n⌉. Les copies au-delà de la première série sont `aria-hidden` et sans texte alternatif.
2. **Position relative bouclée.** Pour l'emplacement k : u = k − pos, ramené dans [−slots/2, slots/2[ par un modulo centré. Le défilement est infini.
3. **Une courbe pour le départ.** a = |u|. t = min(1, a / spread). e = 1 − (1 − t)^1.15 : montée rapide, fin douce. Tout ce qui suit lit e, donc tout se pose en même temps :
   - x = u × step ;
   - z = lift − (lift + sink) × e ;
   - rotation Z = signe(u) × tilt × e ;
   - échelle = 1 − (1 − sideScale) × e.
4. **Flou et fondu plus tardifs.**
   - Flou = blur × smoothstep(blurFrom, spread + 0.1, a).
   - Opacité = 1 − (1 − edgeOpacity) × smoothstep(fadeFrom, fadeTo, a).
   - Une carte est entièrement tournée avant de commencer à se dissoudre : profondeur d'abord, distance ensuite.
5. **Peinture.** Pour chaque carte, en pixels (fractions × largeur) :
   - visibilité masquée si a > fadeTo + 0.5 ;
   - transform : centrage par translate −50 %, puis translate3d (x, 0, z), rotateZ, scale ;
   - filtre de flou seulement au-dessus de 0,05 px ;
   - opacité ;
   - z-index = 1000 − 100 × a ;
   - variable de « soulèvement » = 1 − min(1, a / spread).
6. **Ombre pilotée par cette variable.** Son décalage, son flou et son intensité (mélange de couleur de 55 % à 100 %) augmentent quand la carte avance. C'est ce qui sépare des cartes qui se recouvrent, sans contour.
7. **Scène.** La racine fixe le ratio et sert de conteneur cqw. La vue intérieure porte `perspective` = 142 cqw. La scène est un point de taille nulle au centre, en `preserve-3d`.
8. **Boucle rAF.** dt est plafonné à 1/30.
   - Hors glisser, la vitesse s'ajoute à `pos` puis décroît exponentiellement (constante `inertia`) ; elle est mise à zéro sous 1e−3.
   - Les poussées clavier sont absorbées progressivement (taux 8) : glissement d'une carte.
   - Le facteur de croisière tend vers 0 (mouvement réduit, ou survol si `pauseOnHover`) ou 1, au taux 3, et multiplie `autoplay`.
   - `pos` est recentré quand il dépasse 50 tours, pour garder la précision.
   - On ne repeint que si `pos` a bougé ou si un redimensionnement a marqué la scène sale.

### Interaction et accessibilité

- Glisser : seuil de 4 px, puis capture et classe de curseur. pos −= déplacement / (largeur × step) × sensibilité. Vitesse de relâcher sur les 100 dernières ms, bornée à ±15 carte/s.
- Un glisser qui finit sur une carte liée annule le clic qui suit : écouteur en capture, unique, retiré au tick suivant.
- Clavier sur la racine focusable : flèches gauche/droite. Seules les cartes à moins d'une demi-place du centre sont tabulables.
- Racine `role="region"` avec `aria-roledescription="carousel"`. `touch-action: pan-y`.
- Mouvement réduit : la dérive s'arrête en douceur ; le glisser reste actif.
- Hors écran : un IntersectionObserver suspend les calculs.

### Reconstruire avec un agent

1. Écrire les fonctions pures (bornage, modulo centré, smoothstep, placement) et vérifier les valeurs à u = 0, 1, 2, 3.
2. Rendre racine > vue (perspective) > scène > cartes dupliquées, avec le CSS de la carte et l'ombre dépendant de la variable.
3. Écrire un unique effet au montage : écouteurs pointeur, clavier, survol, observateurs, boucle rAF, peinture impérative. Les props vivantes passent par une ref.
4. Critères de fin : au repos, la carte centrale est nette et en avant, les voisines penchent dans des sens opposés, les bords sont flous et presque transparents. La rangée boucle sans saut. Un lancer glisse puis ralentit. Les flèches avancent d'exactement une carte.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Poser `perspective` sur la racine : ses cqw se résoudraient contre le parent et la profondeur varierait avec la page.
- Écrire les styles via l'état React à chaque frame : trop lent. La boucle écrit directement dans le DOM.
- `filter: blur` sur beaucoup de grandes cartes coûte cher ; garder la portée visible courte.
- `color-mix` est requis pour l'ombre variable ; prévoir un repli sur de vieux navigateurs.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: st-marble-scroll
titre: "Marble Scroll"
axe: scroll-motion
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [luxe, organique, cinematique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Marble Scroll

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- La section s'ouvre sur un écran sombre avec un titre en capitales condensées.
- En scrollant, des photos plein écran montent, une par hauteur d'écran, derrière un canvas fixe.
- La frontière entre deux photos n'est pas droite : elle est déchirée selon un bord irrégulier qui dérive, avec une lèvre sombre de papier mouillé. Autour d'elle, les deux images fondent en marbrure tourbillonnante.
- L'effet est maximal quand la jointure passe au milieu de l'écran et quand la page défile vite. Chaque photo se pose nette une fois arrivée.
- Chaque scène porte sa légende, qui défile avec elle ; un second écran sombre clôt le récit.

## Quand l'utiliser

- Récit au scroll en images plein écran : à chaque jointure, l'image se déchire le long d'un bord irrégulier et les deux photos fondent en marbrure, surtout quand la jointure traverse le milieu de l'écran et quand on scrolle vite. Un canvas WebGL brut épinglé en sticky et une seule passe plein écran (déformation de domaine par fbm), les légendes restent en DOM ; React seul en dépendance.
- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.

## Mise en œuvre

### Stack et API

- Vite + React 19 en JSX, WebGL 1 ou 2 avec GLSL ES 1.00. Aucune dépendance hors React : ni GSAP ScrollTrigger, ni Lenis, ni smooth scroll.
- Police Bebas Neue (titres et légendes).
- Fichiers : `MarbleScroll.jsx`, `MarbleScroll.css`, `renderer.js`, `shaders.js`, `presets.js`, `index.js`, plus `src/lib/gl.js` (programme, quad, envoi d'image avec mipmaps en WebGL 2, hex vers RGB).
- Props et défauts :
  - `items` : jusqu'à 6 objets `{ image, caption, alt }` ; `intro` et `outro` (titres des écrans sombres).
  - `preset` "night", `theme`, `label` "Story".
  - `scroller` : un élément à suivre au lieu de la fenêtre.
  - `melt` 1 (0 à 2), `tear` 0.09 (fraction de la hauteur), `reach` 0.32, `speed` 1 (dérive lente de la marbrure).
- Presets (fond, texte) : night `#0b0b0b` / blanc ; bone `#ece6db` / `#16130f` ; ink `#07101f` / `#eef3ff`.

### Mécanique

- **Mise en page DOM** : une scène `position: sticky` de 100svh avec une marge basse négative de même valeur, pour que le flux remonte par-dessus sans que la scène prenne de hauteur. Puis un flux d'écrans de 100svh : titre d'ouverture, une scène par image, titre de fermeture. Hauteur totale = (images + 2) écrans.
- **Mesure par frame** (une seule lecture de layout) : scroll = (haut de la vue − haut du composant) / hauteur de vue, borné entre 0 et images + 1. Hors écran : on ne dessine rien.
- **Vitesse de scroll** lissée de façon asymétrique : montée rapide (taux 8/s), descente lente (2/s).
- **Modèle colonne** dans le shader : chaque pixel de hauteur y (0 en haut) est à la position c = scroll + y. Son emplacement est floor(c) et il lit cet emplacement en v = fract(c). L'emplacement 0 et le dernier (images + 1) sont la couleur de fond. Aucune géométrie ne bouge : la colonne traverse un canvas fixe.
- **Recadrage cover** : par image, une échelle et un décalage selon le ratio de l'image et de la vue, envoyés en uniforme vec4.
- **Énergie de fonte** autour de la jointure la plus proche (entier le plus proche de c) :
  - proximité = exp(−(décalage / reach)²) ;
  - milieu = 1 − smoothstep(0.05, 0.5, |jointure − (scroll + 0.5)|), nulle quand la jointure touche un bord de la vue ;
  - énergie = melt × proximité × milieu × (1 + min(vitesse, 2) × 0.6), annulée au-delà des écrans sombres.
- **Marbrure** : déformation de domaine repliée. Point p = (x × ratio, c) × 2.2 + jointure × 13.7. Bruit de valeur lissé et fbm à 5 octaves (fréquence ×2.02). On calcule q = deux fbm décalés dans le temps, puis r = deux fbm de p + 3.5 q. Déformation = (r − 0.5) × 0.55 × énergie. Temps × 0.12.
- **Déchirure** : un fbm le long de x (fréquence ×3, dérive lente) décale c de tear × (0.1 + 0.9 × milieu) × (0.5 + min(énergie, 1.5)). On ajoute aussi 0.6 × la composante verticale de la déformation.
- **Lecture finale** : emplacement = floor(c déformé), coordonnées (x + déformation x, v + 0.4 × déformation y), bornées à [0, 1].
- **Lèvre sombre** : la distance à la jointure déformée assombrit jusqu'à 0.55 sur une bande d'environ 0.012 écran.
- **Choix de texture** : six samplers sélectionnés par comparaisons déroulées. Chaque élément de tableau d'uniformes est cherché par son nom indexé.

### Interaction et accessibilité

- Section avec `aria-label` ; scène et canvas en `aria-hidden`. Les légendes et titres restent du vrai texte DOM.
- Suit le scroll natif, sans détournement : clavier, molette et tactile fonctionnent normalement.
- `prefers-reduced-motion` : marbrure coupée et temps figé. Les jointures restent légèrement déchirées mais immobiles.
- Pas de rendu quand le composant est hors de la vue.
- Sans WebGL : la scène est masquée et chaque écran montre son image en `object-fit: cover`.
- Taille des textes en unités de conteneur, avec un minimum en px.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance, et écrire `gl.js`.
2. Écrire la structure DOM sticky + flux d'écrans et le CSS associé, avec les unités svh.
3. Écrire le shader : bruit, fbm, sélection déroulée, colonne, énergie, marbrure, déchirure, lèvre.
4. Écrire le renderer : contexte opaque, six unités de texture, recadrage cover par image, uniformes, perte de contexte.
5. Écrire le composant : chargement des images, mesure du scroll par frame, vitesse lissée, option `scroller`.
6. Critères de fin : une photo arrivée en place remplit l'écran sans déformation ; la jointure au milieu de l'écran est déchirée et marbrée ; un scroll rapide étend visiblement la marbrure ; aucune jointure n'apparaît avant la première ni après la dernière image.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- GLSL ES 1.00 n'indexe pas un tableau de samplers par variable : d'où les comparaisons déroulées et la limite de 6 images.
- Les uniformes tableau ne listent que leur premier élément : chercher chaque `nom[i]` explicitement.
- Ne jamais appeler `loseContext()` au nettoyage (casse React StrictMode).
- Le parent doit offrir (images + 2) hauteurs d'écran de scroll, sinon la fin n'est jamais atteinte.
- Le prop `speed` règle la dérive temporelle ; la vitesse de scroll passe dans un autre uniforme qui porte le même nom côté shader. Ne pas les confondre.
- Avec `melt` et `tear` à 0, la lèvre sombre reste dessinée sur la coupe nette.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

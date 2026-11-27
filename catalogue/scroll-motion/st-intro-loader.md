---
id: st-intro-loader
titre: "Intro Loader"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, luxe, brutal]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Intro Loader

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un écran pâle couvre la page, avec quatre petits points en coin.
- Au centre, une accroche apparaît mot par mot (flou vers net, léger glissement vertical), puis s'efface au profit d'un logo texte.
- Des cartes d'images montent des deux côtés sur des trajectoires légèrement courbées, floutées quand elles vont vite.
- L'écran se fend au milieu : les deux moitiés glissent hors champ, puis le composant se retire du DOM.
- Deux séquences :
  - `stream` : les cartes passent avec le logo net, le logo s'efface, les moitiés partent verticalement en sens opposés (gauche vers le haut, droite vers le bas).
  - `drift` : le logo s'efface pendant le passage des cartes, les moitiés s'écartent latéralement.

## Quand l'utiliser

- Écran d'intro de chargement : une accroche se construit mot à mot, cède la place à un logo, des cartes d'images montent sur deux courbes, puis l'écran se fend en deux et s'ouvre sur la page. DOM pur : transitions CSS pilotées par une classe de phase et cartes placées à chaque frame depuis une seule horloge, React seul en dépendance.
- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.

## Mise en œuvre

### Stack et API

- Vite + React 19 en JSX, aucune autre dépendance d'exécution. Police Inter (400, 600, 700).
- Fichiers du composant : `IntroLoader.jsx`, `IntroLoader.css`, `presets.js`, `index.js`.
- Props et défauts :
  - `tagline` "Made with patience" ; `logo` "NORTHFIELD" (une chaîne donne un wordmark, un élément permet un logo SVG).
  - `images` [] : URL de chaînes, ou objets portant un fond CSS `art`.
  - `preset` "paper", `theme` (surcharge couleur par couleur).
  - `sequence` "stream" ou "drift" ; `speed` 1 (multiplicateur global).
  - `fixed` true (couvre le viewport) ; false couvre le parent positionné.
  - `oncePerSession` false ; `skipBelow` 0 (largeur px sous laquelle on saute) ; `replayKey` 0 ; `onComplete`.
  - Cartes : `cardWidth` 0.1 (fraction de la largeur), `cardRatio` 1.2 (hauteur/largeur), `cards` 7 par flux, `cardRadius` 14 px, `motionBlur` 8 px, `cornerMarks` true.
- Presets (fond, texte, points) : paper `#f7f5f4` / `#141414` / `#9c9893` ; ink `#0c0c0d` / `#f4f2ee` / `#55524d` ; ember `#2a0a08` / `#ffe9df` / `#7a3a2c`.

### Mécanique

- **Calque racine** : absolu, inset 0, `container-type: size` pour dimensionner en `cqw`. En mode fixe : `position: fixed`, z-index 10000.
- **Deux moitiés** : deux panneaux plein cadre de la couleur de fond, chacun découpé par un `clip-path: inset` statique sur sa moitié. L'ouverture n'est qu'une propriété `translate` (0 -100 % / 0 100 % en stream, -50 % 0 / 50 % 0 en drift), 0.65 s, courbe `cubic-bezier(0.76, 0, 0.24, 1)`.
- **Chronologie** (secondes, divisées par `speed`) :
  - mots à 0.15 ; pas entre mots 0.35 ; bascule logo = 0.15 + nbMots × 0.35 + 0.35.
  - cartes = bascule + 0.45 ; décalage 0.12 s par carte ; trajet 1.3 s ; fin cartes = début + (cards − 1) × 0.12 + 1.3.
  - stream : logo-out = fin cartes − 0.85 ; open = fin cartes − 0.45 ; fin = fin cartes + 0.2.
  - drift : logo-out = début cartes + 0.35 ; open = début cartes + 0.9 ; fin = max(fin cartes, début + 1.6).
  - Démontage à max(fin, open + 0.7).
- **Phases** : `idle`, `words`, `logo`, `logo-out`, `open`. Le JS ne fait qu'avancer la phase par `setTimeout` ; une classe `is-<phase>` sur la racine déclenche toutes les transitions CSS.
- **Texte** : accroche et logo empilés dans la même cellule de grille centrée.
  - Chaque mot : opacité 0, flou 8 px, décalage 0.3 em ; délai de transition = index × pas. Durées 0.5 s (opacité, flou) et 0.6 s (translate, `cubic-bezier(0.22, 1, 0.36, 1)`).
  - Logo : opacité 0, flou 14 px, échelle 1.06 ; devient net en phase logo ; repart en flou 10 px, échelle 0.97.
  - Toutes les durées CSS sont multipliées par une variable `--il-k` = 1/speed.
- **Cartes** : 2 × `cards` éléments, images en boucle. Index pair = flux gauche, impair = flux droit.
  - Deux Bézier cubiques en fractions de l'écran. Gauche : (−0.08, 1.2) → (0.06, 0.62) → (0.18, 0.32) → (0.3, −0.25). Droite : (0.74, 1.25) → (0.8, 0.78) → (0.92, 0.42) → (1.08, −0.2).
  - Une seule boucle `requestAnimationFrame` : progression u = (t − début − rang × décalage − flux × 0.06) / trajet ; hors ]0,1[ la carte est invisible.
  - Easing cubique in-out sur u, position sur la courbe, puis un second point à +0.02 pour obtenir l'angle de la tangente ; rotation = 35 % de cet angle (+90°).
  - Opacité : produit de deux smoothstep sur les 20 % d'entrée et de sortie.
  - Flou = motionBlur × sin(πu)³.
  - Transform : translate3d en px puis recentrage −50 %/−50 %.
- **Points de coin** : 3 px, à 12.5 % des bords latéraux et 16 % haut/bas ; s'éteignent en logo-out.

### Interaction et accessibilité

- Racine `role="status"` avec `aria-label` "Loading" ; texte et cartes en `aria-hidden`.
- Pointeur capté pendant l'intro, relâché dès la phase open : la page est utilisable avant le démontage.
- `prefers-reduced-motion: reduce` : rien n'est rendu, `onComplete` est appelé tout de suite. Même chose pour `oncePerSession` (clé sessionStorage) et `skipBelow`.
- Pas d'interaction clavier : c'est un écran transitoire.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance.
2. Écrire les presets et l'API de props ci-dessus ; exposer couleurs et tailles en variables CSS (`--il-bg`, `--il-card-w` en cqw, etc.).
3. Monter la racine avec les deux moitiés clippées, les quatre points, le calque cartes et le bloc centre.
4. Calculer la chronologie selon la séquence et programmer les timers de phase, plus le démontage final.
5. Écrire la boucle rAF unique qui place chaque carte sur sa Bézier, avec inclinaison, opacité et flou.
6. Écrire les transitions CSS par phase pour mots, logo, points et moitiés.
7. Gérer les sorties anticipées (mouvement réduit, session, largeur) et le rejeu via `replayKey`.
8. Critères de fin : en stream, les moitiés partent en sens vertical opposé après la disparition du logo ; en drift, elles s'écartent latéralement ; aucun élément ne reste dans le DOM à la fin ; avec mouvement réduit, `onComplete` est appelé sans rendu.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- L'effet de dépendances ne suit que `replayKey` : changer `sequence` ou `tagline` à chaud ne relance rien. Le demo change la `key` React.
- `--il-step` et `--il-k` utilisent `speed` brut, alors que l'horloge borne `speed` à 0.1 minimum : une vitesse nulle casse le CSS.
- Les notes parlent d'un flou maximal « à l'entrée et à la sortie », mais la formule sin(πu)³ culmine au milieu du trajet, là où l'easing va le plus vite. C'est le code qui fait foi.
- Utiliser la propriété CSS individuelle `translate` (et non `transform`) pour les moitiés, sinon la transition interfère.
- `container-type: size` exige une hauteur explicite sur le parent quand `fixed` est false.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

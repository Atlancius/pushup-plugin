---
id: st-particle-text
titre: "Particle Text"
axe: typo-da
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [futuriste, technique, ludique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Particle Text

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un texte en grandes lettres faites de petits carrés serrés, posé sur n'importe quel fond CSS (couleur ou photo avec voile).
- Le pointeur repousse les points dans un rayon et les entraîne dans le sens de son mouvement : un sillage plutôt qu'un simple creux.
- Les points reviennent en ressort, dépassent leur place et ondulent avant de se poser.
- Les points en mouvement s'affichent dans une couleur d'accent, ce qui rend le sillage visible.
- Le canvas s'endort quand tout est revenu.

## Quand l'utiliser

- Un mot composé de milliers de points que le pointeur écarte et entraîne, puis qui reviennent en ressort sous-amorti en ondulant à travers la lettre ; les points en vol prennent une couleur d'accent. Une seule couche Canvas 2D au-dessus d'un fond CSS, échantillonnage des glyphes rendus, React seul.
- Éviter sur le texte courant : réserver aux titres et aux accroches.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune dépendance hors `react` et `react-dom`.
- Un canvas 2D transparent au DPR (plafond 2), tableaux typés pour positions, vitesses et points d'origine.
- Fichiers : `ParticleText.jsx`, `ParticleText.css`, `presets.js`, `index.js`.
- Props et défauts (tailles en fractions de largeur) :
  - `text` « Drift. », `preset` `chalk`, `theme`, `label` (sinon le texte).
  - Typo : `fontFamily` Inter et repli système, `fontWeight` 600, `fontStyle` normal, `fontSize` 0.17, `letterSpacing` −0.02, `lineHeight` 1.05, `maxWidth` 0.9, `align` center.
  - `aspect` 1.556.
  - Particules : `gap` 2 px, `dotSize` 1.6 px, `maxParticles` 30000.
  - Physique : `radius` 0.18, `push` 0.06, `flow` 0.35, `stiffness` 18 (pulsation propre en 1/s), `damping` 0.16 (taux d'amortissement).
- Presets (fond, encre, accent) :
  - `chalk` : #050506, #e9e9ea, #ffffff.
  - `ember` : #120806, #f3d9c8, #ff6a2b.
  - `print` : #f4f2ee, #141414, #2f5bff.
  - `aurora` : #060b14, #cfe6ff, #7cffc4.

### Mécanique

- Échantillonnage :
  - Dessiner le texte en noir sur un canvas hors écran de la taille du composant, ligne de base au milieu.
  - Interlettrage via `letterSpacing` du contexte quand il existe.
  - Retour à la ligne glouton par mots jusqu'à `maxWidth` ; les sauts de ligne explicites cassent toujours.
  - Bloc de lignes centré verticalement. L'abscisse d'ancrage dépend de l'alignement.
  - Lire les pixels. Estimer l'encre en sondant un pixel sur neuf ; si l'estimation dépasse le budget, élargir `gap` de la racine du rapport.
  - Parcourir une grille de pas `gap` décalée d'un demi-pas, garder les points où l'alpha dépasse 128.
- Re-échantillonnage :
  - Sur changement de toute prop de mise en page, clé sérialisée.
  - Sur redimensionnement.
  - Sur `document.fonts.ready` et l'événement `loadingdone`, pour ne pas garder la police de repli.
- Les props physiques sont lues à chaque image via une ref : elles changent à chaud.
- Physique par image :
  - dt plafonné à 1/30 s, deux sous-pas.
  - Ressort : raideur = pulsation au carré, amortissement = 2 × taux × pulsation.
  - Force de poussée = raideur × `push` × largeur, pour qu'un point au centre soit tenu à `push` de sa place.
  - Dans le rayon, décroissance linéaire (1 − d/R) appliquée à la poussée radiale et à l'entraînement.
  - Entraînement = vitesse du pointeur × `flow` × décroissance × coefficient d'amortissement.
  - Vitesse du pointeur : déplacement plafonné à 5 % de la largeur par image, divisé par dt, pour éviter une poussée géante en rentrant de loin.
  - Intégration d'Euler semi-implicite.
- Rendu :
  - Effacer, puis un seul chemin de rectangles pour les points lents (somme des vitesses sous 40 px/s) en encre.
  - Un second chemin pour les rapides en accent. Deux remplissages au total.
- Sommeil : sans pointeur actif, si l'énergie moyenne (écart plus vitesses pondérées par 0.02) passe sous 0.01, la boucle cesse de calculer.
- Changement d'encre, d'accent ou de taille de point : réveil explicite pour redessiner.

### Interaction et accessibilité

- `pointermove` et `pointerdown` placent le pointeur et réveillent. `pointerleave` et `pointercancel` l'effacent.
- `touch-action: pan-y` : au doigt, le défilement vertical de la page reste possible.
- La racine a le rôle `img` et un `aria-label` (prop `label` ou le texte). Le canvas est `aria-hidden`.
- `prefers-reduced-motion` : le pointeur ne perturbe plus le texte, qui reste lisible et fixe.
- IntersectionObserver : aucun calcul hors écran. Le sommeil coupe aussi le calcul au repos.

### Reconstruire avec un agent

1. Créer le projet Vite React JS et les quatre fichiers du composant, plus les presets.
2. Écrire la fonction d'échantillonnage : canvas hors écran, retour à la ligne, alignement, lecture des pixels, budget de particules.
3. Monter la boucle rAF avec ressort à deux sous-pas, poussée radiale, entraînement par la vitesse plafonnée du pointeur.
4. Dessiner en deux chemins (encre et accent) sur un canvas au DPR plafonné à 2.
5. Ajouter sommeil, réveil, re-échantillonnage sur police et taille, IntersectionObserver, mouvement réduit.
6. Démo : « Ripple. » sur une photo assombrie par un dégradé noir à environ 62 %.
7. Critères de fin :
   - Lettres nettes et entièrement en points.
   - Un balayage laisse un sillage d'accent qui ondule puis se pose.
   - Le CPU retombe au repos.
   - Une police web tardive est bien prise en compte.
   - Aucune réaction au pointeur avec mouvement réduit.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Échantillonner les glyphes rendus, pas les contours vectoriels : seule cette voie gère toute police, graisse ou écriture.
- Sans le budget `maxParticles`, un très grand corps de texte produit des centaines de milliers de points.
- Ne pas oublier de réveiller la boucle quand une couleur change : un canvas endormi ne se redessine pas.
- Lire le rectangle de la racine à chaque image pour suivre le défilement de page, sinon le pointeur est décalé.
- Un amortissement à 1 supprime l'ondulation qui fait tout l'effet.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

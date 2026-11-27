---
id: st-showcase-card
titre: "Showcase Card"
axe: micro
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [minimal, luxe, editorial]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Showcase Card

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Fermée : une coque claire arrondie contient une photo, avec titre et catégorie posés sur un pied de photo progressivement flouté, et un chevron sous la photo.
- Ouverte : la coque grandit vers le bas. Un panneau gris clair apparaît avec une ligne d'accroche, trois puces (client, durée, outils) et une description.
- Le panneau arrive légèrement après la hauteur, en passant du flou au net. Une pastille givrée « View project » monte sur la photo.
- Démo : une seule carte « Tidewater Almanac » sur fond noir, preset `light`.

## Quand l'utiliser

- Carte projet qui se déplie vers le bas en résumé d'étude de cas : panneau de détails qui sort du flou, pastille givrée « voir le projet ». Pur DOM et CSS (grille 0fr→1fr, ressort échantillonné en easing linear(), pile de backdrop-filter), React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance d'exécution. Police Inter (400/600/700).
- Fichiers : `ShowcaseCard.jsx`, `ShowcaseCard.css`, `presets.js`, `index.js`, plus un utilitaire partagé `lib/shape.js` qui exporte `springEasing(bounce, steps)`.
- Props de contenu : `image`, `alt`, `title`, `category`, `overview`, `chips` (tableau de chaînes), `description`, `href`, `newTab` (false), `ctaLabel` ("View project").
- Props d'état : `preset` ('light'), `theme` (surcharge partielle), `openOn` ('click' ou 'hover'), `defaultOpen` (false), `open` + `onOpenChange` pour le mode contrôlé.
- Props de forme, toutes en fraction de la largeur de la carte : `imageRatio` 0.703 (hauteur/largeur de la photo), `padding` 0.0256, `radius` 0.113, `innerRadius` 0.087. `footBlur` 1 (force du flou, 0 à 1), `duration` 0.45 s.
- Presets : `light` (coque #ffffff, panneau #f2f2f2, puce #e1e1e1, icône #111111), `dark` (coque #17181b, panneau #222428), `sage` (coque #eef2ea, panneau #e1e8db).

### Mécanique

1. **Tout en cqw.** La racine est un conteneur `inline-size`, largeur 100 % plafonnée à 390 px. Chaque longueur (padding, rayons, tailles de police avec plancher en px) est exprimée en cqw. La carte rétrécit sans changer de forme.
2. **Ressort en CSS.** `springEasing` modélise un oscillateur amorti. Le facteur d'amortissement vaut 1 − 0,6 × bounce, borné entre 0,2 et 1. La pulsation propre vaut 6,2 divisé par ce facteur, pour que le mouvement soit posé à la fin de la durée. On échantillonne 41 points (0 à 1), arrondis à 4 décimales, forcés à 0 et 1 aux bouts, et on les joint dans une fonction `linear(...)`. Ici `bounce` = 0.2 : léger dépassement.
3. **Tiroir sans mesure.** Le tiroir est une grille à une ligne qui passe de `0fr` à `1fr`. L'enfant direct a `min-height: 0` et `overflow: hidden`. La transition porte sur `grid-template-rows`, avec le ressort et la durée.
4. **Panneau qui fait le point.** Au repos, le panneau a opacité 0, un flou de 6 px et un décalage de −12 px. Ouvert, tout revient à zéro avec un retard de 0,1 s. La hauteur mène, le contenu suit.
5. **Pied flouté progressif.** Une zone couvre les 55 % bas de la photo, avec un léger dégradé sombre (jusqu'à 32 % de noir). Elle empile 8 calques en `backdrop-filter: blur`, de rayons 0.04, 0.08, 0.16, 0.31, 0.63, 1.25, 2.5 et 5 px. Chaque rayon est multiplié par `footBlur` × 2. Chaque calque est masqué sur sa propre bande (fenêtres de 12,5 % qui se recouvrent). Résultat : une profondeur de champ, pas un brouillard.
6. **Pastille givrée.** Fond blanc à 12 %, flou de fond 10 px, liseré intérieur blanc à 14 %. Au repos : invisible, décalée de 10 px, échelle 0.92, sans pointeur. Ouverte : elle arrive avec 0,08 s de retard sur le ressort. Au survol, son libellé roule vers le haut et laisse place à une copie de lui-même (pseudo-élément qui lit un attribut data).
7. **Détails.** La photo grossit à 1.03 au survol de la carte. Le chevron pivote de 180° avec le ressort. Les puces vont à la ligne et sont séparées de la description par un filet.

### Interaction et accessibilité

- Le chevron est un vrai `button` avec `aria-expanded`, `aria-controls` vers l'id du tiroir (`useId`) et un `aria-label` qui alterne entre afficher et masquer.
- Le tiroir fermé reçoit `inert`, donc son contenu ne prend pas le focus.
- La pastille n'est tabulable que carte ouverte (tabIndex −1 sinon).
- Mode `hover` : ouverture à l'entrée du pointeur, fermeture à la sortie. Pas d'équivalent clavier dans ce mode, le chevron reste le chemin accessible.
- Focus visible du chevron : contour de 2 px de la couleur icône, en retrait.
- Mouvement réduit : toutes les transitions de la carte tombent à 0,01 s.
- Aucune boucle d'animation, donc rien à mettre en pause hors écran.

### Reconstruire avec un agent

1. Écrire `springEasing` comme décrit et vérifier qu'il renvoie une chaîne `linear(0, …, 1)` de 41 valeurs.
2. Monter la structure : article racine > coque > zone média (image, pied flou, légende) > tiroir (enveloppe interne > panneau) > bouton chevron.
3. Poser les variables CSS depuis les props (longueurs en cqw, durée, ressort, couleurs du preset fusionnées avec `theme`).
4. Écrire le CSS du tiroir en grille 0fr→1fr et les états `.is-open` du panneau, de la pastille et du chevron.
5. Générer les 8 calques de flou en ligne, avec leurs masques en bandes.
6. Gérer l'état ouvert interne ou contrôlé, puis le mode `hover`.
7. Critères de fin : la carte s'ouvre avec un très léger rebond. Le texte n'apparaît jamais à moitié dessiné. Le pied reste lisible sans voile noir épais. Au clavier, Tab atteint le chevron puis, carte ouverte seulement, la pastille. En mouvement réduit, l'ouverture est instantanée.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Un seul flou avec un masque en dégradé donne un aspect brumeux. Il faut la pile de calques de force croissante.
- Animer `height` ou mesurer `scrollHeight` est inutile et saccadé : la grille 0fr→1fr suffit.
- Sans `min-height: 0` sur l'enfant du tiroir, la ligne `0fr` ne se replie pas.
- `linear()` exige un navigateur récent ; prévoir un repli `ease-out` si la cible est ancienne.
- `backdrop-filter` coûte cher : ne pas multiplier ces cartes par dizaines sur une même page.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

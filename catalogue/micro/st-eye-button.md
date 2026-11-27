---
id: st-eye-button
titre: "Eye Button"
axe: micro
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [ludique, brutal, futuriste]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Eye Button

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un bouton en forme de pilule : un libellé à gauche, puis un ou deux « yeux » ronds à droite.
- Chaque pupille regarde le pointeur où qu'il soit dans la fenêtre, avec un léger retard qui donne vie.
- Plus le pointeur est loin, plus la pupille se décale, jusqu'à saturer à quelques largeurs d'œil.
- Les yeux clignent ensemble toutes les ~2 s, à intervalles volontairement irréguliers.
- Au survol, les pupilles se dilatent un peu ; à l'appui, le bouton s'écrase légèrement.
- Démo : un bouton noir à deux yeux qui copie une adresse et affiche « Copied! » 1,4 s, et un bouton orange à un seul œil plus gros.

## Quand l'utiliser

- Bouton pilule doté d'un ou deux yeux dont les pupilles suivent le pointeur partout dans la page et qui clignent à intervalles irréguliers. DOM simple animé par une boucle requestAnimationFrame et des clignements WAAPI, React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune autre dépendance d'exécution. Police Inter (400/600/700). Aucun asset image.
- Fichiers du composant : `EyeButton.jsx`, `EyeButton.css`, `presets.js`, `index.js`.
- Props de contenu : `children` (« Say hello »), `href`, `newTab` (false), `onClick`, `preset` (`ink`), `theme` (surcharge de couleurs).
- Forme, en pixels fixes (le bouton ne suit pas la taille de son conteneur) : `fontSize` 20, `paddingX` 20, `paddingY` 6, `radius` 999.
- Yeux : `eyes` 2 (borné entre 1 et 2), `eyeSize` 35, `pupilSize` 0.29 (fraction de l'œil), `eyeGap` 4.
- Regard : `range` 0.9 (part de la place libre dans l'œil), `follow` 0.19 s (constante de temps).
- Clignement : `blink` true, `blinkEvery` 2.2 s (moyenne), `blinkDepth` 0.7.
- Presets de couleurs (bouton / texte / blanc de l'œil / pupille) :
  - `ink` : #000000 / #ffffff / #ffffff / #000000.
  - `paper` : #ffffff / #111111 / #111111 / #ffffff.
  - `tangerine` : #ff5a1f / #fff7f0 / #fff7f0 / #2a1206.
  - `mint` : #c8f2dc / #103322 / #ffffff / #103322.
- Chaque preset porte aussi une couleur d'ombre translucide teintée.
- Avec `href`, le composant rend un lien (`target=_blank` et `rel=noreferrer` si `newTab`) ; sinon un `button type="button"`.

### Mécanique

1. Les dimensions et couleurs passent en variables CSS sur la racine (taille de police, paddings, rayon, diamètre œil et pupille, gap, cinq couleurs).
2. Mise en page : flex inline, padding asymétrique (plein à gauche, réduit à droite pour coller les yeux au bord), poids 700, interlettrage -0.02em.
3. Ombre en trois couches empilées (1 px, 6 px, 18 px) avec la couleur d'ombre du preset.
4. Un écouteur `pointermove` passif sur `window` mémorise la dernière position du pointeur.
5. Une boucle `requestAnimationFrame` calcule le pas de temps, plafonné à 1/30 s.
6. Pour chaque œil, à chaque frame : lire son rectangle, calculer le vecteur centre-œil → pointeur et sa distance.
7. Place libre = (diamètre × (1 − ratio pupille)) / 2.
8. Portée = place × `range` × tanh(distance / (1,5 × diamètre)). La tangente hyperbolique donne la saturation douce.
9. Cible = direction unitaire × portée. Sous 0,5 px de distance, la cible reste au centre.
10. Lissage exponentiel indépendant du framerate : facteur = 1 − exp(−dt / `follow`).
11. La position lissée s'applique via la propriété CSS individuelle `translate`, pas via `transform`.
12. Le survol utilise `scale` 1.25 sur la pupille : les deux propriétés ne se marchent jamais dessus.
13. Clignement : un `setTimeout` récursif attend `blinkEvery` × (0,6 à 1,4), soit ±40 %.
14. À chaque échéance, une animation WAAPI de 280 ms écrase verticalement le blanc de l'œil jusqu'à 1 − `blinkDepth`.
15. L'écrasement est tenu entre 35 % et 55 % de la durée, puis l'œil se rouvre.
16. Le clignement est sauté si l'onglet est caché (`document.hidden`).
17. Appui (`:active`) : échelle 0.96 × 0.92 avec une transition élastique de 0,25 s.

### Interaction et accessibilité

- Les yeux sont décoratifs : conteneur `aria-hidden`. Le libellé reste le nom accessible.
- Focus visible : contour de 2 px à la couleur du bouton, décalé de 3 px.
- `prefers-reduced-motion` : les pupilles sautent directement à la cible, sans lissage, et aucun clignement.
- Le rectangle de chaque œil est lu dans la frame d'animation, jamais dans le gestionnaire d'événement. Pas de layout forcé.
- Tactile : sans `pointermove`, les pupilles restent centrées tant que le doigt ne glisse pas.
- Pas de pause hors écran explicite. La boucle tourne en continu, mais elle est très légère.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance. Charger Inter.
2. Écrire le module de presets (quatre jeux de couleurs ci-dessus) et le fusionner avec `theme`.
3. Écrire le composant : props listées, variables CSS, balise conditionnelle lien ou bouton, yeux rendus selon `eyes`.
4. Garder les props courantes dans une ref mise à jour à chaque rendu, pour que la boucle lise toujours les dernières valeurs sans redémarrer.
5. Implémenter la boucle (tanh, lissage exponentiel, `translate`) et le planificateur de clignements WAAPI. Nettoyer rAF, timer et écouteur au démontage.
6. Écrire le CSS : pilule, ombre trois couches, `:active` écrasé, pupille avec `will-change: translate`, dilatation au survol.
7. Monter la démo sur un panneau gris pâle : bouton `ink` à deux yeux qui copie, bouton `tangerine` à un œil de 30 px.
8. Critères de fin :
   - Le pointeur à l'autre bout de la page produit un regard complet ; juste à côté, un simple coup d'œil.
   - Les clignements tombent à intervalles visiblement variables.
   - Le survol dilate les pupilles sans casser le suivi.
   - En mouvement réduit, aucun clignement.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Animer pupille et survol sur la même propriété `transform` : le survol écrase la position. Il faut `translate` et `scale` séparés.
- Lire le rectangle dans `pointermove` : layout forcé à chaque événement. Le lire dans rAF.
- Clignements à période fixe : l'effet évoque un spinner de chargement plutôt qu'un être vivant.
- Laisser la taille dépendre du conteneur : ce bouton appartient à l'échelle typographique de la page, il doit rester en px.
- Oublier de limiter `eyes` à 1 ou 2 : la mise en page n'est pas prévue au-delà.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

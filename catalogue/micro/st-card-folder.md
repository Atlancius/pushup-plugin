---
id: st-card-folder
titre: "Card Folder"
axe: micro
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [ludique, editorial, chaleureux]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Card Folder

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une carte cadrée d'un liseré épais, dont la face avant a la silhouette d'une chemise : onglet plat sur la gauche du bord haut, puis une courbe en S qui descend vers une étagère plus basse.
- Au repos, la chemise couvre l'illustration. Elle porte un grand numéro et une flèche diagonale.
- Le titre et la description restent fixés en bas de la carte.
- Au survol ou au focus, la chemise glisse vers le bas avec un léger rebond. Elle révèle un dégradé irisé avec un reflet chromé, et un objet détouré monte de derrière l'onglet.
- La flèche se décale en diagonale, l'illustration zoome légèrement, le reflet dérive.
- Sur écran tactile, la chemise est ouverte d'office.

## Quand l'utiliser

- Carte en forme de chemise cartonnée dont le rabat glisse vers le bas au survol, révélant un dégradé irisé à reflet chromé et un sujet détouré qui monte de derrière l'onglet. Masque SVG généré, une seule translation CSS portée par un ressort en easing linear(), React seul.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. Aucun état ouvert ou fermé en React : tout passe par `:hover` et `:focus-visible`.
- Utilitaire partagé `lib/shape.js` (arrondi, marche en S, masque SVG en data URI, ressort `springEasing`), le même que Card Bookmark.
- Fichiers : `CardFolder.jsx`, `CardFolder.css`, `presets.js`, `index.js`.
- Props :
  - Contenu : `number`, `title`, `description`, `icon` (remplace la flèche), `href`, `onClick`.
  - Fond : `image` (photo de fond) avec `imagePosition`, ou `art` (toute valeur CSS `background`), sinon l'art du preset.
  - Sujet détouré : `subject` (PNG avec alpha), `subjectTop` 0.04, `subjectHeight` 0.5, `subjectDrop` 0.46, `subjectScale` 0.88.
  - Look : `preset` indigo, porcelain ou onyx ; `theme` fusionné.
  - Géométrie : `aspect` 0.72, `tab` 0.62, `notch` 30 unités (viewBox de largeur 300), `radius` 28 px, `frameWidth` 7 px.
  - Mouvement : `closedOffset` 0.2, `openOffset` 0.54 (fractions de hauteur), `duration` 760 ms, `bounce` 0.75, `easing`, `spring` vrai.
  - Options : `glass`, `grain`, `edge`, toutes vraies.
- Presets : `frame`, `panel` (dégradé vertical), `title`, `description`, `arrow`, `edge`, `art` (radial), `sheen` (dégradé conique irisé), `sheenBlend` (overlay ou soft-light), `sheenOpacity`. Exemple indigo : cadre #0a0a30, face #1a1a6b vers #14144f.

### Mécanique

1. Hauteur du viewBox = 300 / aspect. Le bord haut est un tracé ouvert : départ en haut à gauche, marche en S descendante à 62 % de la largeur, fin au bord droit.
2. La marche en S utilise un rayon égal à la moitié de la dénivelée : deux arcs aux drapeaux inversés qui se rejoignent à mi-hauteur avec une tangente commune.
3. La face est le même tracé fermé jusqu'en bas. Elle devient un `mask-image` SVG étiré à 100 %, ce qui permet de peindre la face avec un dégradé.
4. Le bord seul est aussi rendu en SVG inline, trait d'un pixel non mis à l'échelle (`vector-effect`), pour un liseré qui suit l'encoche.
5. Ordre des couches dans la zone intérieure : illustration, verre irisé, sujet, grain, puis le panneau (face, liseré, numéro et flèche), puis le texte fixé.
6. Le panneau est translaté verticalement de 20 % au repos et de la valeur ouverte au survol. Une seule transformation fait tout le mouvement.
7. La valeur ouverte est mesurée : un `ResizeObserver` observe la zone, l'en-tête et le texte. Place disponible = hauteur moins texte moins en-tête moins un tiers d'en-tête de marge, ramenée en fraction. On retient le minimum entre cette place et 0.54, sans descendre sous la valeur fermée.
8. Ressort : chaîne `linear()` de 41 échantillons écrite en variable CSS. Elle n'est activée que dans un `@supports` de `linear()`, avec une chaîne littérale de repli dans la feuille (environ 12,6 % de dépassement). Sinon cubic-bézier (0.22, 1, 0.36, 1).
9. Verre : une boîte avec deux pseudo-éléments. Le premier porte le dégradé conique flouté à 30 px et saturé, en mode de fusion du preset, masqué par un radial vers le haut. Le second porte une traînée spéculaire nette à 104° en soft-light.
10. Le flou ne peut pas partager la boîte de la traînée, car un filtre s'applique aussi aux enfants.
11. Grain : bruit `feTurbulence` en SVG inline, tuile de 160 px, overlay à 0.32.
12. Sujet : parqué 46 % plus bas et réduit à 0.88, donc caché derrière la chemise. Au survol il revient à sa place avec 50 ms de retard. Ombre portée en `drop-shadow` qui suit l'alpha du PNG.
13. Durées décalées : zoom d'illustration (1.06) à 1,2 fois la durée, verre à 1,3 fois. Les couches se posent l'une après l'autre.
14. Typographie : `container-type` sur la carte, police de 5cqw sur la zone intérieure (16 px en repli), tout le reste en `em`. Rayon intérieur = rayon moins épaisseur de cadre.

### Interaction et accessibilité

- Lien avec `href`, bouton avec `onClick`, sinon bloc neutre. Ouverture au focus clavier, contour de 2 px couleur titre.
- Calques décoratifs (verre, sujet, grain, face, liseré) masqués aux lecteurs d'écran.
- `@media (hover: none)` : chemise ouverte et sujet visible par défaut, sinon l'illustration reste cachée sur mobile.
- Mouvement réduit : transitions à 1 ms.
- `isolation: isolate` pour que les modes de fusion ne se mélangent pas avec la page.
- `useLayoutEffect` remplacé par `useEffect` côté serveur pour éviter l'avertissement en SSR.
- Pas d'animation continue, donc rien à suspendre hors écran.

### Reconstruire avec un agent

1. Écrire ou réutiliser `lib/shape.js` avec ses quatre exports.
2. Écrire les fonctions de bord ouvert et de face fermée.
3. Écrire le composant : variables CSS du preset, masque mémorisé, mesure de l'ouverture par `ResizeObserver`, balise selon les props.
4. Écrire la feuille de style : cadre, zone intérieure, couches, panneau translaté, garde `@supports` avec ressort littéral, blocs tactile et mouvement réduit.
5. Écrire les trois presets avec leurs reflets coniques.
6. Pour la démo, copier dans le projet trois PNG détourés à leurs limites alpha.
7. Critères de fin : la chemise s'ouvre avec un rebond visible. Le sujet monte de derrière l'onglet sans fondu. Un titre long n'est jamais chevauché par le numéro. Le reflet est flou mais la traînée reste nette. Sur mobile, la carte s'affiche ouverte.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Un `clip-path` ou un `border-radius` ne remplace pas le masque : la face doit pouvoir être un dégradé et l'encoche garder ses courbes.
- Mettre flou et traînée sur la même boîte adoucit la traînée.
- Sans garde `@supports`, une valeur `linear()` non comprise supprime toute l'easing de la glissière.
- `container-type` et police en `cqw` sur le même élément retombe à 16 px.
- `subject` et `image` ne vont pas ensemble : le sujet détouré s'utilise sur un dégradé, pas sur une photo.
- Ne jamais lier à distance les images de la démo.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

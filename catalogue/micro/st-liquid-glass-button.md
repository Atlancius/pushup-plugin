---
id: st-liquid-glass-button
titre: "Liquid Glass Button"
axe: micro
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [futuriste, luxe, technique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Liquid Glass Button

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une pilule de verre qui floute et grossit un peu ce qu'il y a derrière, et courbe l'arrière-plan sur son bord arrondi comme une lentille épaisse.
- Des reflets suivent le pointeur : un reflet diagonal, une lueur sous le doigt, une caustique sur la lèvre basse et trois liserés (bord spéculaire, point chaud, écho sur le bord opposé).
- Survol : le bouton monte d'un poil et s'incline d'un degré vers le curseur. Appui : il s'écrase, puis rebondit au relâché.
- Trois variantes (`clear`, `frosted`, `tinted`) et deux réglages de surface (`onLight`, `onDark`).

## Quand l'utiliser

- Bouton pilule en verre : il floute et réfracte l'arrière-plan sur son biseau, porte des reflets qui suivent le pointeur, s'incline et se soulève au survol, s'écrase à l'appui puis rebondit. Presque rien ne tourne par frame : quatre propriétés CSS enregistrées avec @property transitionnent et pilotent tout par calc(), plus un feDisplacementMap SVG dont la carte est cuite en PNG ; React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite + React 19 en JSX, aucune dépendance hors React. Icônes en SVG inline.
- Fichiers : `LiquidGlassButton.jsx`, `LiquidGlassButton.css`, `presets.js`, `index.js`, plus `src/lib/shape.js` (fonction `springEasing` qui échantillonne un ressort en easing CSS `linear()`).
- Props et défauts :
  - Contenu : `label` "Get started", `children`, `href`, `target`, `rel`, `onClick`, `disabled`, `type` "button".
  - Apparence : `variant` "clear", `preset` "onLight", `theme`, `tint` `#3d6bff`, `tintText` blanc.
  - Icône : `icon` "chevron" (ou arrow, arrowUpRight, plus, none, ou un nœud), `iconPosition` "end".
  - Typo et forme : `fontFamily`, `fontSize` 18, `fontWeight` 600, `paddingX` 1.66em, `paddingY` 1.1em, `radius` 999.
  - Verre : `blur`, `hoverBlur`, `fillAlpha` (sinon valeurs de la variante), `depth` 1, `refraction` 14 px, `bezel` 0.3 de la hauteur, `saturate` 1.08.
  - Mouvement : `tilt` 1°, `lift` 0.8 px, `squash` [0.01, 0.028], `speed` 0.4 s, `follow` 0.18 s, `bounce` 0.55, `lighting` 1.
- Variantes (flou repos, flou survol, film, film de secours) : clear 2.5 / 0.4 / 0.05 / 0.72 ; frosted 12 / 7 / 0.3 / 0.86 ; tinted 8 / 5 / 0.5 / 0.9.
- Presets : onLight (texte `#24262b`, ombre portée douce, focus `#2f6bff`) et onDark (texte `#f4f5f7`, ombre plus dense, focus `#8fb0ff`). Chacun fixe aussi le liseré, ses quarts ombrés et les lèvres sombre et claire.

### Mécanique

- **Quatre propriétés enregistrées** via `@property`, de type nombre, héritées :
  - x et y de la lumière (0 à 1, repos à 0.22 et 0 : une lampe en haut à gauche) ;
  - « on » (0 au repos, 1 au survol ou focus clavier) ;
  - « press » (0 ou 1).
  - Enregistrées, elles se transitionnent : x/y sur `follow` ease-out, on sur `speed`, press sur 0.12 s à la descente et 0.62 s avec l'easing ressort à la remontée.
- **JS minimal** : pointermove stocke clientX/Y, un seul rAF lit le rectangle et écrit x et y. Au pointerleave, les valeurs inline sont supprimées : la lumière glisse seule vers sa position de repos. pointerdown, Entrée et Espace posent un attribut `data-pressed`.
- **Le corps** porte une seule transformation : perspective dans le transform (pas sur un parent, pour ne pas créer de contexte 3D qui casse backdrop-filter), translation verticale (−lift × on + 1.4 px × press), rotateX et rotateY proportionnels à l'écart du pointeur au centre × tilt × on, scale (1 − squash × press).
- **Couche verre** : flou interpolé entre repos et survol selon on, saturation, film en dégradé blanc léger, ombres portées qui grandissent avec on et s'écrasent avec press, liserés internes d'1 px.
- **Couches internes** :
  - film de givre dont l'opacité baisse de 45 % au survol ;
  - épaisseur : ombres internes sur les lèvres haute (sombre) et basse (claire) et aux extrémités, accentuées par press ;
  - reflet diagonal (gradient 108°) translaté selon x et y ;
  - lueur radiale sous le pointeur ;
  - caustique : trait de 2 px flouté sur la lèvre basse, glissant avec x.
- **Liserés** : calques plein cadre masqués en anneau de 1.25 px (masque content-box en exclusion), pour peindre un dégradé le long du bord.
  - Bord spéculaire : `conic-gradient` orienté vers la lumière (angle atan2 de y−0.5 et x−0.5, +90°), deux lobes clairs opposés séparés de quarts ombrés.
  - Point chaud : radial sous le pointeur.
  - Écho : radial au point symétrique (1−x, 1−y). C'est lui qui fait lire un volume plein.
- **Réfraction** : carte de déplacement cuite en PNG à la taille exacte du bouton (DPR plafonné à 2), via une distance signée à un rectangle arrondi.
  - Neutre (128, 128) partout sauf dans une bande de `bezel × hauteur` le long du bord, où chaque pixel pointe vers l'intérieur selon la normale.
  - Profil quart de cercle 1 − √(1 − t²) : plat côté face, raide au bord.
  - Filtre SVG : feImage de la carte puis feDisplacementMap (canaux R et G, échelle = refraction), injecté dans `backdrop-filter` avant le flou.
  - Recalcul par ResizeObserver, avec une clé taille + rayon + biseau pour éviter les redessins inutiles.
- **Ressort CSS** : amortissement ζ = borne(1 − 0.6 × bounce, 0.2, 1), pulsation 6.2/ζ, 41 échantillons de la réponse indicielle, premier et dernier forcés à 0 et 1.

### Interaction et accessibilité

- Élément natif : `<a>` si `href`, `<button>` sinon ; un lien désactivé devient un `<span role="link" aria-disabled>`.
- Focus visible : contour 2 px décalé de 4 px, et l'état on s'allume comme au survol.
- Survol activé seulement sous `@media (hover: hover)`, pour éviter l'état collant au tactile ; `touch-action: manipulation`.
- Désactivé : opacité 0.48, pointeur coupé.
- `prefers-reduced-motion` : inclinaison, levée et écrasement à zéro, suivi instantané, pas de décalage d'icône.
- Sans backdrop-filter : le film devient presque opaque pour garder le texte lisible.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance, et écrire `springEasing`.
2. Déclarer les quatre `@property` et les transitions sur la racine.
3. Écrire la structure : racine, corps transformé, couche verre (film, épaisseur, reflet, lueur, caustique), trois liserés, contenu avec icône.
4. Écrire tous les effets en `calc()` sur x, y, on et press.
5. Écrire le JS pointeur (rAF unique, suppression des valeurs au départ) et l'attribut d'appui.
6. Écrire la génération de carte de réfraction, le filtre SVG à identifiant unique (`useId`) et la détection Chromium.
7. Critères de fin : sans pointeur, les reflets sont posés en haut à gauche ; au départ du pointeur ils y reviennent en glissant ; un appui écrase plus en hauteur qu'en largeur puis rebondit ; sous Chromium le bord déforme le fond, ailleurs il est seulement flouté.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Sans les `@property`, les variables sautent au lieu de glisser et tous les reflets claquent.
- La réfraction ne peut pas se tester par `CSS.supports` : Safari accepte la syntaxe puis abandonne tout le backdrop-filter, flou compris. Il faut tester la marque Chromium dans `userAgentData` (ce qui exclut aussi Chrome iOS).
- Ne jamais lire `getBoundingClientRect` dans pointermove : une seule lecture par frame.
- Ne pas mettre la perspective sur un parent : le contexte 3D rend backdrop-filter instable.
- Le verre n'a rien à courber sur un aplat : poser le bouton sur une photo, une trame ou un dégradé.
- `atan2()` dans `calc()` et `mask-composite: exclude` exigent des navigateurs récents.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

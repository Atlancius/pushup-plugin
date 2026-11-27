---
id: st-step-accordion
titre: "Step Accordion"
axe: micro
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [minimal, technique, chaleureux]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Step Accordion

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- À gauche, cinq étapes numérotées dont les titres sont en serif. Une seule est ouverte : elle montre un texte et une pastille d'action sur un panneau doux.
- À droite, un cadre photo unique glisse pour se placer au niveau de l'étape ouverte.
- Le changement d'image est une métamorphose : l'ancienne image s'arrondit en pilule, rétrécit et s'efface, la nouvelle sort d'une pilule et devient la carte.
- Le défilement automatique avance d'étape en étape, avec une fine barre de progression au bas du panneau ouvert.
- Démo : processus de conception de jardin en cinq étapes, preset `paper`.

## Quand l'utiliser

- Accordéon d'étapes numérotées avec un cadre photo qui glisse au niveau de l'étape ouverte et des images qui se transforment en passant par une pilule. DOM et transitions CSS (grille 0fr→1fr, ressort en easing linear()), React seul.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. Polices Instrument Serif (titres) et Inter (corps). Utilitaire `springEasing` (ressort amorti en `linear()`), ici avec `bounce` 0.35.
- Items : `{ title, text, cta, href, newTab, image, alt, art, number }`.
- `preset` 'paper', `theme`, `label` ("How it works"), `heading` (optionnel).
- Disposition, en fraction de largeur : `listWidth` 0.47, `gap` 0.04. `imageRatio` 0.54 (hauteur/largeur), `radius` 24 px, `panelRadius` 20 px, `imageSide` 'right' ou 'left', `stackBelow` 720 px.
- Comportement : `startIndex` 0, `collapsible` false, `autoplay` 2 s (0 = off), `pauseOnHover` true, `duration` 0.55 s, `onChange(index)`.
- Presets : `paper` (fond #ffffff, panneau #f3f3f3, accent #0a0a0a), `night` (#0d0e10, panneau #191b1f, accent #f2f2f2), `clay` (#f6f1ea, panneau #ece3d6, accent #b4532a). L'accent remplit la pastille numérotée ouverte, le bouton d'action et la barre de progression.

### Mécanique

1. **Panneaux sans mesure.** Chaque panneau est une grille à une ligne qui passe de `0fr` à `1fr` avec le ressort. L'enfant a `min-height: 0` et `overflow: hidden`. Le contenu (texte, bouton, image en mode empilé) arrive avec un retard de 0,12 s : opacité de 0 à 1, décalage de 8 px à 0.
2. **Grille deux colonnes** en cqw : liste à `listWidth`, écart `gap`, média sur le reste. `imageSide` 'left' inverse l'ordre.
3. **Position du cadre.** Calculée dans un `useLayoutEffect` relancé par un ResizeObserver.
   - Haut cible = somme des hauteurs des en-têtes des lignes fermées au-dessus de l'étape ouverte + les écarts de ligne. Ces lignes ne changent pas de hauteur : la valeur est juste même en pleine animation.
   - Ensuite on borne à la hauteur finale de la liste : n en-têtes + (n − 1) écarts + hauteur de défilement du corps ouvert, moins la hauteur du cadre.
   - Le cadre est déplacé par la propriété individuelle `translate`, avec le ressort.
4. **Métamorphose en pilule.** Toutes les images sont empilées dans le cadre.
   - Inactives : rayon 999 px (une pilule sur un cadre large), échelle 0.86, opacité 0.
   - Active : rayon `radius`, échelle 1, opacité 1.
   - Changer d'étape déplace seulement la classe active. Rayon et échelle suivent le ressort sur `duration` ; l'opacité est plus rapide (70 % de la durée).
5. **Défilement auto.** Un `setTimeout` relancé à chaque changement d'index passe à l'étape suivante (modulo n). Il est inactif si autoplay = 0, si n < 2, si le composant est tenu, en mouvement réduit, ou si aucune étape n'est ouverte.
6. **Barre de progression.** Elément absolu de 3 px au bas de l'étape ouverte. Il est remonté à chaque index (clé) et animé par keyframes de `scale` 0→1 sur l'axe X, en linéaire, sur la durée de l'autoplay.
7. **Détails.** Chevron pivoté de 180° avec le ressort. Pastille numérotée qui prend l'accent quand l'étape est ouverte. Flèche du bouton qui se décale de 4 px au survol. Image active qui grossit à 1.04 au survol du média.
8. **Mode empilé.** Sous `stackBelow`, la colonne média disparaît et chaque panneau ouvert porte sa propre image en tête. Les paddings sont réduits.

### Interaction et accessibilité

- Liste ordonnée. Chaque titre h3 contient un `button` avec `aria-expanded` et `aria-controls`. Chaque panneau a `role="region"`, `aria-labelledby` et `inert` quand il est fermé.
- Clavier sur les en-têtes : flèches haut/bas (en boucle), Début, Fin déplacent le focus sans ouvrir. Entrée ou Espace ouvre.
- `collapsible` permet de refermer l'étape ouverte (index −1).
- Pointeur ou focus à l'intérieur : défilement auto suspendu. La sortie de focus n'est prise en compte que si le focus quitte vraiment le composant.
- Le média est `aria-hidden`. Si un item a `href`, seule la carte active est cliquable (tabIndex −1).
- Mouvement réduit : transitions à 0,01 s et pas de défilement auto.

### Reconstruire avec un agent

1. Écrire `springEasing` ou le réutiliser.
2. Monter la section : en-tête optionnel, grille, liste ordonnée d'items (en-tête bouton, panneau grille, barre de progression), puis colonne média avec cadre et cartes empilées.
3. Écrire le CSS : grille 0fr→1fr, états ouverts, carte pilule vs carte active, mode empilé.
4. Écrire le calcul de position du cadre dans un effet de mise en page, observé au redimensionnement.
5. Ajouter défilement auto, pause par survol ou focus, navigation clavier.
6. Critères de fin : toutes les 2 s, l'étape suivante s'ouvre, le cadre glisse à son niveau et l'image se métamorphose par une pilule. Ouvrir la dernière étape ne pousse jamais le cadre sous la liste. Sous 720 px, chaque étape montre sa propre image. Lecteur d'écran : boutons et régions correctement liés.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne pas animer `height` ni mesurer les panneaux pour l'ouverture : la grille 0fr→1fr suffit.
- Calculer la position du cadre à partir du panneau ouvert donnerait une valeur fausse en cours d'animation ; il faut partir des lignes fermées au-dessus.
- La barre de progression doit être remontée à chaque index (clé), sinon l'animation ne repart pas.
- Le choix empilé dépend de la largeur du composant, pas de la fenêtre.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

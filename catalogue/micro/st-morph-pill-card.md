---
id: st-morph-pill-card
titre: "Morph Pill Card"
axe: micro
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [ludique, technique, futuriste]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Morph Pill Card

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Au repos, une pilule blanche : avatar rond à gauche, nom à droite.
- Au survol, au focus clavier ou au tap, la surface grandit en carte : l'avatar devient une grande image arrondie à gauche, le nom glisse à la place du titre, puis sous-titre, ligne méta, lignes à icône, description et bouton apparaissent quand la place existe.
- En sortant, tout revient dans la pilule.
- La carte s'ouvre par-dessus la page sans rien pousser.

## Quand l'utiliser

- Petite pilule avatar + nom qui se transforme en carte complète au survol, au focus ou au tap : la même surface, la même image et le même titre glissent entre deux mises en page mesurées, puis le contenu propre à la carte apparaît. Transitions CSS sur des propriétés personnalisées alimentées par des copies cachées mesurées au ResizeObserver, avec un easing ressort en linear() ; React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite + React 19 en JSX, aucune dépendance hors React (pas de layout animation ni de lib FLIP).
- Fichiers : `MorphPillCard.jsx`, `MorphPillCard.css`, `icons.jsx` (sept icônes au trait sur grille 24 : mail, phone, pin, clock, calendar, link, tag), `presets.js`, `index.js`, plus `src/lib/shape.js` (`springEasing`).
- Contenu : `image`, `imageAlt`, `title`, `subtitle`, `meta`, `rows` (`{ icon, text }`, icône nommée ou nœud), `description`, `buttonLabel`, `buttonHref`, `onButtonClick`.
- Comportement : `trigger` "hover" ou "click", `open` (contrôlé), `defaultOpen` false, `onOpenChange`, `origin` "center" ou "start".
- Tailles (px) : `avatarSize` 40, `cardWidth` 417, `imageWidth` 165, `cardMinHeight` 259, `cardRadius` 32, `imageRadius` 24, `fontSize` 16.
- Mouvement : `speed` 0.42 s, `bounce` 0.18.
- Presets : light (surface blanche, texte `#0b0b0b`), dark (surface `#18181b`), sand (surface `#f6f1e8`, bouton foncé). Chacun définit aussi le texte atténué, le bouton, l'ombre et le focus.

### Mécanique

- **Une seule surface** : la forme, l'image et le titre sont les mêmes éléments dans les deux états. Le morphing n'est qu'une transition de leurs boîtes entre deux jeux de variables CSS.
- **Mesure** par deux copies cachées (`visibility: hidden`, `inert`) : la largeur du titre seul et la hauteur du corps de carte à la largeur cible.
  - ResizeObserver sur les deux copies, plus une relecture après `document.fonts.ready` et à chaque `loadingdone`.
  - La copie du titre doit être `inline-block` : l'observateur ne signale rien pour une boîte inline.
- **Géométrie dérivée** (marge 8, écart 10) :
  - hauteur pilule = 16 + avatar ; largeur pilule = 8 + avatar + 10 + largeur titre + 16 ;
  - gauche du corps = 8 + largeur image + 10 ; largeur corps = carte − gauche − 16 ;
  - hauteur carte = max(minimum, hauteur corps + 26) ; hauteur de ligne = arrondi(police × 1.25).
  - Titre fermé : à droite de l'avatar, centré verticalement. Ouvert : en haut du corps (14 px).
- **Variables CSS** écrites sur la racine : tailles pilule et carte, avatar, image, rayons, positions du titre (fermé et ouvert), corps, durée et easing ressort, couleurs.
- **Transitions** (même durée, même ressort) :
  - surface : largeur, hauteur et rayon (de demi-hauteur à cardRadius) ;
  - image : de l'avatar rond à un rectangle de largeur image × (hauteur carte − 16), rayon imageRadius ;
  - titre : left et top.
- **Contenu propre à la carte** : opacité 0 et décalage de 4 px au repos.
  - Ouverture : apparition en 0.3 s et glissement en 0.4 s, après un délai de 35 % de la durée.
  - Fermeture : disparition en 0.12 s sans délai, pour ne jamais être écrasé par la surface qui rétrécit.
  - Le corps contient un espace réservé de la hauteur du titre, puis sous-titre et méta, lignes à icône, et un pied poussé en bas (description et bouton).
- **Empreinte** : la racine réserve seulement la taille de la pilule (inline-block). La surface est absolue : centrée et translatée de −50 % en mode center, ancrée en haut à gauche en mode start. z-index 20 quand elle est ouverte. `text-align: left` imposé.

### Interaction et accessibilité

- Mode hover : entrée et sortie du pointeur sauf tactile ; focus ouvre ; blur ferme si le focus quitte vraiment le composant ; un tap tactile bascule.
- Mode click : clic, Entrée ou Espace basculent ; la surface prend `role="button"`.
- Surface focusable avec `aria-expanded` et `aria-label` égal au titre ; Échap ferme.
- Corps en `aria-hidden` quand il est fermé ; le bouton (lien si `buttonHref`) n'est tabulable qu'ouvert.
- Focus visible : anneau de 2 px ajouté à l'ombre.
- `prefers-reduced-motion` : transitions de la surface, de l'image et du titre réduites à 0.01 s.

### Reconstruire avec un agent

1. Créer un projet Vite + React 19 en JS, sans autre dépendance, et écrire `springEasing`.
2. Écrire les icônes et les presets.
3. Écrire le rendu : racine à empreinte de pilule, surface, image, titre, corps, puis copies de mesure cachées qui réutilisent le même rendu de corps.
4. Écrire la mesure en `useLayoutEffect` (observateur et polices) et le calcul des variables.
5. Écrire le CSS à deux jeux de variables basculés par `.is-open`, et les transitions asymétriques du contenu.
6. Brancher les modes hover, click et contrôlé, le clavier et le tactile.
7. Critères de fin : la pilule devient la carte sans fondu croisé visible ; changer le titre ou charger une police tardive ajuste encore les tailles ; rien autour ne bouge à l'ouverture ; à la fermeture, aucun texte n'est compressé.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne pas découper en deux composants avec fondu enchaîné : l'effet tient au partage des éléments.
- Copies de mesure en `inline-block`, jamais inline.
- Trop de rebond fait vibrer l'image en se posant.
- Le parent ne doit pas couper le débordement (`overflow: hidden`), sinon la carte est rognée.
- Écart notes/code : les notes parlent de copies cachées de la pilule et de la carte ; le code ne mesure que la largeur du titre et la hauteur du corps, le reste est calculé.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

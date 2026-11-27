---
id: 21st-dillionverma-morphing-text
titre: "Animation de texte Morphing Text (Dillion Verma)"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [futuriste, organique, technique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@dillionverma/components/morphing-text"
---

# Animation de texte Morphing Text (Dillion Verma)

> Recette importée du catalogue de Jeff Martini, d'après Dillion Verma (https://21st.dev/@dillionverma/components/morphing-text). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un grand mot centré (`40pt`, puis `6rem` en `lg`, gras) qui se transforme en boucle en le mot suivant d'une liste.
- Pendant la transition, les lettres semblent fondre et couler les unes dans les autres, avec des bords nets plutôt qu'un simple fondu flou.
- Pause d'une demi-seconde sur chaque mot net, puis nouvelle transformation d'une seconde et demie.

## Quand l'utiliser

- Deux mots superposés qui se fondent l'un dans l'autre comme une matière liquide : flou croisé piloté en requestAnimationFrame, puis filtre SVG feColorMatrix qui seuille l'alpha pour durcir les bords.
- Éviter sur le texte courant : réserver aux titres et aux accroches.

## Mise en œuvre

### Stack et API

- Fichier : `components/ui/morphing-text.tsx`, export nommé `MorphingText`.
- Aucune dépendance npm ; utilitaire `cn` depuis `@/lib/utils`.
- Props : `texts` (tableau de chaînes, obligatoire), `className` optionnel.
- Constantes : temps de transformation `1.5` s, temps de pause `0.5` s.
- Conteneur : relatif, centré, limité à `max-w-screen-md`, hauteur `h-16` puis `md:h-24`, gras, `leading-none`, avec le filtre CSS `url(#threshold) blur(0.6px)`.

### Mécanique

1. Deux `span` absolus superposés (`absolute inset-x-0 top-0 m-auto`) : le mot courant et le mot suivant.
2. Une boucle `requestAnimationFrame` calcule le temps écoulé `dt` à chaque image et l'enlève à un compteur de pause.
3. Tant que la pause est positive : phase de repos, le mot suivant est net à 100 %, l'autre invisible.
4. Quand la pause tombe à zéro : phase de transformation. Un compteur de progression avance ; la fraction vaut progression / 1,5 s, plafonnée à 1.
5. À chaque image, styles écrits directement dans le DOM via des refs (pas de rendu React) :
   - mot entrant : flou `min(8 / f − 8, 100)` px, opacité `f^0.4` ;
   - mot sortant : mêmes formules avec `1 − f`.
   Le flou explose quand la fraction approche zéro et s'annule quand elle vaut 1.
6. Quand la fraction atteint 1, la pause est réarmée et l'index du mot avance ; les contenus texte des deux `span` sont réécrits à partir de l'index (modulo la longueur).
7. Le secret visuel : un SVG caché définit un filtre `feColorMatrix` qui laisse les couleurs mais remplace l'alpha par `255 × alpha − 140`. Tout pixel peu opaque devient transparent, tout pixel assez opaque devient plein : les deux flous qui se chevauchent fusionnent en une forme unique aux bords nets (effet « gooey »).
8. Un très léger `blur(0.6px)` après le seuil adoucit l'aliasing.

### Interaction et accessibilité

- Aucune interaction ; boucle infinie sans pause au survol ni bouton d'arrêt.
- Les `span` sont remplis par `textContent` : le contenu change en continu, un lecteur d'écran peut lire les deux mots, ou des états intermédiaires.
- Aucune gestion de `prefers-reduced-motion` : la boucle tourne toujours, ce qui est problématique pour les personnes sensibles au mouvement.
- La boucle continue même quand le composant est hors écran ou l'onglet en arrière-plan (ralenti par le navigateur, mais jamais arrêté).
- Responsive par paliers de taille et de hauteur ; un mot long dépasse la largeur `max-w-screen-md`.

### Reconstruire avec un agent

1. Créer un composant client avec `texts`, `className`, et en option `morphTime` et `cooldownTime`.
2. Poser deux `span` superposés et un SVG caché avec un filtre de seuil alpha à identifiant UNIQUE (via `useId`).
3. Écrire la boucle `requestAnimationFrame` avec deux phases (pause, transformation) et des refs pour les compteurs.
4. Appliquer flou et opacité directement en style via les refs ; avancer l'index en fin de transformation.
5. Ajouter une version accessible : un `span` `sr-only` avec `aria-live="polite"` mis à jour une fois par mot, et `aria-hidden` sur la partie visuelle.
6. Avec `prefers-reduced-motion`, afficher les mots en fondu simple, ou le premier mot seulement.
7. Suspendre la boucle hors écran (`IntersectionObserver`).
8. Critères de fin :
   - les transitions montrent une fusion à bords nets, pas un fondu flou ;
   - deux instances sur la même page ne se perturbent pas ;
   - en mouvement réduit, pas de boucle de flou ;
   - un lecteur d'écran annonce chaque mot une fois.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Identifiants SVG globaux (`filters`, `threshold`) : deux instances sur la page créent des doublons d'`id`.
- La boucle dépend de `doMorph` et `doCooldown` mémorisés sur `texts` : passer un tableau littéral à chaque rendu recrée la boucle en continu ; mémoriser le tableau côté parent.
- Le seuil alpha agit sur toute la couleur : un texte en dégradé ou semi-transparent est dénaturé. Utiliser une couleur pleine.
- `Date` est utilisé à chaque image ; `performance.now()` serait plus précis.
- La hauteur fixe `h-16` / `h-24` doit correspondre à la taille de police, sinon le texte déborde.
- Dépend de l'alias `@/lib/utils`.
- Description publiée très vague ; la vraie technique (seuil alpha) n'y est pas décrite.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

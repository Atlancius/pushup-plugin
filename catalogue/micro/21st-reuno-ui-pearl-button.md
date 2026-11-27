---
id: 21st-reuno-ui-pearl-button
titre: "Bouton Pearl Button (reuno-ui)"
axe: micro
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [luxe, chaleureux, minimal]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@reuno-ui/components/pearl-button"
---

# Bouton Pearl Button (reuno-ui)

> Recette importée du catalogue de Jeff Martini, d'après reuno-ui (https://21st.dev/@reuno-ui/components/pearl-button). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un bouton pilule (rayon 100 px) presque noir `#080808`, très volumineux : texte 25 px, padding 32 px × 45 px.
- Relief : lueur blanche en haut de la face interne, ombre noire fine en bas, halo blanc diffus en bas, plus une grande ombre portée sous le bouton.
- Deux reflets : une large ellipse claire qui couvre le haut, et une calotte brillante plus étroite à 6 % des bords.
- Libellé blanc à 70 % précédé d'une étoile creuse ; au survol, l'étoile devient pleine.
- Le texte s'estompe vers le bas grâce à un masque dégradé.
- Survol : le texte et le grand reflet montent un peu, la calotte descend et pâlit, la lueur interne s'intensifie.
- Appui : le bouton descend de 4 px.

## Quand l'utiliser

- Gros bouton pilule noir à l'aspect de perle laquée : pile d'ombres internes claires et sombres, reflet en demi-ellipse et calotte brillante en pseudo-éléments, texte fondu vers le bas par masque, petit glissement au survol et enfoncement au clic. CSS pur injecté par un élément style.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Aucune dépendance.
- Fichier : `src/components/ui/pearl-button.tsx`, export nommé `PearlButton`.
- Props : tous les attributs natifs de `button`, plus `label` (défaut `Pearl Button`) et `className` (défaut chaîne vide).
- Variables CSS locales : `--bg` `#080808`, `--white` `#ffe7ff` (déclarée, inutilisée), `--radius` `100px`.
- Transitions : `all 0.2s ease` sur le bouton et le texte, `all 0.3s ease` sur les reflets.
- Caractères décoratifs : deux étoiles Unicode (creuse, pleine).

### Mécanique

1. Un bloc `style` dans le JSX déclare la classe `.pearl-button` et ses descendants ; le composant rend un `button` contenant `.wrap` puis un paragraphe avec deux `span` et le libellé.
2. Le volume vient de cinq `box-shadow` empilées : trois internes (clair en haut, sombre en bas, clair diffus en bas) et deux externes (grande ombre douce, ombre courte et serrée).
3. `.wrap::before` : ellipse blanche à 12 %, plus large que le bouton (-15 % de chaque côté), qui descend jusqu'à 25 % du bas : c'est le reflet principal.
4. `.wrap::after` : bande à coins hauts arrondis (22 px), dégradé vertical blanc 30 % vers transparent, plus une ombre interne blanche fine en haut : la brillance.
5. Le paragraphe porte `mask-image` linéaire (opaque à 40 %, transparent en bas) et un léger décalage vertical.
6. Échange d'étoile : la seconde est masquée par défaut, la première est masquée au survol.
7. Les états `:hover` et `:active` redéfinissent seulement la pile d'ombres et les translations.

### Interaction et accessibilité

- C'est un vrai `button`, donc clavier et clic natifs.
- `outline: none` supprime tout indicateur de focus : à remplacer par un `:focus-visible` visible.
- Les étoiles sont lues par les lecteurs d'écran : les mettre en `aria-hidden`.
- Pas de gestion de `prefers-reduced-motion` (mouvements faibles, acceptable mais à couper par principe).
- Taille fixe très grande : prévoir des tailles réduites pour le mobile.
- Pas d'état désactivé stylé.

### Reconstruire avec un agent

1. Écrire le style dans un module CSS ou en couche Tailwind `@layer components`, pas dans un `style` injecté.
2. Exposer `size` (sm, md, lg) qui ajuste police et padding, et `icon` à la place des étoiles codées en dur.
3. Reproduire la pile d'ombres et les deux pseudo-éléments sur un enfant interne `overflow: hidden`.
4. Ajouter focus visible, état désactivé et mouvement réduit.
5. Critères de fin : relief lisible sur fond clair et sombre ; focus clavier visible ; aucune duplication de règles CSS quand dix boutons sont rendus ; enfoncement au clic perceptible.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Licence non déclarée : s'inspirer de la mécanique, ne pas réutiliser le code tel quel sans accord de l'auteur.
- Le bloc `style` est réinjecté à chaque instance : règles dupliquées et classe globale susceptible d'entrer en collision.
- `div` et `p` à l'intérieur d'un `button` : HTML invalide (contenu phrasé attendu) ; utiliser des `span`.
- `transition: all` anime aussi des propriétés inattendues ; lister les propriétés.
- Pas de `type="button"` par défaut : dans un formulaire, le bouton soumet.
- L'aperçu public est hébergé sous un autre identifiant d'auteur que la page : attribution à vérifier.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: 21st-designali-in-animated-text
titre: "animation de texte Animated Text (Ali Imam)"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [brutal, ludique, editorial]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@designali-in/components/animated-text"
---

# animation de texte Animated Text (Ali Imam)

> Recette importée du catalogue de Jeff Martini, d'après Ali Imam (https://21st.dev/@designali-in/components/animated-text). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un mot ou une courte phrase en très grand (150 px par défaut), centré horizontalement et verticalement dans son conteneur.
- Chaque lettre passe en boucle d'une graisse très fine à une graisse très lourde, puis revient.
- Les lettres ne battent pas ensemble : une vague de graisse traverse le mot.
- Aucun changement de couleur ni de position, seule l'épaisseur du trait bouge.

## Quand l'utiliser

- Texte géant dont chaque lettre « respire » en faisant varier l'axe de graisse d'une police variable, avec un décalage de phase par lettre ; keyframes CSS injectées par styled-jsx.
- Éviter sur le texte courant : réserver aux titres et aux accroches.

## Mise en œuvre

### Stack et API

- Aucune dépendance npm. Fichier : `src/components/ui/animated-text.tsx`, avec `"use client"`.
- Export : `AnimatedText`.
- Props et défauts :
  - `text` (obligatoire, chaîne) ;
  - `fontSize` `150` (px) ;
  - `minWeight` `0` et `maxWeight` `840` ;
  - `animationDuration` `1.5` (secondes, un aller) ;
  - `delayMultiplier` `0.25` (secondes de décalage entre deux lettres).
- Police : classe `font-sans` ; l'effet n'existe que si cette police est variable sur l'axe `wght`.
- Easing : `cubic-bezier(0.37, 0, 0.63, 1)` (sinusoïdal entrée-sortie), `alternate`, `infinite`, remplissage `both`.

### Mécanique

1. Le texte est découpé caractère par caractère ; chaque caractère devient un `span` masqué aux lecteurs d'écran.
2. Chaque `span` porte en style inline l'animation nommée `breath` avec la durée et l'easing ci-dessus, et une graisse de départ égale à `minWeight` via `font-variation-settings`.
3. Les keyframes `breath` vont de `"wght"` minimal à `"wght"` maximal ; elles sont écrites dans un bloc `<style jsx>` à l'intérieur du paragraphe, avec les bornes interpolées depuis les props.
4. Après montage, un effet parcourt les `span` du paragraphe et fixe `animationDelay` à `(i - n/2) × delayMultiplier` secondes : les premières lettres ont un délai négatif, donc démarrent déjà en cours de cycle.
5. Le décalage croît de gauche à droite : la vague balaie le mot dans un seul sens, elle ne part pas du centre.
6. Le paragraphe porte `aria-label` égal au texte complet pour la lecture accessible.

### Interaction et accessibilité

- Aucune interaction : ni survol, ni clic, ni focus.
- Lecture : le paragraphe annonce le texte via `aria-label`, les lettres sont `aria-hidden`. Un `aria-label` sur un `p` sans rôle est mal pris en charge par certains lecteurs ; préférer un texte `sr-only` frère.
- `prefers-reduced-motion` non géré : la boucle tourne sans fin.
- Taille fixe en pixels : un mot long déborde sur mobile ; prévoir `clamp()` ou une taille relative.

### Reconstruire avec un agent

1. Choisir une police variable avec axe `wght` (Inter, Roboto Flex, etc.) et vérifier sa plage réelle (souvent 100 à 900).
2. Déclarer les keyframes dans une feuille globale ou un module CSS, pas dans `<style jsx>`.
3. Découper le texte en `span` et calculer le délai par lettre dans le rendu (style inline), sans effet DOM.
4. Si l'on veut vraiment une vague depuis le centre, utiliser la distance absolue au milieu, `|i - (n-1)/2|`, comme facteur de délai.
5. Désactiver l'animation sous `prefers-reduced-motion` et fixer une graisse moyenne.
6. Critères de fin : la graisse varie visiblement sur chaque lettre ; le décalage suit la règle voulue ; aucun saut de mise en page gênant ; le texte est lu une seule fois par un lecteur d'écran.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Licence non déclarée : s'inspirer de la mécanique, ne pas réutiliser le code tel quel sans accord de l'auteur.
- Écart description/code : la page parle d'un décalage qui part du centre vers l'extérieur ; le calcul réel est linéaire de gauche à droite.
- `<style jsx>` est la syntaxe de styled-jsx (Next.js). Hors Next ou sans le plugin Babel, la balise est rendue telle quelle ou ignorée, et les keyframes n'existent pas : rien ne bouge.
- Le style inline pose `fontFeatureSettings: "wght"`, qui n'a aucun sens (c'est un axe de variation, pas une fonctionnalité OpenType) ; inoffensif mais inutile.
- `minWeight` `0` et `maxWeight` `840` dépassent la plage de la plupart des polices ; le navigateur borne silencieusement.
- Faire varier la graisse change la largeur des glyphes : le mot entier « pompe » horizontalement à chaque cycle.
- Le délai est posé par un effet après le premier rendu : une image sans décalage peut apparaître au montage.
- Les espaces deviennent des `span` animés aussi ; sans `white-space: pre`, plusieurs espaces se fondent.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

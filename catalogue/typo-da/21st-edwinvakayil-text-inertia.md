---
id: 21st-edwinvakayil-text-inertia
titre: "Animation de texte Text Inertia (Edwin Vakayil)"
axe: typo-da
niveau: spectaculaire
familles: [react]
ambiances: [ludique, brutal, futuriste]
dependances: [motion]
poids_js_kb: 35
cout_mobile: moyen
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@edwinvakayil/components/text-inertia"
---

# Animation de texte Text Inertia (Edwin Vakayil)

> Recette importée du catalogue de Jeff Martini, d'après Edwin Vakayil (https://21st.dev/@edwinvakayil/components/text-inertia). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une phrase centrée, mots répartis en `flex-wrap` avec un écart horizontal de `0.3em` et vertical de `0.12em`, interligne serré.
- Quand le pointeur traverse un mot, celui-ci part dans le sens du mouvement (translation et légère rotation) puis revient en oscillant doucement.
- Un geste rapide projette plus loin qu'un geste lent ; sans vitesse mesurable, les mots alternent un petit saut vers le haut, à droite puis à gauche.
- Les mots ne sont pas sélectionnables et gardent le curseur par défaut.

## Quand l'utiliser

- Phrase dont chaque mot est bousculé par le passage du pointeur, dans la direction et avec la force du geste, puis revient en place avec une inertie molle. Technique clé : vitesse du pointeur mesurée au niveau du conteneur et lue par chaque mot à l'entrée, cible poussée puis remise à zéro après 150 ms, ressorts lourds Motion.
- Éviter sur le texte courant : réserver aux titres et aux accroches.

## Mise en œuvre

### Stack et API

- Dépendance : `motion` (import `motion/react` : `motion`, `useMotionValue`, `useSpring`, `MotionConfig`, `useReducedMotion`).
- Fichier unique : `src/components/ui/text-inertia.tsx`, avec `"use client"`. Export par défaut `TextInertia`, type `TextInertiaProps`.
- Props : `text` (phrase courte par défaut), `intensity` (`1`), `wordClassName`, `className`, et toutes les props d'une `div` sauf `children`. `aria-label`, `onPointerMove` et `onPointerLeave` sont interceptés puis relayés.
- Constantes : translation max 46 px, rotation max 18°, délai de retour 150 ms.
- Ressort : `stiffness` 58, `damping` 16, `mass` 1.35, `restDelta` 0.001 (ressort lent et lourd, d'où l'effet d'inertie).
- Aucune couleur ni police imposée : tout passe par `className` et `wordClassName`.

### Mécanique

1. Le texte est découpé sur les blancs ; chaque mot devient un `motion.span` `inline-block` avec `will-change-transform`.
2. Le conteneur écoute `pointermove` et calcule la vitesse comme la différence de position entre deux événements successifs (en pixels par événement, pas par seconde). Elle est stockée dans une référence partagée, sans rendu React.
3. À la sortie du conteneur, la dernière position et la vitesse sont remises à zéro.
4. Chaque mot possède trois valeurs cibles (`x`, `y`, rotation) et trois ressorts qui les suivent.
5. À l'entrée du pointeur sur un mot, on lit la vitesse partagée et on calcule une poussée : vitesse × intensité × 2,2 en translation, (vitesse x − vitesse y) × intensité × 0,5 en rotation.
6. Si une composante est inférieure à 1 en valeur absolue, une valeur de repli prend le relais : ±10 px × intensité en x selon la parité de l'index, −7 px × intensité en y, ±6° × intensité en rotation.
7. Chaque poussée est bornée aux maxima, appliquée aux cibles, puis un minuteur de 150 ms remet les cibles à zéro. Les ressorts produisent l'aller puis le retour amorti.
8. Un nouveau passage avant la fin du minuteur l'annule et repart de la nouvelle poussée. Le minuteur est nettoyé au démontage.

### Interaction et accessibilité

- Le texte complet est rendu une fois en `sr-only` (ou la valeur d'`aria-label` si fournie) ; les mots animés sont en `aria-hidden`. Le lecteur d'écran lit donc une phrase normale.
- Mouvement réduit : préférence système lue via `useReducedMotion` ; dans ce cas, aucune poussée n'est appliquée.
- Événements pointeur : fonctionne à la souris, au stylet et au doigt qui glisse.
- Manque : aucune réaction au clavier (purement décoratif, ce qui est acceptable).
- Manque : la vitesse dépend de la fréquence des événements du navigateur, donc l'amplitude varie d'un appareil à l'autre.

### Reconstruire avec un agent

1. Créer le composant client, découper le texte en mots, rendre le texte complet en `sr-only` et les mots en `aria-hidden`.
2. Mesurer la vitesse du pointeur au niveau du conteneur dans une référence, la remettre à zéro à la sortie.
3. Pour chaque mot : trois valeurs cibles, trois ressorts lourds, un gestionnaire d'entrée qui pousse puis programme le retour.
4. Ajouter les replis pour les gestes lents et les bornes de translation et de rotation.
5. Optionnel : normaliser la vitesse par le temps écoulé (`event.timeStamp`) pour un rendu identique sur tous les écrans.
6. Critères de fin : un balayage rapide de gauche à droite projette les mots vers la droite ; un passage lent produit le petit saut alterné ; avec mouvement réduit, rien ne bouge ; un lecteur d'écran lit la phrase d'un seul tenant.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Licence non déclarée : s'inspirer de la mécanique, ne pas réutiliser le code tel quel sans accord de l'auteur.
- Description publiée vide ; la page rattache le composant à la bibliothèque d'un autre compte (Dali Agents) et l'aperçu est hébergé sous ce compte : vérifier qui est l'auteur réel avant toute réutilisation.
- Un composant `ReducedMotionConfig` et un contexte de forçage sont définis mais jamais utilisés : code mort, le contexte vaut toujours `false`.
- `aria-label` est consommé pour le texte masqué et n'est pas posé sur la `div` ; passer un libellé ne change donc que le texte lu.
- Clé des mots construite avec le mot et son index : changer le texte remonte les mots modifiés et coupe leur animation en cours.
- Alias `@/lib/utils` supposé.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

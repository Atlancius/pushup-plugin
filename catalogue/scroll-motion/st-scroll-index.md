---
id: st-scroll-index
titre: "Scroll Index"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, luxe, minimal]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Scroll Index

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- En défilant la page, l'écran se remplit d'une photo plein cadre avec, au centre, le nom du projet en très grand et en blanc.
- Une colonne de vignettes translucides, au milieu de l'écran, indique le projet affiché ; la vignette active est entourée d'un anneau et légèrement agrandie.
- Chaque écran de défilement fait passer au projet suivant par une transition : zoom par défaut, ou fondu, glissement, flou.
- Cliquer une vignette glisse jusqu'au projet ; glisser le long de la colonne fait défiler les projets.

## Quand l'utiliser

- Index de projets piloté par le défilement : une section haute d'un écran par projet avec une scène collante, où chaque projet prend tour à tour la scène en image plein cadre avec son nom géant, et une colonne de vignettes marque la position. DOM et CSS, position sticky, changements par bascule de classe sur des calques empilés, React seul.
- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune dépendance hors `react` et `react-dom`.
- `position: sticky` sur une piste haute, une lecture de défilement par image d'animation, unités `cqw` pour le titre.
- Fichiers : `ScrollIndex.jsx`, `ScrollIndex.css`, `presets.js`, `index.js`. Export nommé de la liste des transitions.
- Items : `src` image ou vidéo, `title`, `alt`, `poster`, `thumb`.
- Props et défauts :
  - `preset` `night`, `theme`, `label` « Project index ».
  - `transition` zoom (ou fade, slide, blur).
  - Bande : `dock` center (ou left, right, bottom), `thumbSize` 56 px, `follow` faux, `draggable` vrai.
  - `titleSize` 0.18 de la largeur de scène, `duration` 0.7 s, `inset` 0 px.
  - `onChange`.
- Presets :
  - `night` : fond #0a0a0a, texte blanc, bande gris foncé à 55 %, voile dégradé noir de 5 à 25 %.
  - `bright` : fond #f4f4f2, bande blanche à 40 %, voile de 0 à 18 %.
  - `ink` : fond noir, texte et anneau crème #f6e7c8, voile de 20 à 50 %.

### Mécanique

- Piste : la section mesure nombre d'items × 100vh. À l'intérieur, une scène `sticky` en haut, haute de 100vh, `overflow: hidden`, `container-type: inline-size`.
- Lecture du défilement :
  - Sur `scroll` et `resize`, une seule lecture regroupée par image d'animation.
  - Progression = −haut de section / (hauteur − hauteur de fenêtre), bornée à [0, 0.9999].
  - Item = plancher de progression × n. Parts égales de piste par item.
  - État mis à jour et `onChange` appelé seulement au changement.
- Saut vers un item : défiler la fenêtre jusqu'au milieu de sa part, en douceur sauf mouvement réduit. La position de défilement de la page reste l'unique source de vérité.
- Calques :
  - Toutes les images empilées en absolu, en `cover`, seule l'active opaque.
  - Transition d'opacité sur la durée, de transform sur 1.4 × durée avec cubic-bezier(0.22, 1, 0.36, 1), de filtre sur la durée.
  - Les calques inactifs prennent l'état de repos de la transition : zoom = échelle 1.2, slide = décalage vertical 12 %, blur = flou 24 px et échelle 1.05, fade = simple transparence.
- Voile en dégradé par-dessus les images pour la lisibilité du titre.
- Titres :
  - Tous empilés dans une même cellule de grille centrée.
  - Graisse 500, interlettrage −0.045em, interligne 0.9, sans retour à la ligne.
  - Taille en `cqw`. Repos inactif à l'échelle 1.2, ou 30 % plus bas en slide, flou 16 px en blur, sans transformation en fade.
- Vidéo : seule la vidéo du calque actif joue, muette, en boucle.
- Bande :
  - Liste flex verticale (horizontale si `dock` bottom), fond translucide flouté en `backdrop-filter`.
  - Coins de 16 px, vignettes carrées de 10 px de rayon, opacité 0.5, active à 1 avec anneau de 2 px et échelle 1.06.
- Mode `follow` : chaque élément est translaté pour que la vignette active reste au centre de la bande. Calcul CSS à partir de l'index actif, du nombre, de la taille et de l'écart.
- `inset` : la fenêtre d'image devient un cadre arrondi de 18 px en retrait.

### Interaction et accessibilité

- Défilement natif de la page : bouton retour, restauration de position et défilement clavier marchent sans code.
- Vignettes : boutons libellés par le titre, `aria-current` sur l'active. Clic qui fait glisser la page.
- Glisser sur la bande :
  - Seuil de 4 px, capture du pointeur.
  - Position du pointeur le long de la bande convertie en index, saut immédiat sans animation.
  - Le clic suivant un glisser est neutralisé.
- Section avec `aria-label`. Bande dans un `nav` libellé « Items ».
- Titres dans une région `aria-live` polie, inactifs `aria-hidden`. Calques inactifs `aria-hidden`.
- `prefers-reduced-motion` : transitions à zéro et sauts instantanés au clic.
- Pas de boucle permanente : la lecture n'a lieu qu'au défilement.

### Reconstruire avec un agent

1. Créer le projet Vite React JS et les quatre fichiers du composant.
2. Poser le CSS : piste à n × 100vh, scène collante, calques empilés, voile, titres empilés, états de repos par classe de transition, bande et variantes de position.
3. Écrire la lecture de défilement regroupée par rAF et la conversion en index par parts égales.
4. Écrire le saut vers le milieu d'une part et le glisser sur la bande.
5. Ajouter lecture vidéo de l'actif, mode `follow`, `inset`, presets.
6. Placer le composant directement dans le flux de la page, sans parent masquant.
7. Critères de fin :
   - Chaque écran de défilement change de projet avec la transition choisie.
   - La vignette active suit.
   - Un clic sur une vignette glisse jusqu'au bon projet.
   - Le bouton retour du navigateur ramène à la bonne position.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne jamais placer le composant dans un ancêtre en `overflow: hidden`, une modale qui défile ou un conteneur rogné : il devient le conteneur de défilement et la scène ne colle plus.
- Lire `getBoundingClientRect` à chaque événement de défilement sans regroupement fait chuter la fluidité.
- Ne pas monter ou démonter les calques pendant le défilement : seule la classe bascule.
- `100vh` sur mobile inclut parfois la barre d'adresse : tester la scène collante sur iOS.
- `touch-action: none` sur la bande empêche le défilement de page au doigt au-dessus d'elle.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

---
id: st-zoom-reveal
titre: "Zoom Reveal"
axe: scroll-motion
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, luxe, futuriste]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Zoom Reveal

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Au repos, la scène se lit comme une phrase : un mot, une petite image arrondie, un second mot.
- En défilant, l'image grandit depuis son centre et ses coins se redressent jusqu'au plein écran. Les deux mots restent collés à ses bords et sortent par les côtés.
- Vers la fin, un libellé de lecture avec une icône ronde apparaît au milieu.
- Démo : paysage de canyon entre « North » et « Light », libellé « Begin the film », preset `paper`.

## Quand l'utiliser

- Une petite pilule d'image ou de vidéo entre deux mots s'ouvre en plein cadre au défilement, en poussant les mots hors de l'écran, puis un libellé de lecture apparaît. DOM pur : scène sticky sur une piste haute, interpolation linéaire de la progression, React seul.
- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. Police Inter.
- `src` (image ou vidéo, détectée par l'extension mp4, webm, mov ou m4v), `poster`, `alt`, `leftText`, `rightText`, `playLabel` ("Play"), `href` ou `onPlay`, `preset` 'paper', `theme`.
- Piste : `length` 4 (hauteur de la section en écrans).
- Cadre au repos, en fraction de la scène : `startWidth` 0.15, `startHeight` 0.05. `startRadius` 50 px (0 à l'arrivée), `gap` 16 px entre cadre et mots.
- Texte : `fontSize` 0.029 de la largeur de scène, avec un plancher de 20 px. `revealAt` 0.85.
- Presets : `paper` (fond #ffffff, texte #0b0b0b, cadre #d9d9d9, disque de lecture noir à 55 %, icône blanche), `night` (#0a0a0b, texte #f2f2f2), `sand` (#efe9df, texte #2b2118). Le libellé doit se lire sur l'image, pas sur la page.

### Mécanique

1. **Piste et scène collante.** La section fait `length` × 100vh. À l'intérieur, une scène `position: sticky` en haut, de 100vh, débordement masqué. C'est aussi le conteneur cqw.
2. **Tout part du centre.** Un point de taille nulle au centre de la scène sert d'origine.
   - Le cadre est absolu en (0, 0) et centré par `translate: -50% -50%`.
   - Les mots sont aussi absolus en (0, 0), sur une ligne, interlignage 1.
   - Le libellé est centré de la même façon, au-dessus (z-index 2), en opacité 0.
3. **Progression.** À chaque frame demandée :
   - on lit le rectangle de la section et la hauteur de la scène ;
   - la course vaut hauteur de section − hauteur de scène (au moins 1) ;
   - t = −haut de section / course, borné à [0, 1] ;
   - on sort tout de suite si t n'a pas changé.
4. **Interpolation linéaire pure, sans courbe.**
   - Largeur : de startWidth × W à W.
   - Hauteur : de startHeight × hauteur de scène à la hauteur de scène.
   - Rayon : de startRadius à 0.
   - Défiler est l'easing ; une courbe en plus décollerait le zoom de la main.
5. **Mots épinglés aux bords.**
   - Mot gauche : décalé de −100 % de sa largeur, moins (demi-largeur du cadre + gap) px, et centré en Y.
   - Mot droit : décalé de (demi-largeur + gap) px, et centré en Y.
   - Ils sont poussés exactement à la vitesse de croissance du cadre.
6. **Libellé.**
   - Visibilité = (t − revealAt) / (1 − revealAt), bornée à [0, 1].
   - Au-delà de 0,5 : pointeur actif et tabulable ; en dessous : ni l'un ni l'autre.
   - Lien si `href`, bouton sinon.
   - L'icône est un disque de 1,4 em qui grossit à 1.12 au survol.
7. **Planification.** Défilement (écouteur passif) et redimensionnement de la fenêtre déclenchent une seule rAF à la fois. Un ResizeObserver sur la scène fait de même. Première peinture immédiate au montage.
8. **Vidéo.** Muette, en boucle, inline, préchargement des métadonnées. Un IntersectionObserver la lance quand la section est visible et la met en pause sinon (promesse de lecture rattrapée).

### Interaction et accessibilité

- Aucune interaction hors défilement et libellé. Le libellé n'est focusable qu'une fois visible. Focus visible : contour de 2 px décalé de 6 px.
- Les mots sont du vrai texte. L'image garde son `alt`.
- Mouvement réduit : t forcé à 1, donc plein cadre d'emblée, mots hors champ, libellé visible, pas de lecture automatique.
- Hors écran : la vidéo est en pause. Les calculs ne tournent que sur défilement ou redimensionnement.

### Reconstruire avec un agent

1. Rendre section > scène collante > centre > (mot gauche, cadre avec média, mot droit, libellé).
2. Écrire le CSS : hauteur de piste par variable, scène sticky, placements depuis le centre, taille de mot en cqw avec plancher.
3. Écrire l'effet de montage : fonction de peinture idempotente, planification rAF unique, écouteurs, observateurs, nettoyage.
4. Ajouter la gestion vidéo et le mode mouvement réduit.
5. Critères de fin : au début de la section, on lit « mot, image, mot » sur une ligne. À mi-course, les mots sont à mi-chemin des bords. En fin de course, l'image couvre tout l'écran sans coins arrondis et le libellé est cliquable. Remonter rejoue exactement l'inverse.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Ne jamais mettre le composant dans un ancêtre en `overflow: hidden` : il devient le conteneur de défilement et la scène ne colle plus. La démo le place directement dans la section.
- Ajouter un easing sur la progression casse la sensation de contrôle direct.
- Lire la géométrie dans l'écouteur de défilement lui-même, sans rAF, provoque des recalculs forcés.
- Écart dans l'original : la note dit que le zoom couvre « tout sauf le dernier écran », avec une tenue en plein cadre. Or le calcul fait courir t sur toute la zone collante, donc il n'y a pas de tenue. Pour en obtenir une, diviser par une course réduite d'un écran.
- Preset `night` : disque presque blanc et icône blanche, donc icône invisible. Corriger `playText` ou `play`.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

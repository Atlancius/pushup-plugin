---
id: st-parallax-row
titre: "Parallax Row"
axe: scroll-motion
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, organique, minimal]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Parallax Row

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une bande horizontale de cadres portrait, paysage et carrés, accrochés à des hauteurs différentes comme des tirages au mur.
- Certains cadres se chevauchent légèrement (écart négatif), le rythme est volontairement irrégulier.
- La bande dérive seule vers la gauche, en boucle sans couture visible.
- Dans chaque cadre, l'image est plus large que la fenêtre et glisse à l'inverse du déplacement du cadre : parallaxe dans chaque fenêtre.
- Glisser, molette, survol qui suspend, clic qui ouvre une visionneuse plein écran.

## Quand l'utiliser

- Bandeau infini de cadres photo de formes inégales qui dérive seul, chaque image glissant dans son propre cadre à contre-sens pour créer une parallaxe interne. DOM simple piloté par une boucle requestAnimationFrame, mise en page en unités cqh, React seul plus un portail pour la visionneuse.
- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX. Aucune dépendance d'exécution hors `react` et `react-dom` (portail).
- Fichiers : `ParallaxRow.jsx`, `ParallaxRow.css`, `presets.js`, `index.js`.
- La racine porte `container-type: size` et un `aspect-ratio` ; tout se dimensionne en `cqh` (hauteur du composant).
- Props et défauts :
  - `items` : chaînes d'URL ou objets `src`, `alt`, `caption`, et surcharges de forme `width`, `height`, `y`, `gap`, `depth`.
  - `preset` `paper`, `theme` (surcharge de couleurs), `label` « Gallery ».
  - Mise en page : `aspect` 1.556, `scale` 1, `radius` 0.
  - `parallax` 1 (multiplie toutes les profondeurs ; 0 aplatit).
  - Mouvement : `speed` 0.04 hauteur par seconde (négatif inverse), `pauseOnHover` vrai, `dragSensitivity` 1, `inertia` 0.5, `wheel` vrai.
  - Apparence : `hoverScale` 1.03, `grayscale` faux, `edgeFade` 0 (fraction de largeur), `viewer` vrai.
- Presets : `paper` (fond #f3f2ef, cadre #e3e1dc), `white` (#ffffff / #eeeeee), `noir` (#0a0a0a / #1a1a1a). Chacun a aussi un `veil` sombre semi-opaque et une encre.

### Mécanique

- Rythme par défaut : neuf entrées de largeur, hauteur, décalage vertical, écart suivant et profondeur, en fractions de la hauteur.
  - Largeurs de 0.34 à 0.8, hauteurs de 0.44 à 0.74, décalages de −0.07 à 0.14.
  - Deux écarts négatifs (−0.045 et −0.03) font passer un cadre sous le suivant.
  - Profondeurs de 0.1 à 0.24.
- Construction de la bande :
  - Parcourir les items, appliquer l'entrée de rythme modulo 9, multiplier par `scale`.
  - Cumuler les abscisses pour obtenir la longueur d'une passe.
  - Dupliquer la passe au moins deux fois, assez pour couvrir deux fois l'aspect plus une.
  - Attribuer un z-index cyclique 1, 2, 3 pour varier les recouvrements.
- Chaque cadre est un bloc absolu à gauche 0, avec largeur, hauteur et `top` calculé autour de 50 % en `cqh`.
- L'intérieur déborde de la profondeur du cadre à gauche et à droite (pourcentages négatifs), image en `object-fit: cover`.
- Boucle d'animation unique :
  - Pas de temps plafonné à 1/30 s.
  - Hors glisser, la vitesse d'élan décroît exponentiellement avec la constante `inertia`.
  - Une « croisière » tend vers 0 si mouvement réduit, survol ou visionneuse ouverte, sinon vers 1, lissée à environ 3 par seconde.
  - L'offset avance de `speed` multiplié par la croisière.
  - Si rien n'a bougé et pas de redimensionnement, on ne touche pas au DOM.
- Placement de chaque cadre :
  - Repli de la position dans une longueur de bande qui commence juste hors du bord gauche, pour qu'un cadre sortant à gauche rentre à droite.
  - Cadres hors champ masqués via `visibility`.
  - Translation horizontale en pixels (hauteur réelle fois unités).
- Parallaxe interne : progression de −1 (entrée à droite) à +1 (sortie à gauche) selon le centre du cadre ; l'intérieur est translaté à l'opposé de progression × profondeur × `parallax` × largeur.
- Offset recentré quand il dépasse 50 longueurs de bande, pour garder la précision.

### Interaction et accessibilité

- Glisser au pointeur : seuil de 5 px avant capture, déplacement converti en hauteurs.
- Relâcher : vitesse estimée sur les 100 dernières ms, bornée à ±6, puis élan.
- Un clic qui suit un vrai glisser est neutralisé une fois.
- Molette : axe dominant, delta borné à ±120, ajouté à la vitesse ; `preventDefault` capte le défilement de page.
- Survol : la croisière s'arrête en douceur. Classe `is-dragging` pour le curseur.
- `touch-action: pan-y` pour laisser défiler la page verticalement.
- Cadres en `button` quand la visionneuse est active, libellé « Open » plus alt.
- Les copies dupliquées sont retirées de l'ordre de tabulation et de l'arbre d'accessibilité.
- Visionneuse en portail sur `body`, rôle dialogue modal. Échap ferme, flèches gauche et droite naviguent, clic sur le voile ferme.
- `prefers-reduced-motion` coupe la dérive et les animations d'ouverture de la visionneuse.
- IntersectionObserver suspend la boucle hors écran, ResizeObserver force un recalcul.

### Reconstruire avec un agent

1. Créer le projet Vite React JS et le dossier du composant avec ses quatre fichiers.
2. Écrire la table de rythme à neuf entrées et le calcul de bande dupliquée en unités de hauteur.
3. Poser le CSS : conteneur `size`, cadres absolus en `cqh`, intérieur débordant, survol qui agrandit l'image à 1.03, légende révélée au survol.
4. Implémenter la boucle rAF : élan, croisière, repli modulo, visibilité, translation du cadre et parallaxe inverse de l'intérieur.
5. Ajouter glisser avec seuil, molette, survol, et les observateurs d'intersection et de taille.
6. Ajouter la visionneuse en portail avec fermeture, précédent, suivant et clavier.
7. Critères de fin :
   - La bande boucle sans saut visible.
   - Chaque image glisse visiblement dans son cadre.
   - Le survol arrête la dérive en douceur.
   - Un glisser n'ouvre pas la visionneuse.
   - Échap ferme la visionneuse.
   - Avec mouvement réduit, rien ne dérive.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Rester en unités de hauteur : convertir en largeur change la forme de chaque cadre.
- Le conteneur `size` devient le bloc contenant des éléments fixes : la visionneuse doit passer par un portail, sinon elle reste piégée dans la galerie.
- Le conteneur `size` exige une hauteur explicite, d'où l'`aspect-ratio` obligatoire.
- `wheel` capte le défilement de la page : le désactiver sur les longues pages.
- Ne pas oublier `aria-hidden` sur les copies, sinon lecteurs d'écran et tabulation voient chaque image plusieurs fois.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

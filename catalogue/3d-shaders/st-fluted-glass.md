---
id: st-fluted-glass
titre: "Fluted Glass"
axe: 3d-shaders
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [luxe, cinematique, minimal]
dependances: []
poids_js_kb: 4
cout_mobile: eleve
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Fluted Glass

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Une photo découpée en fines côtes verticales, comme derrière une paroi de douche cannelée.
- Chaque côte montre une tranche comprimée et inversée de l'image, étirée verticalement de façon propre à elle.
- Les visages et les arêtes claires se cassent en longues pointes verticales de longueurs variées.
- Bords de côte assombris, fine lumière sur la crête, léger liseré chromatique.
- Le verre « respire » lentement. Près du pointeur, les côtes se courbent plus fort et les pointes s'allongent.
- Des enfants React se superposent au verre. Démo : un portrait plein écran avec une légende en bas à gauche.

## Quand l'utiliser

- Une image vue à travers un verre cannelé : des côtes verticales agissent chacune comme une lentille demi-cylindrique qui décale, miroite et étire sa tranche d'image, ombrée sur les bords et éclairée au sommet. Un seul canvas WebGL brut (GLSL ES 1.00, une passe plein écran), React seul en dépendance, repli CSS sans WebGL.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune autre dépendance. WebGL 1 ou 2 brut, shaders en GLSL ES 1.00.
- Fichiers : composant, CSS, renderer, shaders, presets, index, plus un petit module `gl.js`.
- `gl.js` fournit : compilation et lien de programme (attribut fixé en 0, uniforms collectés par nom), quad unité en triangle strip, upload de texture, conversion hex → RGB.
- Texture : mipmaps uniquement en WebGL 2. WebGL 1 ne mipmappe pas les textures non puissance de deux, il reste en filtrage linéaire.
- Props : `image`, `alt`, `children`, `preset` (`cobalt`), `theme`.
- Cadrage : `aspect` 1.914 (null = remplir la hauteur du parent), `focus` [0.5, 0.35] (position du recadrage).
- Verre :
  - `ribs` 40, `bend` 1.6 (largeurs de côte), `stretch` 0.55.
  - `shade` 0.35, `shine` 0.4, `aberration` 0.04.
- Mouvement : `speed` 1 (0 fige), `pointer` 1.
- Presets (fond / texte) : `cobalt` #0a4fd6 / #ffffff, `smoke` #141416 / #f1f1f1, `sand` #d9cbb5 / #1b1712.
- La démo passe `aspect` à null et `focus` à [0.5, 0.3], plein écran en `100svh`. L'image est à télécharger et héberger soi-même.

### Mécanique

1. Contexte WebGL sans alpha, sans antialiasing, sans profondeur. Un quad plein écran ; le vertex shader retourne Y pour avoir y vers le bas.
2. Recadrage type « cover » côté JS : facteurs d'échelle selon le ratio image/vue, décalage = (1 − échelle) × focus. Envoyé en uniform vec4.
3. Largeur de côte w = 1 / ribs. La coordonnée x dérive légèrement : sin(temps × 0,25) × w × 0,15.
4. Pour chaque pixel : identifiant de côte = floor(x / w), et d de −1 à 1 à travers la côte.
5. Influence du pointeur : hover × gaussienne horizontale de la distance au pointeur, facteur 3,2.
6. La courbure effective vaut `bend` × (1 + 0,9 × influence).
7. Lentille demi-cylindre : pente = d / √(1 − 0,92 d²), avec le dénominateur plancher à 0,08 pour ne pas diverger.
8. Décalage horizontal = pente × courbure × w.
9. Étirement vertical par côte : deux bruits de valeur 1D lissés (hash sinus, interpolation smoothstep), sur l'id de côte et le temps, à fréquences et sens opposés.
10. Facteur d'étirement = 1 + (0,8 n1 + 0,4 n2) × stretch × (1 + 1,5 × influence). Il s'applique autour de y = 0,55.
11. On ajoute un petit glissement vertical proportionnel au second bruit.
12. Échantillonnage RGB séparé : rouge et bleu décalés de ± aberration × w × d.
13. Ombre de bord : smoothstep entre |d| = 0,55 et 1.
14. Elle est pondérée par le « détail » : écart entre la couleur réfractée et la couleur non décalée, ×3, borné entre 0,25 et 1.
15. Sur un fond uni, le détail est faible : le verre disparaît presque, comme du vrai verre cannelé.
16. Crête : gaussienne centrée un peu à gauche du milieu (d = −0,35, largeur facteur 6). Ajout de 0,08 × shine, modulé par la luminance.
17. Côté JS, boucle rAF avec pas plafonné à 1/30 s. Le temps avance de dt × speed sauf en mouvement réduit.
18. Le pointeur est lissé avec un taux de 5 par seconde. L'intensité de survol monte et descend avec un taux de 3.
19. Les props vivantes sont lues via une ref. L'image est (re)chargée dans la boucle quand la source change, en `crossOrigin` anonyme.
20. Canvas dimensionné par ResizeObserver, DPR plafonné à 2.

### Interaction et accessibilité

- Canvas en `role="img"` avec `aria-label` si `alt` est fourni, sinon `aria-hidden`.
- Couche de contenu en `pointer-events: none`, ses enfants directs le réactivent.
- Pointeur stocké brut. Une seule lecture de layout par frame, et seulement si le pointeur est dedans.
- `prefers-reduced-motion` : la respiration s'arrête, le pointeur n'a plus d'effet.
- Pause hors écran par IntersectionObserver. Le chrono est réinitialisé au retour pour éviter un saut.
- Sans WebGL : une `img` en cover, avec les côtes peintes par un `repeating-linear-gradient` calé sur le nombre de côtes.
- Perte de contexte gérée : `preventDefault` sur la perte, reconstruction du programme et de la texture à la restauration.

### Reconstruire avec un agent

1. Écrire `gl.js` (compile/link, quad, upload d'image, hex → RGB).
2. Écrire le renderer : contexte, écouteurs de perte/restauration, `setImage`, `render` qui pousse les uniforms, `destroy` qui libère sans perdre le contexte.
3. Écrire le fragment shader selon les étapes 3 à 16, puis le vertex shader minimal.
4. Écrire le composant : ref de props, ResizeObserver, IntersectionObserver, écouteurs de pointeur, boucle rAF, lissages, repli sans WebGL.
5. CSS : `container-type: size`, canvas absolu, couche de contenu, dégradé de repli.
6. Démo : image locale, légende en bas à gauche dimensionnée en unités de conteneur.
7. Critères de fin :
   - Les hautes lumières forment des pointes verticales.
   - Les zones de fond uni montrent à peine les côtes.
   - Le survol accentue la courbure autour du pointeur puis se relâche en douceur.
   - Le rendu reste correct sous StrictMode (double montage).

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Appeler `loseContext()` au démontage : sous StrictMode, le remontage récupère un contexte mort.
- Ne pas pondérer ombre et crête par le détail : les côtes deviennent des rayures peintes sur la page.
- Laisser la pente du demi-cylindre sans plancher : les bords de côte échantillonnent n'importe où.
- Imiter l'effet avec `backdrop-filter` ou un filtre SVG : ni l'étirement par côte, ni l'aberration.
- Écrire en GLSL ES 3.00 : l'effet ne tourne plus en WebGL 1.
- Hotlinker l'image de démonstration : la télécharger et la versionner dans son propre projet.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

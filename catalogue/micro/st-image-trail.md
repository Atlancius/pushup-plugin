---
id: st-image-trail
titre: "Image Trail"
axe: micro
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, brutal, ludique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Image Trail

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un conteneur qui enveloppe n'importe quelle section.
- Quand le pointeur la traverse, de petites images carrées aux coins arrondis, ombrées et légèrement penchées au hasard, sont déposées derrière lui à intervalles réguliers.
- Chacune apparaît d'un petit « pop », puis rétrécit et s'efface en moins d'une seconde.
- Le pointeur laisse ainsi une courte traînée vivante d'autocollants.
- La couche d'autocollants ne prend jamais le pointeur : liens et boutons dessous restent cliquables.
- Démo : panneau sombre avec un grand titre « Leave a trail », une ligne de texte et un vrai lien en pilule blanche, dix illustrations.

## Quand l'utiliser

- Enveloppe une section et dépose derrière le pointeur des images carrées façon autocollants, régulièrement espacées, qui apparaissent puis rétrécissent et s'effacent, sans jamais bloquer les clics du contenu. DOM simple avec un pool fixe d'éléments recyclés, positionnés par une boucle requestAnimationFrame ; React seul en dépendance.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune autre dépendance. Police Inter pour la démo.
- Trois fichiers : composant, CSS, index.
- Props :
  - `images` (liste d'URL), `children`.
  - Autocollants, en fractions de largeur : `spacing` 0.022, `minSize` 0.043, `maxSize` 0.135.
  - Rendu : `rotation` 9°, `radius` 8 px, `square` true (false garde la forme de l'image), `shadow` true.
  - Mouvement : `life` 0.65 s, `endScale` 0.6, `pop` 0.12 s, `max` 20 (taille du pool).
- Les images sont utilisées dans l'ordre, en boucle.

### Mécanique

1. Le rendu contient les enfants, puis une couche absolue plein cadre (z-index 5, sans pointeur, `aria-hidden`).
2. Cette couche contient `max` éléments autocollants créés une seule fois, chacun avec une `img` vide.
3. Au montage de l'effet, on récupère ces éléments et on associe à chacun un état (date de naissance −1 = libre).
4. `pointermove` passif : on empile seulement les coordonnées client brutes. Les touches non primaires sont ignorées.
5. `pointerleave` : on oublie le dernier point et on vide la file.
6. Par frame, s'il y a des points en attente : une seule lecture du rectangle racine.
7. Pas = max(4 px, largeur × spacing).
8. Pour chaque point converti en coordonnées locales : si c'est le premier, il devient le dernier point et le reliquat est mis égal au pas (le prochain mouvement dépose immédiatement).
9. Sinon, on parcourt le segment dernier → courant. Tant que reliquat + distance restante ≥ pas, on avance du manque, on dépose un autocollant et on remet le reliquat à 0.
10. Puis le reliquat est augmenté de la distance restante.
11. Un geste rapide laisse ainsi une ligne régulière, et non quelques autocollants épars.
12. Dépôt : on prend l'élément suivant du pool en tourniquet (le plus ancien est recyclé).
13. Taille = largeur × (minSize + aléa × (maxSize − minSize)). Inclinaison aléatoire dans ±rotation.
14. Image suivante de la liste. On ne change le `src` que s'il diffère.
15. Largeur et hauteur en px (hauteur auto si non carré). z-index croissant : le plus récent dessus.
16. Animation de chaque autocollant vivant : âge = temps écoulé / life. À partir de 1, on le libère avec opacité 0.
17. Pop = progression sur `pop` secondes. Croissance = 0,85 + 0,15 × easeOutCubic(pop).
18. Échelle = croissance × (1 − (1 − endScale) × âge). Opacité = 1 − âge.
19. Transform : translation au point, recentrage −50 %, rotation, échelle.

### Interaction et accessibilité

- Couche `pointer-events: none` et `aria-hidden`. Le contenu enveloppé garde toute son accessibilité.
- `prefers-reduced-motion` (lu au montage) : aucun autocollant n'est déposé.
- Tactile : seul le pointeur primaire dépose. L'effet n'apparaît qu'en glissant le doigt.
- Pas de pause hors écran : la boucle tourne en permanence, mais ne fait presque rien sans autocollant vivant.

### Reconstruire avec un agent

1. Écrire le composant : rendu des enfants et du pool, ref de props, effet qui dépend seulement de `max`.
2. Implémenter la file de points bruts, la marche le long du segment avec reliquat, le dépôt en tourniquet.
3. Implémenter l'animation par frame : âge, pop, rétrécissement, fondu, libération.
4. CSS : conteneur relatif qui coupe le débordement, couche sans pointeur, autocollants absolus à l'origine, ombre optionnelle, image en cover.
5. Démo : panneau sombre de 520 px de haut minimum, titre, texte, lien, dix images.
6. Critères de fin :
   - Un balayage lent et un balayage rapide laissent tous deux une ligne régulière.
   - Jamais plus de 20 autocollants à l'écran.
   - Le lien sous la traînée reste cliquable.
   - Aucun nœud DOM créé pendant le tracé.
   - En mouvement réduit, rien n'apparaît.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Déposer un autocollant par événement pointeur : les gestes rapides donnent des trous.
- Créer un élément par autocollant : ralentissements et ramasse-miettes pendant un long tracé.
- Oublier `pointer-events: none` sur la couche : le contenu dessous devient inerte.
- Lire le rectangle dans le gestionnaire d'événement : layout forcé à chaque mouvement.
- Préférence mouvement réduit lue une seule fois au montage : un changement en cours de session n'est pas pris en compte.
- Pour une page longue, ajouter un IntersectionObserver si l'on veut couper la boucle hors écran : l'original ne le fait pas.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

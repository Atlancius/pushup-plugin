---
id: st-team-roster
titre: "Team Roster"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, luxe, cinematique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Team Roster

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- En haut à gauche, un grand titre avec un compteur en exposant. En haut à droite, des puces de filtre par rôle.
- Dessous, une liste numérotée (index, nom, rôle, ville) à gauche et un grand portrait à droite.
- Survoler ou focaliser une ligne la rend active :
  - les lettres du nom basculent une à une vers une copie plus foncée ;
  - une flèche glisse devant le nom ;
  - le portrait change par un volet qui descend du haut, la nouvelle image dézoome jusqu'à sa taille et l'ancienne s'enfonce.
- Sous le portrait : position, rôle et flèches précédent/suivant.
- Démo : huit personnes sous « The studio », preset `linen`.

## Quand l'utiliser

- Index d'équipe : liste numérotée de noms à côté d'un grand portrait ; au survol, les lettres du nom roulent une à une et le portrait change par un volet depuis le haut. DOM et CSS (transitions par lettre, clip-path en keyframes), filtres par rôle, React seul.
- Éviter sur le texte courant : réserver aux titres et aux accroches.

## Mise en œuvre

### Stack et API

- Vite 6, React 19 en JSX, aucune autre dépendance. Police Inter.
- `people` : `{ name, role, city, image, art, href }`. `title` ("The team"), `preset` 'linen', `theme`, `filters` true, `allLabel` "All", `placeField` 'city'.
- Disposition, en fraction de largeur : `listWidth` 0.53, `gap` 0.05. `imageRatio` 1.25 (hauteur/largeur), `radius` 4 px, `stackBelow` 760 px.
- Mouvement : `duration` 1 s (changement de portrait), `zoomFrom` 1.22, `letterStagger` 0.018 s, `startIndex` 0, `onChange(index)`.
- Presets : `linen` (fond #f4f3ef, encre #141414, atténué #8c8b86, filet #dedcd5), `night` (#0f0f10, encre #f2f1ed), `ocean` (#eaf0f4, puce active #1f5f8b).

### Mécanique

1. **Nom découpé en lettres.**
   - Chaque caractère devient une fenêtre d'une ligne (`inline-block`, débordement masqué). Elle contient le glyphe atténué et, juste sous lui, une copie foncée produite par un pseudo-élément qui lit le caractère dans un attribut data.
   - Les espaces restent des espaces, en `white-space: pre`.
   - Le nom complet est donné en `aria-label` ; les lettres sont `aria-hidden`.
2. **Roulement.** Ligne active : chaque glyphe se translate de −100 % en Y en 0,5 s, avec une courbe douce en entrée et en sortie. Retard = index de la lettre × `letterStagger`. Effet tableau à volets, de gauche à droite, et réversible gratuitement.
3. **Ligne.**
   - Grille 8 % / 1fr / 26 % / 14 %, alignée sur la ligne de base, avec un filet bas qui passe à la couleur encre quand la ligne est active.
   - La flèche passe d'une largeur 0 et opacité 0 à 0,5 em avec une marge de 0,2 em.
   - Index, rôle et ville passent du ton atténué à l'encre.
4. **Portrait en calques.**
   - L'état contient une liste de calques `{ i, key }`.
   - Quand l'actif change, on ajoute un calque (on garde au plus les 2 précédents), puis un minuteur de `duration` + 50 ms retire tous les calques plus anciens que le nouveau.
   - Calque du dessus : animation de volet `clip-path` de inset(0 0 100% 0) à inset(0) ; son contenu dézoome de `zoomFrom` à 1.
   - Calques dessous : leur contenu descend vers une échelle 0.96 et un décalage de 6 %.
   - Courbe très sortante sur `duration`. Balayer vite plusieurs noms empile des calques sans à-coup.
5. **Méta du portrait.** La ville (avec une icône d'épingle) et « No. 0X » sont posées en bas sur l'image, avec une ombre de texte. Sous le cadre : numéro actif / total et rôle.
6. **Filtres.**
   - Les rôles sont extraits des personnes dans l'ordre d'apparition, avec leur effectif en exposant ; la puce « All » porte le total.
   - Recliquer la puce active efface le filtre. Les puces n'apparaissent que s'il y a plus d'un rôle.
   - Si l'actif sort du filtre, la première personne visible devient active. Les flèches ne parcourent que la liste visible, en boucle.
   - La liste est remontée à chaque filtre (clé) et ses lignes entrent en cascade : 0,035 s par rang, opacité et montée de 10 px.
7. **Mise en page.** Portrait collant (sticky) à 16 px du haut. Sous `stackBelow`, une colonne : portrait au format 4/3 au-dessus de la liste, ligne réduite à trois colonnes sans la ville.

### Interaction et accessibilité

- Chaque ligne est un lien (`href` ou « # »). Le survol et le focus activent. Le clic sans `href` est neutralisé et active la ligne. `aria-current` sur la ligne active.
- Focus visible : le nom est souligné, puisque le contour est retiré.
- Puces dans un groupe étiqueté, avec `aria-pressed`. Flèches de navigation avec `aria-label`.
- Cadre portrait en `aria-live="polite"`. Seule l'image du dessus a un texte alternatif.
- Mouvement réduit : animations et transitions à 0,01 s, pseudo-éléments compris.

### Reconstruire avec un agent

1. Écrire le sous-composant de nom roulant et son CSS (fenêtre, glyphe, pseudo-copie, retard par variable d'index).
2. Rendre l'en-tête (titre, compteur, puces) et la liste en grille avec les états actifs.
3. Écrire la pile de calques du portrait et les trois keyframes (volet, dézoom, enfoncement).
4. Ajouter filtrage, correction de l'actif, navigation par flèches, ResizeObserver pour l'empilement.
5. Critères de fin : au survol, le nom passe au foncé lettre par lettre de gauche à droite et revient proprement. Le portrait descend en volet sans flash, même en balayant vite toute la liste. Filtrer garde un portrait cohérent avec la liste visible.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Une seule transition sur le mot entier ne donne pas l'effet volet : il faut un élément par lettre.
- Ne pas supprimer l'ancien calque tant que le nouveau n'a pas fini son volet, sinon on voit le fond.
- La position collante du portrait casse si un ancêtre a `overflow: hidden` et sert de conteneur de défilement.
- Écart dans l'original : la note de conception dit « la liste, puis le portrait » en mode empilé, mais le code place le portrait avant la liste.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

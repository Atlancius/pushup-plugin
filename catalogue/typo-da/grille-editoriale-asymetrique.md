---
id: grille-editoriale-asymetrique
titre: "Grille éditoriale asymétrique"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, minimal, luxe, technique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "aucun mouvement : rien à adapter"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Grille éditoriale asymétrique

## Résultat visé
- Les sections ne sont plus centrées en un bloc unique : titre à gauche, texte décalé à droite, image qui déborde jusqu'au bord.
- Une colonne étroite de légendes (dates, crédits, notes) accompagne le texte, comme dans un magazine.
- Le rythme varie d'une section à l'autre, mais tout s'aligne sur la même grille invisible de 12 colonnes.
- Sur mobile, tout revient proprement en une colonne, dans l'ordre de lecture.

## Quand l'utiliser
- Page À propos, étude de cas, article long, présentation de services avec peu de blocs.
- Site où chaque section est un bloc centré de même largeur (effet « template »).
- Éviter si la page est une liste dense (catalogue, tableau de bord) : la grille asymétrique gaspille alors la place.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Poser la grille dans la feuille globale :

```css
:root {
  --grid-max: 90rem;
  --grid-gutter: clamp(1rem, 2.5vw, 2rem);
  --grid-margin: clamp(1rem, 5vw, 4rem);
}
.ed-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: var(--grid-gutter);
  row-gap: clamp(1.5rem, 4vw, 3rem);
  max-inline-size: var(--grid-max);
  margin-inline: auto;
  padding-inline: var(--grid-margin);
}
.ed-grid > * { grid-column: 1 / -1; min-inline-size: 0; }
.ed-grid img { inline-size: 100%; block-size: auto; display: block; }

@media (min-width: 768px) {
  .ed-grid { grid-template-columns: repeat(8, minmax(0, 1fr)); }
  .ed-title   { grid-column: 1 / span 6; }
  .ed-body    { grid-column: 3 / span 6; }
  .ed-caption { grid-column: 1 / span 2; grid-row: span 2; }
  .ed-media   { grid-column: 2 / -1; }
}

@media (min-width: 1100px) {
  .ed-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); }
  .ed-title   { grid-column: 1 / span 7; }
  .ed-body    { grid-column: 7 / span 5; }
  .ed-caption { grid-column: 4 / span 2; align-self: end; grid-row: auto; }
  .ed-media   { grid-column: 3 / -1; margin-inline-end: calc(var(--grid-margin) * -1); }
  .ed-grid--mirror .ed-title { grid-column: 6 / -1; text-align: end; }
  .ed-grid--mirror .ed-body  { grid-column: 2 / span 5; }
  .ed-grid--mirror .ed-media { grid-column: 1 / span 9; margin-inline: calc(var(--grid-margin) * -1) 0; }
}

.ed-caption {
  font-size: var(--step--1, 0.85rem);
  line-height: 1.45;
  color: var(--color-muted, #5b5b5b);
}
```

2. Appliquer à une section existante sans changer l'ordre du contenu :

```html
<section class="ed-grid">
  <h2 class="ed-title">Le métier, à la main</h2>
  <p class="ed-caption">Fondé en 2009, Lyon</p>
  <div class="ed-body"><p>Texte de la section…</p></div>
  <figure class="ed-media"><img src="atelier.jpg" alt="L'atelier au matin"></figure>
</section>
```

3. Alterner `ed-grid` et `ed-grid ed-grid--mirror` d'une section à l'autre pour créer le rythme.

### React
- Composants serveur : `<section className="ed-grid">…</section>`. Les classes peuvent être passées en props (`variant="mirror"`).
- Next.js `<Image>` : utiliser `sizes="(min-width: 1100px) 75vw, 100vw"` pour l'image `.ed-media`, et `style={{ width: '100%', height: 'auto' }}`.
- Tailwind : `grid-cols-4 md:grid-cols-8 xl:grid-cols-12` puis `xl:col-start-7 xl:col-span-5`, la logique reste identique.

## Pièges
- Ne jamais réordonner visuellement (`order`, `grid-row` inversé) ce qui change le sens : l'ordre du DOM doit suivre l'ordre de lecture et de tabulation (WCAG 1.3.2, 2.4.3).
- `minmax(0, 1fr)` et `min-inline-size: 0` sont indispensables : sans eux une URL longue ou une image fait déborder toute la grille.
- Les marges négatives de `.ed-media` ne doivent pas dépasser la marge de page, sinon scroll horizontal.
- Une légende trop longue dans 2 colonnes devient une colonne de 3 mots par ligne : limiter à 2 ou 3 lignes.
- Vérifier la tablette (768 à 1099 px), souvent oubliée entre mobile et desktop.

## Vérification
- Captures à 390, 820 et 1440 px : une colonne, puis grille 8, puis 12 colonnes décalées.
- Afficher la grille dans l'inspecteur (badge « grid » dans Chrome/Firefox) : chaque bloc commence sur une ligne de colonne.
- Tabulation au clavier : le focus suit l'ordre visuel de haut en bas.
- `document.documentElement.scrollWidth === innerWidth` vaut `true` à chaque largeur.
- Contraste des légendes grises ≥ 4,5:1.

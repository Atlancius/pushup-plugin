---
id: sombre-lumineux
titre: "Sombre lumineux"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, luxe, futuriste, technique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "aucun mouvement : rien à adapter"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Sombre lumineux

## Résultat visé
- Fond très sombre mais pas noir pur, légèrement chaud, avec des surfaces un cran plus claires pour les cartes.
- Deux ou trois halos de lumière ambrée, très diffus, derrière les titres et les zones importantes.
- Texte clair cassé (pas blanc pur), texte secondaire lisible, un seul accent coloré pour les actions.
- Tous les contrastes vérifiés AA, y compris sur les zones éclairées par les halos.

## Quand l'utiliser
- Site de studio, produit tech, photographe, événementiel, bar ou restaurant le soir.
- Pour donner de la profondeur à une page sombre plate.
- Éviter si le public lit longtemps (documentation, juridique) ou si la marque est claire par nature : préférer un mode sombre optionnel.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Déclarer la palette dans la feuille globale. Ratios mesurés sur `--bg` :
   texte 15,5:1, texte secondaire 7,1:1, accent 8,7:1.

```css
:root {
  color-scheme: dark;
  --bg: #0f1114;
  --surface: #171a1f;
  --line: #2a2e35;
  --text: #ece8e1;
  --text-muted: #a39e95;
  --accent: #e8a24a;          /* ambre, pas de violet */
  --accent-ink: #0f1114;      /* texte sur bouton accent : 8,7:1 */
  --halo: 232 162 74;         /* même teinte que l'accent, en RGB */
  --halo-strength: 0.14;      /* au-delà, revérifier le contraste */
}

body {
  background-color: var(--bg);
  background-image:
    radial-gradient(60rem 40rem at 15% -10%, rgb(var(--halo) / var(--halo-strength)), transparent 70%),
    radial-gradient(50rem 35rem at 95% 30%, rgb(120 150 170 / 0.08), transparent 70%);
  background-repeat: no-repeat;
  color: var(--text);
}

.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 0.75rem;
}
.muted, figcaption, small { color: var(--text-muted); }

.halo { position: relative; isolation: isolate; }
.halo::before {
  content: "";
  position: absolute;
  inset: -20% 0;              /* pas de débordement latéral : évite le scroll horizontal */
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(closest-side, rgb(var(--halo) / var(--halo-strength)), transparent);
}

a { color: var(--accent); text-underline-offset: 0.2em; }
.button-primary {
  background: var(--accent);
  color: var(--accent-ink);
  min-block-size: 44px;
  padding-inline: 1.25rem;
  border-radius: 0.5rem;
}
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
```

2. Ajouter `class="halo"` sur le conteneur d'un titre fort (hero, chiffre clé). Deux ou trois halos par page au maximum.
3. Si le site a déjà un mode clair, placer ces variables sous `[data-theme="dark"]` ou `@media (prefers-color-scheme: dark)` au lieu de `:root`.
4. Combiner avec la recette `grain-et-texture` si les dégradés montrent des paliers.

### React
- Next.js : variables et règles dans `app/globals.css` ; `className="halo"` sur les sections voulues. Composants serveur, pas de `'use client'`.
- Avec `next-themes` ou un thème existant, brancher la palette sur le sélecteur qu'il pose (`[data-theme="dark"]` ou `.dark`).
- Tailwind v4 : exposer les couleurs dans `@theme { --color-bg: #0f1114; ... }` pour des classes `bg-bg`, `text-muted`.

## Pièges
- Noir pur `#000` + blanc pur `#fff` : contraste excessif qui fait « baver » le texte (halation) ; rester sur les valeurs cassées.
- Un halo trop fort éclaircit le fond et fait chuter le contraste du texte gris : au-delà de 0,14 d'opacité, remesurer sur la zone la plus claire.
- Pas de texte en dégradé ni de halo violet néon : ce sont des marqueurs de site généré.
- Les ombres portées sont invisibles sur fond sombre : séparer par des surfaces plus claires et des bordures fines.
- Les images et logos transparents pensés pour fond blanc disparaissent : prévoir une version claire.

## Vérification
- Capture desktop et 390 px : halos diffus sans bord visible, aucun scroll horizontal dû aux pseudo-éléments.
- Contraste mesuré avec la pipette sur la zone la plus éclairée d'un halo : texte secondaire ≥ 4,5:1, texte ≥ 7:1.
- Navigation clavier : contour ambré visible sur chaque lien et bouton.
- Mode « couleurs forcées » (Windows, contraste élevé) : le contenu reste lisible.
- Console sans erreur.

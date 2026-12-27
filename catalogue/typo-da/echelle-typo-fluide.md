---
id: echelle-typo-fluide
titre: "Échelle typographique fluide"
axe: typo-da
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, minimal, luxe]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "aucun mouvement : rien à adapter"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Échelle typographique fluide

## Résultat visé
- Les tailles de texte grandissent en douceur entre mobile et grand écran, sans saut brusque à un breakpoint.
- Chaque niveau (petit texte, texte, h4 → h1) découle d'un même rapport : la hiérarchie paraît voulue, pas bricolée.
- Sur mobile, les titres restent compacts ; sur grand écran, ils prennent de l'ampleur.
- Le zoom navigateur à 200 % agrandit toujours le texte (accessibilité préservée).

## Quand l'utiliser
- Site dont les tailles sont fixées au cas par cas (`font-size: 32px` partout, media queries en cascade).
- Base de toute autre recette typo : à poser en premier.
- Éviter si le site a déjà un design system avec ses propres tokens de taille : les remapper plutôt que d'en ajouter.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Repérer la feuille globale (`styles.css`, `src/styles/global.css`, `app.css`) et y coller les tokens ci-dessous, en tête de fichier.
2. Échelle calculée pour : 16 px × ratio 1,2 à 360 px de large → 18 px × ratio 1,333 à 1280 px.
3. Remplacer les tailles en dur des titres et paragraphes par les variables.

```css
:root {
  /* Échelle fluide : min 360px (16px, ×1.2) → max 1280px (18px, ×1.333) */
  --step--1: clamp(0.833rem, 0.829rem + 0.02vw, 0.844rem);
  --step-0:  clamp(1rem, 0.951rem + 0.217vw, 1.125rem);
  --step-1:  clamp(1.2rem, 1.083rem + 0.521vw, 1.5rem);
  --step-2:  clamp(1.44rem, 1.221rem + 0.972vw, 1.999rem);
  --step-3:  clamp(1.728rem, 1.362rem + 1.628vw, 2.664rem);
  --step-4:  clamp(2.074rem, 1.495rem + 2.571vw, 3.552rem);
  --step-5:  clamp(2.488rem, 1.609rem + 3.907vw, 4.734rem);

  /* Interlignage lié à la taille : serré en haut, aéré en bas */
  --leading-tight: 1.1;
  --leading-snug: 1.25;
  --leading-body: 1.6;
}

body  { font-size: var(--step-0); line-height: var(--leading-body); }
small, .text-small { font-size: var(--step--1); }
h1 { font-size: var(--step-5); line-height: var(--leading-tight); }
h2 { font-size: var(--step-4); line-height: var(--leading-tight); }
h3 { font-size: var(--step-3); line-height: var(--leading-snug); }
h4 { font-size: var(--step-2); line-height: var(--leading-snug); }
h5, h6 { font-size: var(--step-1); line-height: var(--leading-snug); }
h1, h2, h3 { text-wrap: balance; }
p { text-wrap: pretty; }
```

4. Pour recalculer un palier `n` (autres bornes ou ratios) :
   - `min = baseMin × ratioMin^n`, `max = baseMax × ratioMax^n` (en px) ;
   - `pente = (max − min) / (vwMax − vwMin)` ;
   - `coefficient vw = pente × 100`, `ordonnée = (min − pente × vwMin) / 16` rem ;
   - résultat : `clamp(min/16 rem, ordonnée rem + coefficient vw, max/16 rem)`.
5. Astro : importer la feuille dans le layout (`import '../styles/global.css'`). Vue/Svelte : dans `main.js` ou le layout racine.

### React
- Next.js App Router : coller les tokens dans `app/globals.css` (déjà importé par `app/layout.tsx`). Aucun composant client, aucun `useEffect`.
- Tailwind v4 : déclarer les tailles dans `@theme { --text-step-5: clamp(...); }` pour obtenir des classes `text-step-5`.
- Tailwind v3 : `theme.extend.fontSize = { 'step-5': 'var(--step-5)' }` dans `tailwind.config.js`.
- CSS Modules / styled-components : garder les tokens dans le CSS global et ne consommer que `var(--step-n)` dans les composants.

## Pièges
- Ne jamais écrire une taille en `vw` seul (`font-size: 5vw`) : le zoom ne l'agrandit plus (WCAG 1.4.4). La partie `rem` du `clamp()` est obligatoire.
- Garder `max ≤ 2,5 × min` sur chaque palier, sinon le zoom 200 % ne double plus réellement le texte.
- Ne pas fixer `html { font-size: 62.5% }` ou en px : on casse la préférence de taille de l'utilisateur.
- Les composants tiers (carrousels, formulaires) gardent leurs tailles : ne pas forcer `* { font-size }`.
- Interlignage en unité sans dimension (`1.1`, pas `24px`), sinon il ne suit pas la taille fluide.

## Vérification
- Capture à 390 px et 1440 px : h1 nettement plus grand sur desktop, texte courant entre 16 et 18 px (inspecteur, onglet « Calculé »).
- Zoom navigateur 200 % à 1280 px : le texte grossit, aucun chevauchement ni coupure.
- Mobile 390 px : aucun titre ne crée de scroll horizontal.
- Rechercher dans le CSS les `font-size` en px restants sur les titres et paragraphes : il ne doit plus en rester.
- Console sans erreur ; propriétés `clamp()` non barrées dans l'inspecteur.

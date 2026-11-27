---
id: contour-et-plein-en-fusion
titre: "Contour et plein en fusion"
axe: typo-da
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [brutal, editorial, cinematique, futuriste]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "glissement au défilement désactivé : titre fixe, inversion de couleurs conservée"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Contour et plein en fusion

## Résultat visé
- Un grand titre mêle des mots pleins et des mots en simple contour (lettres évidées).
- Le fond de la section est coupé en deux (sombre / clair) ; le titre s'inverse automatiquement : blanc sur la partie sombre, noir sur la partie claire.
- Sur desktop, le titre glisse lentement de gauche à droite au défilement : on voit les lettres changer de couleur en traversant la frontière.
- Aucun JavaScript, aucune image.

## Quand l'utiliser
- Section manifeste, transition entre deux parties de page, en-tête d'une page projet.
- Site à forte identité graphique, palette noir et blanc ou presque.
- Éviter si la palette est pastel ou très colorée (l'inversion donne des teintes imprévisibles) ou pour un texte de plus de 6 mots.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. HTML : la phrase est complète dans le titre ; seuls certains mots sont en contour.

```html
<section class="fusion" aria-labelledby="fusion-title">
  <h2 id="fusion-title" class="fusion__title">
    <span class="fusion__outline">Forme</span> &amp; fond
  </h2>
</section>
```

2. CSS (feuille globale ou style du composant) :

```css
.fusion {
  --fusion-dark: #111111;
  --fusion-light: #f2efe8;
  --fusion-stroke: max(1.5px, 0.025em);
  position: relative;
  isolation: isolate;                /* le mélange reste limité à la section */
  overflow-x: hidden;
  overflow-x: clip;
  background: linear-gradient(90deg, var(--fusion-dark) 0 50%, var(--fusion-light) 50% 100%);
  padding-block: clamp(4rem, 14vw, 12rem);
}
.fusion__title {
  margin: 0;
  text-align: center;
  font-size: clamp(3rem, 1rem + 10vw, 11rem);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.03em;
  color: #fff;                       /* blanc + difference = inversion du fond */
  mix-blend-mode: difference;
}
.fusion__outline {
  color: transparent;
  -webkit-text-stroke: var(--fusion-stroke) #fff;
}

/* Glissement au défilement : desktop, mouvement accepté, navigateur compatible */
@supports (animation-timeline: view()) {
  @media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
    .fusion__title {
      animation: fusion-slide linear both;
      animation-timeline: view();
      animation-range: cover 10% cover 90%;
    }
  }
}
@keyframes fusion-slide {
  from { transform: translateX(-18%); }
  to   { transform: translateX(18%); }
}

/* Contraste élevé Windows : pas de mélange, texte système */
@media (forced-colors: active) {
  .fusion { background: Canvas; }
  .fusion__title { mix-blend-mode: normal; color: CanvasText; }
  .fusion__outline { color: CanvasText; -webkit-text-stroke: 0; }
}
```

3. Avec ces valeurs, le titre est blanc (#fff) sur la moitié `#111` et quasi noir (#0d1017) sur la moitié `#f2efe8` : les deux côtés dépassent 15:1.
4. Pour un fond coupé en diagonale, remplacer `90deg` par `100deg` ; garder une frontière nette (pas de dégradé progressif).

### React
- Composant serveur, JSX identique (`className` ; `&amp;` reste valide en JSX). Aucun `'use client'`, aucune lib d'animation.
- Next.js : CSS dans `globals.css` ou `Fusion.module.css` ; avec un module, déclarer `@keyframes` dans le même fichier (le nom est alors local et correctement résolu).
- Tailwind : garder ce bloc en CSS classique (`@layer components`), les utilitaires ne couvrent pas `animation-timeline` partout.

## Pièges
- `mix-blend-mode` mélange avec tout ce qui est derrière : sans `isolation: isolate` sur la section, le titre peut aussi inverser une image ou un fond de page voisin.
- Le contraste ne se mesure pas avec les outils automatiques (ils ignorent le mélange) : pipette sur une capture, de chaque côté.
- Un contour trop fin disparaît sur petit écran : le texte en contour ne s'utilise qu'en très grand corps (≥ 48 px), jamais pour un texte informatif.
- Ajouter un `transform` fixe ou `will-change` sur le titre ne casse pas le mélange, mais un parent intermédiaire avec `opacity < 1` ou `filter` le coupe du fond : garder le titre enfant direct de `.fusion`.
- Le glissement de ±18 % sort du cadre : `overflow-x: clip` est obligatoire sur la section.

## Vérification
- Capture desktop à trois positions de défilement : les lettres changent de couleur en passant la frontière.
- Mouvement réduit activé : titre centré et immobile, inversion toujours visible.
- Mobile 390 px : titre statique, lisible, aucun scroll horizontal.
- Pipette : ≥ 4,5:1 de chaque côté de la frontière, contour compris.
- Navigateur sans `animation-timeline` (Firefox à ce jour) : titre fixe, pas d'erreur console.

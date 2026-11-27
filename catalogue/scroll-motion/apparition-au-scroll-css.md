---
id: apparition-au-scroll-css
titre: "Apparitions au scroll en CSS pur"
axe: scroll-motion
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, minimal, organique]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "contenu affiché directement dans son état final"
sans_js: "entièrement CSS ; sans support, contenu visible sans animation"
licence: "Pushup"
source: null
---

# Apparitions au scroll en CSS pur

## Résultat visé
- Les blocs (cartes, paragraphes, images) glissent de 24 px vers le haut en apparaissant quand ils entrent dans l'écran.
- L'animation suit le scroll : si le visiteur remonte, le bloc repart doucement ; aucune minuterie.
- Les blocs déjà visibles au chargement sont affichés directement, sans flash.
- Sur un navigateur sans support, tout est visible normalement : la page ne perd rien.

## Quand l'utiliser
- Pages de contenu (blog, portfolio, page « à propos ») qui paraissent figées.
- Sites où l'on ne veut ajouter aucune bibliothèque JavaScript.
- En complément d'une seule séquence GSAP ailleurs dans la page, pour les blocs secondaires.
- Éviter si le bloc contient un formulaire ou un message d'erreur : l'information doit être lisible immédiatement.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Ajouter la classe `reveal` sur chaque bloc à animer (pas sur le `<body>` ni sur un conteneur géant).
2. Coller ce CSS dans la feuille globale (`styles.css`, `src/styles/global.css` pour Astro, `<style>` non scopé ou `main.css` pour Vue/Svelte).
3. Vérifier qu'aucun ancêtre du bloc n'a `overflow: hidden` (voir Pièges) ; le remplacer par `overflow: clip` si besoin.

```html
<section class="reveal">
  <h2>Nos engagements</h2>
  <p>…</p>
</section>
```

```css
/* L'état caché n'existe QUE si le navigateur sait animer au scroll
   ET si le visiteur accepte le mouvement. */
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reveal {
      animation: pushup-reveal linear both;
      /* doit venir APRÈS le raccourci `animation`, qui le réinitialise */
      animation-timeline: view();
      animation-range: entry 0% entry 70%;
    }

    @keyframes pushup-reveal {
      from { opacity: 0; transform: translateY(24px); }
      to   { opacity: 1; transform: none; }
    }
  }
}
```

Variante en cascade pour une grille : décaler la plage de chaque carte plutôt qu'ajouter un délai.

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .grid > .reveal:nth-child(3n + 2) { animation-range: entry 10% entry 80%; }
    .grid > .reveal:nth-child(3n + 3) { animation-range: entry 20% entry 90%; }
  }
}
```

### React
- Aucun JavaScript : pas de `'use client'`, le composant peut rester un Server Component (Next.js App Router).
- Mettre le CSS ci-dessus dans `app/globals.css`. Avec un module CSS, utiliser `className={styles.reveal}` : les `@keyframes` du module sont renommés automatiquement, la référence reste cohérente.
- Tailwind v4 : garder ce bloc en CSS brut dans le fichier global plutôt qu'en classes arbitraires, c'est plus lisible pour l'utilisateur.

```jsx
export function Engagements() {
  return (
    <section className="reveal">
      <h2>Nos engagements</h2>
      <p>…</p>
    </section>
  );
}
```

## Pièges
- Le raccourci `animation` remet `animation-timeline` à `auto` : toujours déclarer `animation-timeline` après lui.
- Un ancêtre en `overflow: hidden` (ou `auto`) devient le conteneur de scroll de `view()` : l'animation ne progresse jamais. Utiliser `overflow: clip`.
- Ne pas ajouter de `transition: transform` ou `transition: all` sur `.reveal` : elle se battrait avec l'animation.
- Ne pas poser `.reveal` sur des éléments très hauts (plus d'un écran) : la plage `entry` devient trop longue et le bloc reste à moitié transparent.
- Garder la distance à 24 px max ; au-delà, l'effet paraît « template ».

## Vérification
- Capture : faire défiler la page dans Chrome ou Safari 26+ ; les blocs apparaissent, rien ne reste semi-transparent une fois en place.
- Mouvement réduit : DevTools > Rendering > `prefers-reduced-motion: reduce` ; tout est visible sans aucun mouvement.
- Sans support : désactiver le CSS du bloc `@supports` (ou tester un navigateur ancien) ; aucun contenu invisible.
- Mobile 390 px : aucun débordement horizontal provoqué par le `translateY`.
- Performance : panneau Performance, aucune tâche JS liée au scroll ; seules des étapes « Composite ».

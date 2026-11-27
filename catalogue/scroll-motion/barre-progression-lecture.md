---
id: barre-progression-lecture
titre: "Barre de progression de lecture"
axe: scroll-motion
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, minimal, technique]
dependances: []
poids_js_kb: 1
cout_mobile: faible
reduced_motion: "barre masquée : indicateur décoratif, la page reste identique"
sans_js: "CSS scroll() si supporté ; sinon barre absente, aucun contenu perdu"
licence: "Pushup"
source: null
---

# Barre de progression de lecture

## Résultat visé
- Une fine barre (3 à 4 px) de la couleur d'accent du site, collée en haut de l'écran.
- Elle se remplit de gauche à droite à mesure que le visiteur descend dans la page.
- Elle est pleine en bas de page, vide en haut, et suit exactement le scroll.
- Elle ne cache rien : passe au-dessus du header sans capter les clics.

## Quand l'utiliser
- Articles longs, guides, études de cas, pages de documentation.
- Pages où le visiteur se demande « il en reste combien ? ».
- Éviter si la page tient en deux écrans ou si le site a déjà un header animé chargé : la barre ajoute du bruit.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Placer la barre juste après l'ouverture de `<body>` (layout principal : `src/layouts/Layout.astro`, `App.vue`, `+layout.svelte`).
2. Coller le CSS dans la feuille globale ; remplacer `#2563eb` par la couleur d'accent du site.
3. Ajouter le petit script de repli en fin de `<body>` (ou dans un `<script>` Astro, `onMounted` Vue, `onMount` Svelte).

```html
<div class="read-progress" aria-hidden="true"></div>
```

```css
.read-progress {
  position: fixed;
  inset: 0 0 auto 0;
  height: 4px;
  background: #2563eb;
  transform-origin: 0 50%;
  transform: scaleX(0);
  pointer-events: none;
  z-index: 100;
}

@keyframes pushup-read-progress { to { transform: scaleX(1); } }

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    .read-progress {
      animation: pushup-read-progress linear both;
      animation-timeline: scroll(root block);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .read-progress { display: none; }
}
```

```js
// Repli : seulement si le CSS scroll() n'est pas supporté.
const bar = document.querySelector(".read-progress");
const canCss = CSS.supports("animation-timeline: scroll()");
const motionOk = matchMedia("(prefers-reduced-motion: no-preference)").matches;

if (bar && !canCss && motionOk) {
  let queued = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    queued = false;
  };
  const onScroll = () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
}
```

### React
- Composant `'use client'` monté une fois dans `app/layout.tsx` ; le repli tourne dans `useEffect` (jamais au rendu serveur, `window` n'existe pas).
- Pas de GSAP ici : inutile de charger une bibliothèque pour une barre.

```tsx
'use client';
import { useEffect, useRef } from "react";

export function ReadProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = ref.current;
    if (!bar || CSS.supports("animation-timeline: scroll()")) return;
    if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      frame = 0;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    update();
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={ref} className="read-progress" aria-hidden="true" />;
}
```

## Pièges
- Animer `transform: scaleX`, jamais `width` : `width` relance la mise en page à chaque pixel de scroll.
- Si la page défile dans un conteneur (`main { overflow: auto }`) et pas dans la fenêtre, `scroll(root)` reste à zéro : utiliser `scroll(nearest)` sur un enfant de ce conteneur, ou corriger la structure.
- Ne jamais ajouter `transition: transform` sur la barre : elle traînerait derrière le scroll et se battrait avec l'animation.
- Avec un header `position: sticky` et un `z-index` élevé, vérifier que la barre reste au-dessus.

## Vérification
- Capture en haut, au milieu et en bas de page : barre vide, à moitié, pleine.
- Mouvement réduit activé : la barre n'apparaît pas, aucune erreur console.
- Firefox ancien ou navigateur sans `scroll()` : le repli JS remplit la barre de façon fluide.
- Mobile 390 px : la barre ne masque pas le bouton de menu et ne capte aucun tap.
- Performance : aucune « Layout » déclenchée par le scroll dans le panneau Performance.

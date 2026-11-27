---
id: defilement-horizontal-epingle
titre: "Galerie horizontale pilotée par le scroll"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, editorial, luxe, futuriste]
dependances: [gsap, "@gsap/react"]
poids_js_kb: 44
cout_mobile: faible
reduced_motion: "cartes en liste verticale native"
sans_js: "liste verticale de cartes, tout le contenu accessible"
licence: "Pushup"
source: null
---

# Galerie horizontale pilotée par le scroll

## Résultat visé
- Sur ordinateur, la galerie se fige à l'écran et ses cartes défilent de droite à gauche quand le visiteur scrolle vers le bas.
- À la dernière carte, la page reprend son défilement vertical normal.
- La navigation au clavier (Tab) amène automatiquement la carte ciblée à l'écran.
- Sur mobile et en mouvement réduit : liste verticale classique, rien d'épinglé.

## Quand l'utiliser
- Portfolio, réalisations, collection de produits, chronologie (4 à 10 cartes).
- Quand on veut une séquence « film » sans obliger le visiteur à utiliser un scroll horizontal.
- Éviter si les cartes contiennent des formulaires ou du texte long, ou si la page a déjà une section épinglée.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm install gsap` ; script `src/scripts/horizontal-gallery.js` importé une fois (site HTML pur : `gsap.min.js` et `ScrollTrigger.min.js` copiés dans `/js/`, chargés en `<script defer>`, sans les `import`).
2. HTML : une section, une piste `.hgallery__track`, des cartes.
3. CSS : la mise en ligne n'existe qu'avec la classe `is-horizontal`, posée par le JS sur desktop.

```html
<section class="hgallery" data-hgallery>
  <h2>Réalisations</h2>
  <div class="hgallery__track">
    <article class="hcard"><a href="/projets/loft"><img src="/img/loft.jpg" alt="" /><h3>Loft Croix-Rousse</h3></a></article>
    <!-- autres cartes -->
  </div>
</section>
```

```css
.hgallery__track { display: grid; gap: 1.5rem; }
.hgallery.is-horizontal { overflow: clip; }
.hgallery.is-horizontal .hgallery__track {
  display: flex; width: max-content; gap: 2rem; padding-inline: 5vw;
}
.hgallery.is-horizontal .hcard { width: min(32rem, 70vw); flex: none; }
```

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

const section = document.querySelector("[data-hgallery]");
const track = section.querySelector(".hgallery__track");
const mm = gsap.matchMedia();

mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
  section.classList.add("is-horizontal");
  const distance = () => Math.max(0, track.scrollWidth - innerWidth);

  const tween = gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => "+=" + distance(),
      pin: true,
      scrub: 1,
      invalidateOnRefresh: true,
    },
  });

  // Clavier : amener la carte focalisée à l'écran
  const onFocus = (e) => {
    const card = e.target.closest(".hcard");
    if (!card) return;
    const st = tween.scrollTrigger;
    const progress = Math.min(1, card.offsetLeft / (distance() || 1));
    window.scrollTo({ top: st.start + progress * (st.end - st.start) });
  };
  track.addEventListener("focusin", onFocus);

  return () => {
    track.removeEventListener("focusin", onFocus);
    section.classList.remove("is-horizontal");
  };
});

window.addEventListener("load", () => ScrollTrigger.refresh());
```

### React
- Composant `'use client'` ; `gsap.registerPlugin(useGSAP, ScrollTrigger)` une fois au niveau du module.
- Code identique dans `useGSAP(() => { const mm = gsap.matchMedia(); mm.add(…); return () => mm.revert(); }, { scope: sectionRef })`, avec `sectionRef.current` et `trackRef.current`.
- Images `next/image` : appeler `ScrollTrigger.refresh()` dans `onLoad` de la dernière image (la largeur de la piste dépend des images).
- SSR : le serveur rend la liste verticale ; la mise en ligne n'arrive qu'après hydratation, donc aucun décalage de contenu côté HTML.

## Pièges
- Mettre `display: flex` sur la piste hors de `is-horizontal` crée un scroll horizontal sur mobile.
- La distance doit être recalculée au resize : toujours des fonctions (`x: () => …`, `end: () => …`) + `invalidateOnRefresh`.
- Des images sans `width`/`height` changent la largeur de la piste après chargement : refresh après `load`.
- Pour animer quelque chose dans une carte pendant le défilement, utiliser `containerAnimation: tween` dans le ScrollTrigger de la carte, pas un second pin.
- Ne pas épingler une section dont un parent a `transform`, `filter` ou `overflow: hidden`.

## Vérification
- Desktop 1440 px : la galerie se fige, défile jusqu'à la dernière carte, puis la page reprend.
- Tab à travers les liens des cartes : chaque carte focalisée est visible à l'écran.
- Mobile 390 px : liste verticale, `document.documentElement.scrollWidth === innerWidth` en console.
- Mouvement réduit : liste verticale même sur desktop.
- Console : aucune erreur ; aucun saut au chargement des images.

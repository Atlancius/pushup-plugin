---
id: hero-zoom-au-scroll
titre: "Hero qui s'ouvre au scroll"
axe: scroll-motion
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, luxe, futuriste, editorial]
dependances: [gsap, "@gsap/react"]
poids_js_kb: 44
cout_mobile: moyen
reduced_motion: "hero statique : image pleine, titre visible"
sans_js: "hero classique, image et titre visibles"
licence: "Pushup"
source: null
---

# Hero qui s'ouvre au scroll

## Résultat visé
- Au chargement, l'image du hero est présentée dans une fenêtre arrondie, un peu en retrait des bords.
- En scrollant, la fenêtre s'ouvre jusqu'à remplir tout l'écran pendant que l'image dézoome légèrement.
- Le titre et le sous-titre montent et s'effacent en même temps, comme un générique.
- Le hero reste épinglé le temps de l'ouverture, puis la page continue normalement.
- Mobile et mouvement réduit : hero classique plein cadre, aucun épinglage.

## Quand l'utiliser
- Page d'accueil avec une photo ou une vidéo forte (lieu, produit, paysage).
- Marques qui veulent une entrée « cinéma » : hôtellerie, mode, immobilier, architecture.
- Éviter si le titre du hero porte l'information principale (prix, appel à l'action) : il disparaît au scroll. Éviter aussi avec une image de faible résolution.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm install gsap` ; script `src/scripts/hero-zoom.js` importé dans la page d'accueil uniquement (site HTML pur : `gsap.min.js` + `ScrollTrigger.min.js` locaux en `<script defer>`, sans les `import`).
2. Garder le CSS du hero tel quel (image plein cadre) : toutes les valeurs de départ sont posées par GSAP.
3. Image : `fetchpriority="high"`, pas de `loading="lazy"` (c'est le LCP).

```html
<section class="hero" data-hero-zoom>
  <div class="hero__media">
    <img src="/img/hero.jpg" alt="La villa face à la mer" fetchpriority="high" />
  </div>
  <div class="hero__copy">
    <h1>Villa Calanque</h1>
    <p>Huit chambres, une crique, aucun voisin.</p>
  </div>
</section>
```

```css
.hero { position: relative; min-height: 100vh; display: grid; place-items: center; background: #0b0b0c; }
.hero__media { position: absolute; inset: 0; overflow: clip; }
.hero__media img { width: 100%; height: 100%; object-fit: cover; }
.hero__copy { position: relative; text-align: center; color: #fff; }
```

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

const hero = document.querySelector("[data-hero-zoom]");
const mm = gsap.matchMedia();

mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
  const media = hero.querySelector(".hero__media");
  const img = media.querySelector("img");
  const copy = hero.querySelector(".hero__copy");

  gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: hero, start: "top top", end: "+=100%", pin: true, scrub: 0.8 },
  })
    .fromTo(media,
      { clipPath: "inset(14% 18% 14% 18% round 28px)" },
      { clipPath: "inset(0% 0% 0% 0% round 0px)" }, 0)
    .fromTo(img, { scale: 1.25 }, { scale: 1 }, 0)
    .fromTo(copy, { opacity: 1, y: 0 }, { opacity: 0, y: -80 }, 0)
    .to({}, { duration: 0.15 }); // court temps de pause plein cadre avant de relâcher
});

window.addEventListener("load", () => ScrollTrigger.refresh());
```

### React
- Composant `'use client'` pour le hero ; `gsap.registerPlugin(useGSAP, ScrollTrigger)` au niveau du module.
- Même timeline dans `useGSAP(() => { const mm = gsap.matchMedia(); mm.add(…); return () => mm.revert(); }, { scope: heroRef })` ; sélectionner avec `gsap.utils.selector(heroRef)` ou des `ref`.
- `next/image` avec `priority` et `fill` dans `.hero__media` (parent `position: absolute`) ; le SSR rend le hero plein cadre, l'effet s'installe à l'hydratation.
- GSAP n'étant utile que sur l'accueil, garder les imports dans ce composant (jamais dans le layout) : Next.js ne le charge alors que sur cette route.

## Pièges
- Les deux valeurs de `clip-path` doivent avoir le même format (4 valeurs + `round`), sinon GSAP saute au lieu d'interpoler.
- Ne pas ajouter de `transition` CSS ni de `transform` sur l'image : conflit avec le `scale` GSAP.
- `pin` sur un hero dont un ancêtre a `transform` ou `overflow: hidden` : l'épinglage casse. Vérifier `body` et le wrapper principal.
- Une vidéo à la place de l'image : `muted playsinline autoplay loop`, poids sous 3 Mo, poster obligatoire.
- C'est la séquence orchestrée de la page : pas d'autre épinglage juste en dessous.

## Vérification
- Desktop 1440 px : au repos, image en fenêtre arrondie ; au scroll, ouverture plein écran, titre effacé, puis la page continue.
- Mobile 390 px : hero plein cadre, titre visible, aucun épinglage.
- Mouvement réduit : identique au mobile sur desktop.
- Lighthouse : LCP inchangé par rapport au hero d'origine (image non lazy).
- Performance : scrub fluide à 60 i/s, aucune « Layout » pendant le scroll ; console vide.

---
id: narration-couleur-par-section
titre: "Narration par la couleur, section après section"
axe: scroll-motion
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, cinematique, chaleureux, ludique]
dependances: [gsap, "@gsap/react"]
poids_js_kb: 44
cout_mobile: faible
reduced_motion: "chaque section garde sa propre palette, changement net sans fondu"
sans_js: "chaque section affiche sa palette en aplat"
licence: "Pushup"
source: null
---

# Narration par la couleur, section après section

## Résultat visé
- Le fond de toute la page et la couleur du texte changent quand on passe d'une section à la suivante.
- Le changement est un fondu lié au scroll : à mi-chemin, les couleurs sont à mi-chemin ; en remontant, elles reviennent.
- Chaque chapitre du site a ainsi son ambiance (crème, nuit, terracotta…) sans coupure dure entre les blocs.
- Sans JS ou en mouvement réduit : chaque section a simplement son propre fond, en aplat.

## Quand l'utiliser
- Pages récit : histoire d'une marque, étude de cas, page produit en chapitres, rapport annuel.
- Sites qui ont 3 à 6 grandes sections bien distinctes.
- Éviter si la charte impose un fond unique, ou si des sections contiennent des images à fond transparent pensées pour une seule couleur.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm install gsap` ; script `src/scripts/color-story.js` importé une fois (site HTML pur : `gsap.min.js` + `ScrollTrigger.min.js` locaux en `<script defer>`, sans les `import`).
2. Donner à chaque section ses couleurs en HEX dans `data-bg` / `data-fg` **et** en variables inline (pour le rendu sans JS).
3. Vérifier chaque paire fond/texte à 4,5:1 de contraste minimum.

```html
<section class="chapter" data-bg="#f5efe6" data-fg="#1c1917" style="--bg:#f5efe6; --fg:#1c1917">…</section>
<section class="chapter" data-bg="#0f172a" data-fg="#f8fafc" style="--bg:#0f172a; --fg:#f8fafc">…</section>
<section class="chapter" data-bg="#c2410c" data-fg="#fff7ed" style="--bg:#c2410c; --fg:#fff7ed">…</section>
```

```css
/* Sans JS : chaque section en aplat */
.chapter { background: var(--bg); color: var(--fg); }

/* Avec JS : la page porte la couleur, les sections deviennent transparentes */
html.color-story body { background: var(--page-bg); color: var(--page-fg); }
html.color-story .chapter { background: transparent; color: inherit; }
```

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const chapters = gsap.utils.toArray(".chapter[data-bg]");
const mm = gsap.matchMedia();

mm.add("(prefers-reduced-motion: no-preference)", () => {
  if (chapters.length < 2) return;
  const palette = (el) => ({ "--page-bg": el.dataset.bg, "--page-fg": el.dataset.fg });

  gsap.set(root, palette(chapters[0]));
  root.classList.add("color-story");

  chapters.slice(1).forEach((chapter, i) => {
    gsap.fromTo(root, palette(chapters[i]), {
      ...palette(chapter),
      ease: "none",
      immediateRender: false,
      scrollTrigger: { trigger: chapter, start: "top 65%", end: "top 35%", scrub: true },
    });
  });

  return () => {
    root.classList.remove("color-story");
    root.style.removeProperty("--page-bg");
    root.style.removeProperty("--page-fg");
  };
});
```

### React
- Composant `'use client'` `<ColorStory />` placé une fois dans la page concernée ; `gsap.registerPlugin(useGSAP, ScrollTrigger)` au niveau du module.
- Code identique dans `useGSAP(() => { const mm = gsap.matchMedia(); mm.add(…); return () => mm.revert(); })` (pas de `scope` : on cible `document.documentElement` et les `.chapter` de la page).
- Les sections restent des Server Components avec `data-bg`, `data-fg` et `style={{ "--bg": "#0f172a", "--fg": "#f8fafc" } as React.CSSProperties}`.
- Démontage : en quittant la page (navigation client), le `revert` retire la classe et les variables, la page suivante retrouve ses couleurs.

## Pièges
- Couleurs en HEX ou `rgb()` seulement : GSAP interpole ces formats de façon fiable ; pas d'`oklch()` ni de noms de couleur.
- Passer d'un fond clair/texte foncé à un fond foncé/texte clair fait se croiser les couleurs à mi-chemin (gris sur gris) : garder une plage courte (30 % de l'écran) comme ci-dessus.
- Ne jamais mettre `transition: background-color` sur `body` : conflit avec GSAP.
- Les plages de deux sections consécutives ne doivent pas se chevaucher : chaque section doit faire au moins 60 % de la hauteur d'écran.
- Les composants qui ont leur propre fond (cartes, header) gardent leur couleur : vérifier leur lisibilité sur chaque palette.

## Vérification
- Capture au milieu de chaque section : fond et texte de la palette attendue, contraste ≥ 4,5:1 (outil contraste DevTools).
- Capture pendant un fondu : texte encore lisible.
- Mouvement réduit : chaque section en aplat, changements nets.
- Mobile 390 px : mêmes changements, aucun flash au chargement.
- Console : aucune erreur ; `getComputedStyle(document.documentElement).getPropertyValue("--page-bg")` change au scroll.

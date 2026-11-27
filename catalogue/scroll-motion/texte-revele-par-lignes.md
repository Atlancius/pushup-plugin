---
id: texte-revele-par-lignes
titre: "Titres révélés ligne par ligne"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, luxe, cinematique, minimal]
dependances: [gsap, "@gsap/react"]
poids_js_kb: 51
cout_mobile: faible
reduced_motion: "titre affiché entier, sans découpe ni mouvement"
sans_js: "titre HTML normal, entièrement lisible"
licence: "Pushup"
source: null
---

# Titres révélés ligne par ligne

## Résultat visé
- Chaque ligne d'un grand titre monte depuis le bas, derrière un masque invisible, l'une après l'autre.
- L'effet se déclenche une fois quand le titre entre dans l'écran (aux trois quarts de la hauteur).
- Les lignes suivent la vraie mise en page : si l'écran change de largeur ou si la police arrive en retard, le découpage se refait.
- Un lecteur d'écran lit le titre en entier, pas des morceaux.

## Quand l'utiliser
- Titres de section courts (2 à 4 lignes) d'un site éditorial, d'une agence, d'un portfolio.
- Pour donner un rythme « magazine » aux grandes typographies.
- Éviter si le titre contient des liens ou du texte en gras important (voir Pièges), ou sur plus de 3 titres par écran.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm install gsap` (version 3.13 ou plus : SplitText y est inclus et gratuit, réécrit avec `mask` et `autoSplit`).
2. Ajouter `data-reveal-lines` sur les titres concernés.
3. Créer `src/scripts/reveal-lines.js` et l'importer une fois (Astro : `<script>` dans le layout ; Vue : `onMounted` de `App.vue` ; Svelte : `onMount` de `+layout.svelte`).
4. Site HTML sans bundler : copier `node_modules/gsap/dist/gsap.min.js`, `ScrollTrigger.min.js`, `SplitText.min.js` dans `/js/`, les charger avec `<script src="/js/…" defer>`, et utiliser les globales `gsap`, `ScrollTrigger`, `SplitText` (sans les lignes `import`).

```html
<h2 data-reveal-lines>Des meubles pensés pour durer plus longtemps que nous.</h2>
```

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => {
  gsap.utils.toArray("[data-reveal-lines]").forEach((title) => {
    SplitText.create(title, {
      type: "lines",
      mask: "lines",        // chaque ligne dans un masque qui la rogne
      autoSplit: true,      // re-découpe après chargement des polices / resize
      // "auto" : aria-label sur le titre, aria-hidden sur les lignes ;
      // "none" si le titre est déjà masqué avec une copie sr-only à côté
      aria: title.closest("[aria-hidden='true']") ? "none" : "auto",
      onSplit(self) {
        // retourner l'animation : SplitText la resynchronise à chaque re-découpe
        return gsap.from(self.lines, {
          yPercent: 110,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.08,
          scrollTrigger: { trigger: title, start: "top 75%", toggleActions: "play none none none" },
        });
      },
    });
  });
});

window.addEventListener("load", () => ScrollTrigger.refresh());
```

Accessibilité : `aria: "auto"` (défaut de SplitText 3.13+) pose un `aria-label` avec le texte complet sur le titre et `aria-hidden` sur les lignes. Il ne conserve pas la sémantique des éléments imbriqués (liens, `<em>`). Pour ces titres : copie complète en `.sr-only` (classe utilitaire standard : `position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;`) et version animée en `aria-hidden="true"` ; le script passe alors `aria: "none"`.

```html
<h2>
  <span class="sr-only">Voir <a href="/atelier">notre atelier</a></span>
  <span data-reveal-lines aria-hidden="true">Voir notre atelier</span>
</h2>
```

### React
- `npm install gsap @gsap/react`. Composant `'use client'` ; `gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)` une seule fois, au niveau du module.
- `useGSAP` gère le démontage ; on renvoie aussi `mm.revert()` pour défaire la découpe et le masque.
- En Next.js App Router le composant est rendu côté serveur avec le titre en texte normal ; l'animation ne démarre qu'à l'hydratation.

```tsx
'use client';
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export function RevealTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      SplitText.create(ref.current, {
        type: "lines", mask: "lines", autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, {
          yPercent: 110, duration: 0.9, ease: "power3.out", stagger: 0.08,
          scrollTrigger: { trigger: ref.current, start: "top 75%" },
        }),
      });
    });
    return () => mm.revert();
  }, { scope: ref });
  return <h2 ref={ref}>{children}</h2>;
}
```

## Pièges
- Sans `autoSplit`, un découpage fait avant le chargement de la police donne de mauvaises coupures de ligne (SplitText affiche un avertissement console).
- Ne jamais écrire `opacity: 0` ou `transform` de départ dans le CSS : l'état caché n'existe que via `gsap.from()`.
- Pas de `text-wrap: balance` combiné avec un titre qui change de taille en JS : les lignes peuvent bouger après découpe ; tester.
- Un `transition` CSS sur les titres se battrait avec GSAP : le retirer.
- Garder un seul style de révélation de titres sur la page pour ne pas diluer la séquence principale.

## Vérification
- Capture : au scroll, les lignes montent une à une ; aucune ligne coupée en bas après l'animation.
- Mouvement réduit activé : titre entier, pas de `<div>` de lignes dans le DOM (inspecteur).
- Lecteur d'écran (VoiceOver/NVDA) : le titre est lu une fois, en entier.
- Mobile 390 px : redimensionner la fenêtre, le découpage se refait sans saut.
- Console : aucun avertissement SplitText ni erreur d'hydratation.

---
id: section-epinglee-etapes
titre: "Section épinglée en étapes"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [technique, editorial, futuriste, minimal]
dependances: [gsap, "@gsap/react"]
poids_js_kb: 44
cout_mobile: faible
reduced_motion: "étapes empilées les unes sous les autres, sans épinglage"
sans_js: "liste ordonnée normale, toutes les étapes visibles"
licence: "Pushup"
source: null
---

# Section épinglée en étapes

## Résultat visé
- Sur ordinateur, la section reste fixée à l'écran pendant que le visiteur continue de scroller.
- Le contenu change par étapes (1, 2, 3…) : l'étape courante s'efface vers le haut, la suivante arrive par le bas.
- Option `snap` : à la fin du geste, la page se cale sur l'étape la plus proche, jamais entre deux.
- Sur mobile (moins de 768 px) et en mouvement réduit : une simple liste d'étapes empilées.

## Quand l'utiliser
- Expliquer un processus (« comment ça marche », méthode en 3 à 5 étapes, parcours client).
- Présenter les fonctionnalités d'un produit une par une avec une image chacune.
- Éviter si chaque étape contient beaucoup de texte (plus de 60 mots) ou s'il y a plus de 5 étapes : le visiteur se sent coincé.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm install gsap` ; script dans `src/scripts/pinned-steps.js` importé une fois (ou balises `<script src="/js/gsap.min.js">` + `ScrollTrigger.min.js` locales pour un site HTML pur, sans les `import`).
2. Garder le HTML sémantique : une `<ol>` avec une `<li class="step">` par étape.
3. Coller le CSS : la superposition des étapes ne s'applique qu'avec la classe `is-pinned`, posée par le JS.

```html
<section class="steps" data-steps>
  <h2>Comment ça marche</h2>
  <ol class="steps__list">
    <li class="step"><h3>1. On vous écoute</h3><p>…</p></li>
    <li class="step"><h3>2. On dessine</h3><p>…</p></li>
    <li class="step"><h3>3. On fabrique</h3><p>…</p></li>
  </ol>
</section>
```

```css
.steps.is-pinned { min-height: 100vh; display: grid; align-content: center; }
.steps.is-pinned .steps__list { display: grid; }
.steps.is-pinned .step { grid-area: 1 / 1; } /* toutes les étapes au même endroit */
```

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

const section = document.querySelector("[data-steps]");
const mm = gsap.matchMedia();

mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
  const steps = gsap.utils.toArray(".step", section);
  const last = steps.length - 1;
  section.classList.add("is-pinned");

  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => "+=" + innerHeight * last,
      pin: true,
      scrub: 0.6,
      snap: { snapTo: 1 / last, duration: 0.4, delay: 0.1 }, // retirer pour un scroll libre
      invalidateOnRefresh: true,
    },
  });

  steps.forEach((step, i) => {
    if (i === 0) return;
    tl.to(steps[i - 1], { opacity: 0, y: -40 }, i - 1)
      .fromTo(step, { opacity: 0, y: 40 }, { opacity: 1, y: 0 }, i - 1);
  });

  return () => section.classList.remove("is-pinned"); // retour à la liste native
});

window.addEventListener("load", () => ScrollTrigger.refresh());
```

### React
- Composant `'use client'`, `gsap.registerPlugin(useGSAP, ScrollTrigger)` au niveau du module.
- Même code dans `useGSAP(() => { … return () => mm.revert(); }, { scope: ref })` en remplaçant `section` par `ref.current` et `gsap.utils.toArray(".step", ref.current)`.
- Ne pas gérer `is-pinned` avec un `useState` : la classe doit suivre exactement `matchMedia` (ajoutée et retirée dans le même contexte GSAP), sinon décalage d'un rendu et saut visuel.
- Next.js : le HTML serveur est la liste empilée ; l'épinglage s'installe à l'hydratation, sans erreur de correspondance car la classe est ajoutée hors React.

## Pièges
- Ne pas mettre `.step { grid-area: 1 / 1 }` hors de `.is-pinned` : sans JS les étapes se superposeraient, illisibles.
- `pin: true` ajoute un espaceur : un parent en `overflow: hidden` ou `transform` casse l'épinglage. Vérifier les ancêtres.
- Le `snap` gêne si les étapes sont longues à lire : le proposer en option, pas par défaut sur du texte dense.
- Une étape plus haute que l'écran déborde en mode épinglé : limiter le contenu ou désactiver l'effet pour cette section.
- Un seul épinglage de ce type par page, c'est la séquence orchestrée.

## Vérification
- Capture desktop 1440 px : la section reste fixe, les 3 étapes défilent, puis la page reprend.
- Mobile 390 px : liste verticale normale, aucun espace vide laissé par un pin.
- Mouvement réduit : liste empilée même sur desktop.
- Redimensionner de 1200 à 700 px : retour propre à la liste, aucune étape invisible (opacity restaurée).
- Console : aucune erreur ; DevTools Performance sans « Layout » répété pendant le scrub.

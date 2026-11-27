---
id: scroll-fluide-lenis
titre: "Scroll fluide Lenis sur ordinateur"
axe: scroll-motion
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, luxe, editorial, futuriste]
dependances: [lenis, gsap, "@gsap/react"]
poids_js_kb: 49
cout_mobile: faible
reduced_motion: "scroll natif du navigateur, Lenis non chargé"
sans_js: "scroll natif du navigateur"
licence: "Pushup"
source: null
---

# Scroll fluide Lenis sur ordinateur

## Résultat visé
- À la molette ou au pavé tactile, la page glisse avec une légère inertie au lieu d'avancer par crans.
- Les animations ScrollTrigger de la page (épinglage, scrub, parallaxe) restent parfaitement synchronisées.
- Mobile, tablette, petit écran (moins de 768 px) et mouvement réduit : scroll natif, Lenis n'est même pas téléchargé.
- Les zones qui défilent seules (menu, modale, carte) gardent leur scroll natif.

## Quand l'utiliser
- Sites vitrines déjà animés au scroll avec GSAP, où les crans de molette rendent les scrubs saccadés.
- Expériences « cinéma » (hero qui s'ouvre, galerie horizontale) sur ordinateur.
- Éviter sur un site sans animation au scroll (aucun bénéfice), sur un site e-commerce avec filtres et listes longues, ou si le site a déjà une autre librairie de scroll.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm install lenis gsap` (le paquet s'appelle `lenis` ; l'ancien `@studio-freight/lenis` est obsolète).
2. Créer `src/scripts/smooth-scroll.js`, l'importer une fois dans le layout (Astro : `<script>` du layout ; Vue : `main.js` ; Svelte : `onMount` de `+layout.svelte`).
3. Importer la feuille de style de Lenis une fois : `import "lenis/dist/lenis.css";`.
4. Sur une zone qui doit garder son scroll natif : `data-lenis-prevent`.

```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";
gsap.registerPlugin(ScrollTrigger);

const mm = gsap.matchMedia();
mm.add("(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
  let lenis = null;
  let tick = null;
  let active = true;

  import("lenis").then(({ default: Lenis }) => {   // chargé seulement sur desktop
    if (!active) return;
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);        // pont obligatoire
    tick = (time) => lenis.raf(time * 1000);         // GSAP donne des secondes
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.refresh();
  });

  return () => {                                     // passage en mobile / mouvement réduit
    active = false;
    if (tick) gsap.ticker.remove(tick);
    lenis?.destroy();
    gsap.ticker.lagSmoothing(500, 33);               // valeurs par défaut de GSAP
  };
});
```

Liens d'ancre (`href="#contact"`) : intercepter le clic et appeler `lenis.scrollTo("#contact", { offset: -80 })` pour tenir compte du header fixe.

Site HTML pur sans bundler : copier `node_modules/lenis/dist/lenis.min.js` et `lenis.css` dans `/js/` et `/css/`, puis remplacer l'`import("lenis")` par le chargement conditionnel d'une balise : `const s = document.createElement("script"); s.src = "/js/lenis.min.js"; s.onload = () => { /* new Lenis(...) comme ci-dessus */ }; document.head.append(s);` (globale `Lenis`).

### React
- Composant `'use client'` `<SmoothScroll />` monté une fois dans `app/layout.tsx` ; `gsap.registerPlugin(useGSAP, ScrollTrigger)` au niveau du module ; `import "lenis/dist/lenis.css"` dans le layout.
- Même bloc `mm.add(…)` dans `useGSAP(() => { const mm = gsap.matchMedia(); mm.add(…); return () => mm.revert(); }, [])`. L'`import("lenis")` dynamique garde Lenis hors du bundle mobile et hors du rendu serveur.
- Navigation client Next.js : après changement de route, appeler `ScrollTrigger.refresh()` (les nouvelles sections ont d'autres hauteurs) ; remonter en haut avec `lenis.scrollTo(0, { immediate: true })`.
- Ne pas monter `<SmoothScroll />` dans plusieurs layouts imbriqués : une seule instance.

## Pièges
- Sans `lenis.on("scroll", ScrollTrigger.update)` et le ticker GSAP, les animations ScrollTrigger se décalent du scroll réel.
- Deux boucles d'animation (option `autoRaf: true` + ticker GSAP) font avancer Lenis deux fois : garder uniquement le ticker.
- `scroll-behavior: smooth` dans le CSS du site entre en conflit : le retirer quand Lenis est actif.
- Modales, menus déroulants, cartes : sans `data-lenis-prevent`, leur molette fait défiler la page.
- Ne jamais activer sur tactile : `syncTouch` dégrade le scroll natif des téléphones.

## Vérification
- Desktop 1440 px, molette : défilement fluide ; les scrubs/pins de la page restent alignés.
- Onglet Réseau en 390 px : aucun fichier `lenis` téléchargé.
- Mouvement réduit activé : scroll par crans natif, aucune instance Lenis (`document.documentElement.classList.contains("lenis")` renvoie `false`).
- Ouvrir une modale scrollable : elle défile seule, la page ne bouge pas.
- Console : aucune erreur ; performance stable à 60 i/s pendant le scroll.

---
id: police-variable-au-pointeur
titre: "Police variable au pointeur"
axe: typo-da
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [ludique, futuriste, technique, editorial]
dependances: ["@fontsource-variable/roboto-flex"]
poids_js_kb: 1
cout_mobile: faible
reduced_motion: "effet non initialisé : titre statique en graisse normale"
sans_js: "titre statique lisible, lettres non découpées"
licence: "Pushup"
source: null
---

# Police variable au pointeur

## Résultat visé
- Quand la souris approche du grand titre, les lettres proches s'épaississent et se resserrent, comme aimantées.
- L'effet décroît en douceur avec la distance ; en s'éloignant, les lettres reviennent à leur forme normale.
- La largeur totale du mot bouge à peine : la graisse augmente pendant que la chasse diminue.
- Sur mobile, tablette tactile ou en mouvement réduit : titre normal, immobile.

## Quand l'utiliser
- Un seul titre court (1 à 3 mots, 25 caractères max) en tête de page : accueil, portfolio, page studio.
- Éviter si le titre est long, sur plusieurs lignes, ou si la page en compte plusieurs : la mise en page tressaute et le coût grimpe.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. `npm i @fontsource-variable/roboto-flex` (OFL, axes graisse 100 à 1000 et chasse 25 à 151 %). Importer `@fontsource-variable/roboto-flex/standard.css` dans le layout (le fichier `index.css` ne contient que la graisse).
2. HTML : le titre reste du texte normal.
   `<h1 class="vf" data-vf>Studio Nord</h1>`
3. CSS (feuille globale) :

```css
.vf { font-family: "Roboto Flex Variable", system-ui, sans-serif;
  font-size: clamp(3rem, 1rem + 9vw, 10rem); line-height: 0.95;
  font-weight: 400; font-stretch: 100%; }
@media (min-width: 768px) { .vf { white-space: nowrap; } }
.vf__l { display: inline-block; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0;
  overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
```

4. Créer `src/scripts/variable-pointer.js` et l'importer en module (`<script type="module" src="...">`, `<script>` d'Astro, `onMounted` en Vue, `onMount` en Svelte) :

```js
const MQ = matchMedia('(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const BASE = { w: 400, s: 100 }, PEAK = { w: 900, s: 78 }, RADIUS = 240;

function split(el) {
  if (el.querySelector('.vf__l')) return;
  const text = el.textContent.trim();
  const sr = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const vis = Object.assign(document.createElement('span'), { className: 'vf__letters' });
  vis.setAttribute('aria-hidden', 'true');
  for (const ch of text) {
    if (ch === ' ') { vis.append(' '); continue; }
    vis.append(Object.assign(document.createElement('span'), { className: 'vf__l', textContent: ch }));
  }
  el.replaceChildren(sr, vis);
}

export function initVariablePointer(el) {
  if (!el || !MQ.matches) return () => {};
  split(el);
  const letters = [...el.querySelectorAll('.vf__l')];
  const amount = letters.map(() => 0);
  let centers = [], px = -1e5, py = -1e5, raf = 0, visible = true;
  const measure = () => { centers = letters.map((l) => { const r = l.getBoundingClientRect();
    return [r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY]; }); };
  const tick = () => {
    raf = 0; let moving = false;
    letters.forEach((l, i) => {
      const d = Math.hypot(px + scrollX - centers[i][0], py + scrollY - centers[i][1]);
      const target = Math.max(0, 1 - d / RADIUS);
      const next = amount[i] + (target - amount[i]) * 0.2;
      if (Math.abs(next - amount[i]) < 0.002) return;
      moving = true; amount[i] = next;
      l.style.fontWeight = Math.round(BASE.w + (PEAK.w - BASE.w) * next);
      l.style.fontStretch = (BASE.s + (PEAK.s - BASE.s) * next).toFixed(1) + '%';
    });
    if (moving && visible) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
  const onMove = (e) => { px = e.clientX; py = e.clientY; kick(); };
  const onLeave = () => { px = py = -1e5; kick(); };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
  measure(); document.fonts.ready.then(measure); io.observe(el);
  addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  addEventListener('resize', measure);
  return () => { cancelAnimationFrame(raf); io.disconnect();
    removeEventListener('pointermove', onMove); removeEventListener('resize', measure);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    letters.forEach((l) => l.removeAttribute('style')); };
}

document.querySelectorAll('[data-vf]').forEach((el) => initVariablePointer(el));
```

5. Les centres des lettres sont mesurés une fois au repos (puis au redimensionnement) : on évite la boucle « la lettre grossit → bouge → change de distance ».

### React
- Composant client (`'use client'` en Next.js). Rendre directement la structure découpée pour que le serveur produise le même HTML :

```tsx
'use client';
import { useEffect, useRef } from 'react';
import { initVariablePointer } from '@/lib/variable-pointer'; // fichier ci-dessus, sans la dernière ligne
export function VariableTitle({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => initVariablePointer(ref.current), []);
  return (<h1 ref={ref} className="vf"><span className="sr-only">{text}</span>
    <span className="vf__letters" aria-hidden="true">{[...text].map((c, i) =>
      c === ' ' ? ' ' : <span key={i} className="vf__l">{c}</span>)}</span></h1>);
}
```

- `matchMedia` n'est lu que dans `useEffect` (via l'appel) : aucun accès à `window` au rendu serveur, pas d'erreur d'hydratation.

## Pièges
- Exception assumée à la règle « transform/opacity/filter » : la graisse et la chasse modifient la mise en page. D'où les garde-fous : un seul titre court, `nowrap`, mise à jour seulement quand une valeur change, arrêt hors écran et au repos.
- Les lettres en `inline-block` perdent le crénage entre paires : choisir un mot qui reste beau sans crénage, ou réduire légèrement `letter-spacing`.
- Sans le fichier `standard.css`, l'axe de chasse est absent et seule la graisse varie.
- Pas de `transition` CSS sur `font-weight` en plus du rAF : double animation saccadée.
- Le titre ne doit jamais être découpé sans sa copie `sr-only` (sinon lu lettre par lettre).

## Vérification
- Desktop souris : capture pendant le survol, lettres proches plus grasses, la ligne ne passe pas à la ligne.
- Mobile 390 px (émulation tactile) et mouvement réduit activé : titre statique, pas de spans `.vf__l` créés en vanilla.
- Lecteur d'écran / arbre d'accessibilité : « Studio Nord » lu d'un bloc.
- Performance (10 s de survol) : pas de frame longue > 50 ms ; au repos, plus aucun rAF.
- Console sans erreur ni avertissement d'hydratation.

---
id: bandeau-typo-defilant
titre: "Bandeau typographique défilant"
axe: typo-da
niveau: spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [brutal, ludique, editorial, cinematique]
dependances: []
poids_js_kb: 1
cout_mobile: faible
reduced_motion: "bandeau immobile : une seule copie du texte, qui passe à la ligne"
sans_js: "défilement en CSS pur avec pause au survol ; le bouton pause n'apparaît qu'avec JS"
licence: "Pushup"
source: null
---

# Bandeau typographique défilant

## Résultat visé
- Une bande de texte géant (« Design · Atelier · Sur mesure · ») défile en continu sur toute la largeur, sans à-coup ni trou à la boucle.
- Le défilement s'arrête quand la souris survole le bandeau.
- Un petit bouton « Pause » permet d'arrêter le mouvement au clavier et au doigt.
- En mouvement réduit, le texte est affiché une fois, immobile.

## Quand l'utiliser
- Entre deux sections, sous un hero, pour afficher des mots-clés, des clients ou un slogan.
- Site à l'identité affirmée qui a besoin d'énergie sans vidéo.
- Éviter si le texte contient une information à lire absolument (horaires, prix) ou s'il y a déjà une animation forte dans la même vue.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. HTML : deux groupes identiques ; le second est caché aux technologies d'assistance et non focalisable.

```html
<section class="marquee" data-marquee aria-label="Nos savoir-faire">
  <div class="marquee__track">
    <p class="marquee__group">Design <span aria-hidden="true">·</span> Atelier <span aria-hidden="true">·</span> Sur mesure <span aria-hidden="true">·</span></p>
    <p class="marquee__group" aria-hidden="true" inert>Design · Atelier · Sur mesure ·</p>
  </div>
  <button class="marquee__toggle" type="button" aria-pressed="false" hidden>Pause</button>
</section>
```

2. CSS (feuille globale) :

```css
.marquee {
  --marquee-duration: 28s;
  --marquee-gap: 0.5em;
  position: relative;
  overflow: hidden;
  overflow: clip;
  border-block: 1px solid currentColor;
  padding-block: 0.25em;
}
.marquee__track { display: flex; inline-size: max-content; }
.marquee__group {
  flex-shrink: 0;
  margin: 0;
  padding-inline-end: var(--marquee-gap);   /* même espace à la jonction des deux copies */
  white-space: nowrap;
  font-size: clamp(2.5rem, 1rem + 7vw, 8rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
}
@media (prefers-reduced-motion: no-preference) {
  .marquee__track { animation: marquee-scroll var(--marquee-duration) linear infinite; }
  .marquee__track:hover,
  .marquee[data-paused] .marquee__track { animation-play-state: paused; }
}
@keyframes marquee-scroll {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }        /* une copie entière = boucle parfaite */
}
@media (prefers-reduced-motion: reduce) {
  .marquee__track { inline-size: auto; }
  .marquee__group { white-space: normal; font-size: clamp(2rem, 1rem + 4vw, 4rem); }
  .marquee__group[aria-hidden="true"], .marquee__toggle { display: none; }
}
.marquee__toggle {
  position: absolute; inset-inline-end: 0.5rem; inset-block-end: 0.5rem;
  min-inline-size: 44px; min-block-size: 44px; padding-inline: 0.75rem;
  font: 600 0.875rem/1 system-ui, sans-serif;
  background: Canvas; color: CanvasText; border: 1px solid currentColor; border-radius: 999px;
}
.marquee__toggle:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
```

3. Script du bouton pause (fin de `<body>` ou module du layout) :

```js
document.querySelectorAll('[data-marquee]').forEach((m) => {
  const btn = m.querySelector('.marquee__toggle');
  if (!btn || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  btn.hidden = false;
  btn.addEventListener('click', () => {
    const paused = m.toggleAttribute('data-paused');
    btn.setAttribute('aria-pressed', String(paused));
  });
});
```

4. Ajuster `--marquee-duration` : environ 25 à 40 s pour un texte de 3 à 5 mots ; plus le texte est long, plus la durée augmente pour garder une vitesse lisible.
5. Si une copie est plus courte que l'écran (texte très court), répéter les mots dans chaque groupe jusqu'à dépasser la largeur d'un grand écran.

### React
- Composant client seulement pour le bouton (`'use client'`) : `const [paused, setPaused] = useState(false)`, puis `data-paused={paused || undefined}` sur la section et `aria-pressed={paused}` sur le bouton. Rendre le bouton sans `hidden` mais masqué par la règle mouvement réduit.
- Les deux groupes sont rendus côté serveur avec le même texte ; le second porte `aria-hidden="true"` et `inert` (React 19 : `inert`, React 18 : `inert=""`).
- Pas de librairie de marquee : la boucle CSS suffit et ne recalcule rien au rendu.

## Pièges
- La boucle ne tombe juste que si les deux groupes sont strictement identiques, espace final compris (`padding-inline-end`, pas `gap` sur la piste).
- Le second groupe ne doit contenir ni lien ni bouton actif : `inert` évite qu'on tabule dans la copie invisible.
- WCAG 2.2.2 : un mouvement de plus de 5 s doit pouvoir être mis en pause ; le survol ne suffit pas sur mobile, d'où le bouton.
- Ne pas animer `left` ou `margin-left` : uniquement `transform`.
- En arabe ou hébreu (`dir="rtl"`), inverser le sens : `to { transform: translateX(50%); }`.

## Vérification
- Capture desktop à deux instants : le texte a avancé, aucune coupure visible à la jonction après une boucle complète.
- Mobile 390 px : défilement fluide, bouton Pause ≥ 44 px qui arrête le bandeau, aucun scroll horizontal de la page.
- Mouvement réduit activé : texte immobile, affiché une seule fois, bouton absent.
- Lecteur d'écran : la phrase n'est annoncée qu'une fois.
- Console sans erreur.

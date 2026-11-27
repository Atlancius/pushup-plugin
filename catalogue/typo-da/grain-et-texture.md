---
id: grain-et-texture
titre: "Grain et texture"
axe: typo-da
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, organique, editorial, chaleureux]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "grain fixe par défaut ; la variante animée est coupée sous prefers-reduced-motion: reduce"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Grain et texture

## Résultat visé
- Un léger grain de film recouvre toute la page : les aplats et dégradés perdent leur aspect numérique trop lisse.
- Le grain est à peine perceptible (on le sent plus qu'on ne le voit), le texte reste net.
- Les dégradés sombres n'ont plus d'effet d'escalier (banding).
- Aucun clic bloqué, aucun fichier image supplémentaire : le bruit est généré par un petit SVG intégré au CSS.

## Quand l'utiliser
- Fond uni ou dégradé qui paraît « plastique », site sombre, ambiance photo argentique ou papier.
- En complément de `sombre-lumineux` pour lisser les halos.
- Éviter si le site est très clair et dense en texte fin (le grain salit la lecture) ou s'il a déjà une texture photo de fond.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Coller ce bloc dans la feuille globale. Le pseudo-élément couvre l'écran sans rien ajouter au HTML.
2. Ajuster `--grain-opacity` : 0.05 sur fond clair, 0.08 à 0.12 sur fond sombre.

```css
:root {
  --grain-opacity: 0.07;
  --grain-size: 180px;
  --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
}

body::after {
  content: "";
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: none;           /* ne bloque aucun clic */
  background-image: var(--grain);
  background-size: var(--grain-size);
  opacity: var(--grain-opacity);
  mix-blend-mode: overlay;        /* retirer si le grain est invisible sur fond très clair */
}

/* Variante animée (optionnelle) : desktop, pointeur fin, mouvement accepté */
@media (min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  body.grain-anime::after {
    inset: -50%;                   /* marge pour que le décalage ne montre pas de bord */
    animation: grain-shift 0.8s steps(4) infinite;
  }
}
@keyframes grain-shift {
  0%   { transform: translate(0, 0); }
  25%  { transform: translate(-3%, 2%); }
  50%  { transform: translate(2%, -3%); }
  75%  { transform: translate(-2%, -1%); }
  100% { transform: translate(0, 0); }
}

@media print, (forced-colors: active) {
  body::after { display: none; }
}
```

3. Pour la variante animée, ajouter `class="grain-anime"` sur `<body>`. Sans cette classe, le grain reste fixe.
4. Si `body::after` est déjà utilisé par le site, appliquer le même bloc à `html::after` ou à un `<div class="grain" aria-hidden="true">` placé en fin de `<body>`.

### React
- Next.js : bloc dans `app/globals.css`, classe éventuelle sur `<body className="grain-anime">` dans `app/layout.tsx`. Composant serveur, aucun `'use client'`.
- Si une classe sur `body` est impossible (layout imposé), créer un composant `Grain` qui rend `<div className="grain" aria-hidden="true" />` et reporter les règles `body::after` sur `.grain`.
- Aucun impact SSR : rien ne dépend de `window`.

## Pièges
- Le `z-index` doit dépasser celui des en-têtes collants et modales, sinon le grain s'arrête à leur bord ; à l'inverse il ne doit jamais capter le pointeur (`pointer-events: none` obligatoire).
- `mix-blend-mode` sur une couche plein écran peut coûter sur de vieux mobiles : si le défilement saccade, retirer la ligne et baisser l'opacité.
- Le grain baisse très légèrement le contraste : revérifier le texte gris secondaire.
- Ne pas animer `background-position` (repeint permanent) : la variante animée passe par `transform`.
- Garder une animation par `steps()` lente : un grain qui scintille vite fatigue et peut gêner les personnes photosensibles.

## Vérification
- Capture zoomée à 200 % sur un aplat : grain visible de près, invisible à distance normale.
- Cliquer sur boutons et liens sous la couche : tout répond.
- Mouvement réduit activé (réglage système) : grain présent mais immobile.
- Mobile 390 px : défilement fluide (Performance → pas de longues frames de « Paint »).
- Contraste du texte secondaire toujours ≥ 4,5:1 mesuré sur une capture avec grain.

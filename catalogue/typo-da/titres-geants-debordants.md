---
id: titres-geants-debordants
titre: "Titres géants débordants"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, brutal, cinematique, luxe]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "aucun mouvement : rien à adapter"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Titres géants débordants

## Résultat visé
- Le titre principal occupe toute la largeur de l'écran, en lettres très grandes et serrées.
- La fin d'un mot (ou une seconde ligne décalée) sort volontairement du cadre : effet affiche, cadrage photo.
- La page ne défile jamais horizontalement, même sur mobile.
- Sur mobile, le titre reste lisible : il passe à la ligne au lieu de se couper.

## Quand l'utiliser
- Page d'accueil, page projet, en-tête de portfolio ou de marque avec un titre court (1 à 3 mots).
- Pour donner une signature forte à un site sobre.
- Éviter si le titre est long, porte une information indispensable (prix, date) ou change souvent (CMS) : la coupe deviendrait illisible.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Structurer le titre en lignes, sans casser le texte pour les lecteurs d'écran (le `<h1>` contient la phrase complète) :

```html
<section class="giant" aria-labelledby="giant-title">
  <h1 id="giant-title" class="giant__title">
    <span class="giant__line">Atelier</span>
    <span class="giant__line giant__line--shift">Lumière</span>
  </h1>
</section>
```

2. Ajouter le CSS dans la feuille globale ou le style du composant :

```css
.giant {
  --giant-size: clamp(3.5rem, 1.5rem + 16vw, 18rem);
  --giant-shift: 0.9em;
  overflow-x: hidden;   /* secours navigateurs anciens */
  overflow-x: clip;     /* coupe sans créer de zone de défilement */
  padding-block: clamp(2rem, 8vw, 6rem);
}
.giant__title {
  font-size: var(--giant-size);
  line-height: 0.86;
  letter-spacing: -0.035em;
  font-weight: 800;
  margin: 0;
  text-wrap: balance;
  hyphens: auto;
}
.giant__line { display: block; }

@media (min-width: 768px) {
  .giant__title { white-space: nowrap; margin-inline-start: -0.06em; }
  .giant__line--shift { padding-inline-start: var(--giant-shift); }
}
```

3. Régler `--giant-shift` pour que la seconde ligne déborde d'environ 10 à 20 % à droite sur desktop.
4. Pour un débordement en bas (lettres coupées par la section suivante), ajouter sur desktop : `.giant { overflow-y: clip; padding-block-end: 0; } .giant__title { margin-block-end: -0.18em; }`.

### React
- Composant serveur (pas de `'use client'`) : JSX identique, `className` à la place de `class`.
- Si le titre vient d'un CMS, découper en lignes côté serveur (`title.split(' | ')`) et rendre chaque segment dans un `<span className="giant__line">`.
- Next.js : CSS dans `globals.css` ou `Giant.module.css` (alors `styles.giant`, `styles.giant__title`).

## Pièges
- `overflow-x: hidden` crée une zone de défilement et casse `position: sticky` à l'intérieur ; `overflow-x: clip` (Chrome 90+, Firefox 81+, Safari 16+) ne le fait pas. Ne jamais mettre `overflow: hidden` sur `body` pour masquer le problème.
- Une taille en `vw` seule ne grossit pas au zoom : garder la partie `rem` du `clamp()`.
- Couper au plus la fin d'un mot : le mot doit rester reconnaissable. Jamais de coupe sur mobile (`nowrap` réservé à ≥ 768 px).
- Le changement de police au chargement fait sauter ces grands titres : précharger la police du titre et vérifier le CLS.
- Les marges négatives et le décalage ne doivent pas faire chevaucher un bouton ou un lien voisin (cible cliquable masquée).

## Vérification
- Mobile 390 px : aucun scroll horizontal (`document.documentElement.scrollWidth === innerWidth` dans la console renvoie `true`), titre entier lisible.
- Desktop 1440 px : capture montrant le débordement voulu, la page ne bouge pas en défilant latéralement au trackpad.
- Zoom 200 % : le titre grossit et passe à la ligne sans masquer de contenu.
- Lecteur d'écran ou arbre d'accessibilité : un seul titre de niveau 1 avec la phrase complète.
- Console sans erreur, Lighthouse CLS < 0,1.

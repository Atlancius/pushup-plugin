---
id: etiquettes-capitales-et-filets
titre: "Étiquettes en capitales et filets"
axe: typo-da
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, technique, luxe, minimal]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "aucun mouvement : rien à adapter"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Étiquettes en capitales et filets

## Résultat visé
- Au-dessus des titres, un surtitre court en petites capitales espacées (« Savoir-faire », « Étude de cas »).
- Les sections sont numérotées automatiquement (01, 02, 03…) comme les chapitres d'une revue.
- Des filets fins séparent les sections et soulignent les en-têtes, à la place des grosses ombres ou cartes.
- Les chiffres (dates, prix, statistiques) s'alignent proprement en colonnes.

## Quand l'utiliser
- Site sobre qui manque de structure visible, pages longues découpées en sections.
- Portfolio, cabinet, agence, studio, restaurant gastronomique.
- Éviter si le site accumule déjà badges, pastilles et icônes : ajouter des étiquettes surchargerait.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Écrire le surtitre en casse normale dans le HTML (les capitales viennent du CSS) :

```html
<main class="chapters">
  <section class="chapter">
    <header class="chapter__head">
      <p class="eyebrow">Savoir-faire</p>
      <h2 class="chapter__title">Une méthode en trois temps</h2>
    </header>
    <p>…</p>
  </section>
</main>
```

2. Ajouter les styles :

```css
:root {
  --rule-color: color-mix(in srgb, currentColor 22%, transparent);
  --rule-strong: currentColor;
  --label-color: #5c5853;   /* 7:1 sur #fff — à revérifier sur le fond réel */
  --label-tracking: 0.14em;
}

.eyebrow {
  font-size: var(--step--1, 0.8rem);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: var(--label-tracking);
  margin-inline-end: calc(var(--label-tracking) * -1); /* annule l'espace après la dernière lettre */
  color: var(--label-color);
  margin-block: 0 0.75rem;
  font-variant-numeric: lining-nums tabular-nums;
}

.chapters { counter-reset: chapter; }
.chapter {
  counter-increment: chapter;
  border-block-start: 1px solid var(--rule-color);
  padding-block: clamp(3rem, 8vw, 6rem);
}
.chapter__head {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 1.25rem;
  align-items: baseline;
}
.chapter__head::before {
  content: counter(chapter, decimal-leading-zero);
  content: counter(chapter, decimal-leading-zero) / "";  /* masqué aux lecteurs d'écran si supporté */
  grid-row: 1 / span 2;
  font-size: var(--step--1, 0.8rem);
  font-weight: 600;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: var(--label-color);
  padding-block-start: 0.15em;
  border-block-start: 2px solid var(--rule-strong);
}
.chapter__title { margin: 0; }

/* Filet décoratif seul, ex. sous un en-tête ou entre deux colonnes */
hr.rule { border: 0; border-block-start: 1px solid var(--rule-color); margin-block: 2rem; }
@media (min-resolution: 2dppx) { .chapter, hr.rule { border-block-start-width: 0.5px; } }

.figures { font-variant-numeric: tabular-nums; }
```

3. Si la police propose de vraies petites capitales, remplacer `text-transform: uppercase` par `font-variant-caps: all-small-caps;` et monter la taille d'un cran.
4. Envelopper les sections numérotées dans `.chapters` ; les autres pages ne sont pas affectées.

### React
- Composant serveur `Chapter({ eyebrow, title, children })` qui rend la structure ci-dessus ; le compteur CSS numérote sans prop d'index.
- Si la numérotation doit être lue (sommaire), passer l'index en prop et l'écrire en texte réel plutôt qu'en `::before`.
- Next.js : styles dans `globals.css` ou un module CSS ; aucun `'use client'`.

## Pièges
- Ne jamais taper le surtitre en MAJUSCULES dans le HTML : certains lecteurs d'écran épellent alors les lettres. La casse se fait en CSS.
- Les petits textes gris ratent souvent le contraste : 4,5:1 minimum, même pour une étiquette décorative.
- Un `letter-spacing` en `px` ne suit pas la taille : toujours en `em`.
- Le contenu généré (`::before`) est lu par certains lecteurs d'écran ; la syntaxe `/ ""` le masque là où elle est supportée, sinon le numéro est simplement annoncé, ce qui reste acceptable.
- Filet à 0,5 px : invisible sur certains écrans standard, d'où la limite aux écrans haute densité.

## Vérification
- Capture desktop : surtitres en capitales espacées, numéros 01, 02, 03 alignés sur les titres, filets fins.
- Mobile 390 px : le numéro et le titre tiennent sur la largeur, pas de scroll horizontal.
- Contraste de `--label-color` sur le fond réel ≥ 4,5:1 (outil contraste du navigateur).
- Arbre d'accessibilité : les surtitres apparaissent en casse normale.
- Console sans erreur ; inspecteur sans propriété invalide (la seconde déclaration `content` peut être barrée sur un vieux navigateur, c'est le secours prévu).

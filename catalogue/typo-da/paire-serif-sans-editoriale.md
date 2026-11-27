---
id: paire-serif-sans-editoriale
titre: "Paire serif et sans éditoriale"
axe: typo-da
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, luxe, chaleureux, minimal]
dependances: ["@fontsource-variable/source-serif-4", "@fontsource-variable/public-sans"]
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "aucun mouvement : rien à adapter"
sans_js: "entièrement CSS, rien à adapter"
licence: "Pushup"
source: null
---

# Paire serif et sans éditoriale

## Résultat visé
- Titres dans une serif à contraste marqué (Source Serif 4), texte courant dans une sans neutre et très lisible (Public Sans).
- Lignes de texte de 60 à 75 caractères : on lit sans chercher le début de la ligne suivante.
- Interlignage confortable, paragraphes aérés, titres serrés : allure de magazine.
- Polices servies par le site lui-même, aucun appel à un serveur tiers.

## Quand l'utiliser
- Site qui utilise la police système ou une seule police partout, et qui manque de caractère.
- Blog, portfolio, artisan, restaurant, cabinet : contenus à lire.
- Éviter si la marque impose déjà ses polices (charte) : appliquer seulement la partie mesure et interlignage.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Installer : `npm i @fontsource-variable/source-serif-4 @fontsource-variable/public-sans` (licence SIL OFL 1.1 pour les deux ; Fontsource fournit `font-display: swap`).
2. Avec bundler (Astro, Vite, Vue, Svelte) : importer dans le layout ou `main.js` :
   `import '@fontsource-variable/source-serif-4/opsz.css';` puis `import '@fontsource-variable/public-sans';`
3. Sans bundler (HTML statique) : copier depuis `node_modules/.../files/` les fichiers `source-serif-4-latin-opsz-normal.woff2` et `public-sans-latin-wght-normal.woff2` dans `/fonts/`, puis déclarer :

```css
@font-face {
  font-family: "Source Serif 4 Variable";
  src: url("/fonts/source-serif-4-latin-opsz-normal.woff2") format("woff2");
  font-weight: 200 900; font-style: normal; font-display: swap;
}
@font-face {
  font-family: "Public Sans Variable";
  src: url("/fonts/public-sans-latin-wght-normal.woff2") format("woff2");
  font-weight: 100 900; font-style: normal; font-display: swap;
}
```

4. Précharger uniquement la police du texte courant, dans le `<head>` :
   `<link rel="preload" href="/fonts/public-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`
5. Ajouter les règles de composition dans la feuille globale :

```css
:root {
  --font-display: "Source Serif 4 Variable", Georgia, "Times New Roman", serif;
  --font-text: "Public Sans Variable", system-ui, -apple-system, "Segoe UI", sans-serif;
  --measure: 66ch;
}
body {
  font-family: var(--font-text);
  line-height: 1.6;
  font-kerning: normal;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3 {
  font-family: var(--font-display);
  font-optical-sizing: auto;   /* l'axe opsz affine les grands titres */
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
}
.prose { max-inline-size: var(--measure); margin-inline: auto; }
.prose p + p { margin-block-start: 1em; }
.prose :is(h2, h3) { margin-block: 2em 0.6em; }
.prose { hyphens: auto; text-wrap: pretty; }  /* nécessite <html lang="fr"> */
```

6. Envelopper les zones de lecture (articles, À propos) dans `.prose`. Ne pas l'appliquer aux grilles et cartes.

### React
- Next.js : importer les deux paquets dans `app/layout.tsx` (`import '@fontsource-variable/public-sans';`), règles CSS dans `app/globals.css`. Alternative : `next/font/local` pointant vers les woff2 copiés dans `app/fonts/`, puis exposer `variable: '--font-text'`.
- Ne pas utiliser de `<link>` vers fonts.googleapis.com (transfert d'IP vers Google, RGPD).
- Vite/CRA : importer dans `main.tsx`. Aucun composant client nécessaire.

## Pièges
- Charger seulement les sous-ensembles utiles (latin) ; les imports Fontsource par défaut ajoutent latin-ext et vietnamien via `unicode-range`, ce qui reste léger car téléchargé à la demande.
- Le passage police de secours → police finale décale le texte (CLS) : choisir des secours proches (Georgia, system-ui) et vérifier le décalage dans Lighthouse.
- Deux familles maximum : pas de troisième police « pour les boutons ».
- `hyphens: auto` sans `lang="fr"` sur `<html>` ne coupe rien, ou coupe selon l'anglais.
- Les graisses très fines (< 300) en texte courant ratent le contraste perçu : rester entre 400 et 500 pour le corps.

## Vérification
- Onglet Réseau : seules des requêtes vers le domaine du site pour les `.woff2`, aucune vers Google.
- Inspecteur → « Polices rendues » : Source Serif 4 sur les titres, Public Sans sur les paragraphes.
- Mobile 390 px et desktop 1440 px : compter une ligne de paragraphe, entre 45 (mobile) et 75 caractères (desktop).
- Lighthouse : CLS < 0,1 sur une page article.
- Contraste texte/fond ≥ 4,5:1 avec la graisse retenue.

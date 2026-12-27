# Variantes `?variant=` : mise en œuvre

But : montrer trois directions artistiques sur le **vrai** site, en changeant seulement un paramètre d'URL, puis garder la direction choisie sans laisser de trace du mécanisme.

## Principe

- Sans paramètre, le site s'affiche **tel qu'avant** : c'est la référence « avant ».
- `?variant=a`, `?variant=b`, `?variant=c` posent `data-pushup-variant` sur `<html>`. Le choix suit la navigation dans l'onglet (sessionStorage).
- Chaque variante tient dans un fichier CSS dont toutes les règles sont préfixées par `:root[data-pushup-variant="x"]`. Le contenu et le balisage ne changent pas.
- Un petit sélecteur flottant (Original / A / B / C) apparaît seulement quand un paramètre est présent.
- Tout code ajouté est encadré par des marqueurs, pour un nettoyage mécanique :
  - HTML : `<!-- pushup:variantes:debut -->` … `<!-- pushup:variantes:fin -->`
  - CSS et JS : `/* pushup:variantes:debut */` … `/* pushup:variantes:fin */`

## Script de tête (à placer au plus tôt dans `<head>`, avant les styles)

```html
<!-- pushup:variantes:debut -->
<script>
(function () {
  var k = 'pushup-variant', p = new URLSearchParams(location.search).get('variant');
  if (p === 'original') { sessionStorage.removeItem(k); return; }
  var v = p || sessionStorage.getItem(k);
  if (!/^[abc]$/.test(v || '')) return;
  sessionStorage.setItem(k, v);
  document.documentElement.setAttribute('data-pushup-variant', v);
  addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.setAttribute('data-pushup-switcher', '');
    bar.style.cssText = 'position:fixed;z-index:2147483647;bottom:16px;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:6px;border-radius:999px;background:#111;box-shadow:0 4px 20px rgba(0,0,0,.35);font:600 13px/1 system-ui,sans-serif';
    ['original', 'a', 'b', 'c'].forEach(function (x) {
      var a = document.createElement('a');
      var u = new URL(location.href); u.searchParams.set('variant', x);
      a.href = u.toString(); a.textContent = x === 'original' ? 'Original' : x.toUpperCase();
      a.style.cssText = 'padding:8px 12px;border-radius:999px;text-decoration:none;color:' + (x === v ? '#111' : '#fff') + ';background:' + (x === v ? '#fff' : 'transparent');
      bar.appendChild(a);
    });
    document.body.appendChild(bar);
  });
})();
</script>
<link rel="stylesheet" href="/pushup-variantes/variante-a.css">
<link rel="stylesheet" href="/pushup-variantes/variante-b.css">
<link rel="stylesheet" href="/pushup-variantes/variante-c.css">
<!-- pushup:variantes:fin -->
```

Adapter les chemins des feuilles au dossier public de la stack (tableau ci-dessous).

## Où le placer selon la famille

| Famille | Script de tête | Fichiers CSS |
|---|---|---|
| HTML pur | `<head>` de **chaque** page HTML du périmètre | `pushup-variantes/` à la racine du site |
| Vite (React, Vue, Svelte) | `index.html` | `public/pushup-variantes/` |
| Next.js (App Router) | `app/layout.tsx` : `<script dangerouslySetInnerHTML={{ __html: … }} />` en premier dans `<head>` ; `suppressHydrationWarning` sur `<html>` | `public/pushup-variantes/` |
| Next.js (Pages Router) | `pages/_document.tsx`, dans `<Head>` | `public/pushup-variantes/` |
| Astro | layout principal, `<script is:inline>` dans `<head>` | `public/pushup-variantes/` |
| Nuxt | `app.vue` via `useHead({ script: [{ innerHTML: …, tagPosition: 'head' }] })` | `public/pushup-variantes/` |
| SvelteKit | `src/app.html`, dans `<head>` | `static/pushup-variantes/` |

## Contenu d'une feuille de variante

```css
/* pushup:variantes:debut */
/* Variante A « Nom court » : adjectifs */
@font-face { font-family: "…"; src: url("/pushup-variantes/fonts/….woff2") format("woff2"); font-display: swap; }
:root[data-pushup-variant="a"] {
  --pushup-bg: #…; --pushup-fg: #…; --pushup-accent: #…;
  --pushup-font-display: "…", serif; --pushup-font-text: "…", sans-serif;
}
:root[data-pushup-variant="a"] body { background: var(--pushup-bg); color: var(--pushup-fg); font-family: var(--pushup-font-text); }
:root[data-pushup-variant="a"] h1, :root[data-pushup-variant="a"] h2 { font-family: var(--pushup-font-display); }
/* pushup:variantes:fin */
```

Si le site a déjà des variables CSS (tokens), redéfinir **ces** variables dans le bloc de la variante plutôt que d'en créer de nouvelles.

## Titres longs et mobile

- Un mot long (« méditerranéenne », « professionnalisme ») en très grand corps déborde en mobile 390 px. Taille minimale du `h1` calculée pour que le mot le plus long tienne : `clamp(2rem, 5.4vw + 0.5rem, …)` en point de départ, puis vérification.
- `text-wrap: balance` sur les titres ; `hyphens: auto` **seulement en mobile** (`@media (max-width: 480px)`), avec `lang="fr"` sur `<html>` : en desktop, la césure coupe des mots qui tiendraient sur la ligne.
- `capture.mjs` renvoie `debordements` : la liste doit être vide pour chaque variante avant de la montrer.

## Polices

- Polices libres uniquement (licence OFL ou équivalente), auto-hébergées en `woff2` dans `pushup-variantes/fonts/`. Source conseillée : Fontsource (paquet npm ou fichiers). Pas de lien vers Google Fonts : l'appel au CDN transmet l'adresse IP des visiteurs (RGPD).
- Deux familles au plus par variante, trois graisses au plus.

## Nettoyage après le choix

Sur la branche de passe, avant la validation finale :

1. Garder la feuille retenue et la renommer `pushup-direction.css`, dans le dossier de styles du projet ou dans le dossier public. Déplacer ses polices hors de `pushup-variantes/` (par exemple `css/fonts/`) et corriger leurs `url()` : tout chemin contenant `pushup-variantes` est signalé comme reste par `check-guardrails.mjs`.
2. Remplacer partout `:root[data-pushup-variant="x"]` par `:root` dans cette feuille. Retirer ses marqueurs `pushup:variantes`.
3. Supprimer avec `git rm` les deux autres feuilles et les polices qu'elles seules utilisaient.
4. Supprimer chaque bloc entre marqueurs `pushup:variantes:debut` et `pushup:variantes:fin` (script et liens), et ajouter à la place un lien normal vers `pushup-direction.css` (ou un import dans la feuille globale).
5. Vérifier qu'il ne reste aucune occurrence : `git grep -n "pushup-variant\|pushup:variantes"` ne doit rien renvoyer.
6. Commit `pushup: direction <x> retenue` avec `commit.mjs`, puis nouvelle preview **sans paramètre** : le site doit montrer la direction retenue.

---
id: transitions-de-page
titre: "Transitions entre pages (View Transitions)"
axe: scroll-motion
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [minimal, editorial, luxe, futuriste]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "navigation instantanée, sans transition"
sans_js: "MPA : entièrement CSS ; sans support, navigation normale"
licence: "Pushup"
source: null
---

# Transitions entre pages (View Transitions)

## Résultat visé
- En cliquant un lien interne, l'ancienne page s'efface en glissant légèrement, la nouvelle apparaît en fondu.
- Une image commune (miniature d'un projet → grande image de la page projet) se transforme d'une page à l'autre.
- Le header reste stable pendant la transition, sans clignotement.
- Navigateur sans support ou mouvement réduit : navigation classique, immédiate.

## Quand l'utiliser
- Sites multi-pages (HTML, Astro, WordPress, Hugo) qui « clignotent » en blanc entre deux pages.
- Grilles de projets ou de produits qui ouvrent une page détail.
- Éviter sur des pages lourdes à charger (plus de 2 s) : la transition attend le rendu de la nouvelle page et allonge la sensation d'attente.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
**Site multi-pages (MPA : HTML, Astro sans routeur client, WordPress)**
1. Coller ce CSS dans la feuille globale chargée par **toutes** les pages (même origine obligatoire).
2. Pour une image partagée : même `view-transition-name` sur la miniature et sur l'image de la page détail, unique sur chaque page.

```css
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}

::view-transition-old(root) { animation: 260ms ease-in both pushup-page-out; }
::view-transition-new(root) { animation: 360ms ease-out both pushup-page-in; }

@keyframes pushup-page-out { to   { opacity: 0; transform: translateY(-12px); } }
@keyframes pushup-page-in  { from { opacity: 0; transform: translateY(12px); } }

/* header stable : il a sa propre capture, sans animation */
.site-header { view-transition-name: site-header; }
::view-transition-group(site-header) { animation: none; }
```

```html
<!-- page liste -->
<img src="/img/loft.jpg" alt="Loft" style="view-transition-name: projet-loft" />
<!-- page /projets/loft -->
<img src="/img/loft-grand.jpg" alt="Loft" style="view-transition-name: projet-loft" />
```

**Application à navigation client (SPA : Vue Router, SvelteKit, routeur maison)**
1. Envelopper la mise à jour du DOM dans `document.startViewTransition`, avec repli.

```js
export function withViewTransition(update) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduce) return update();
  return document.startViewTransition(update).finished;
}
// Vue Router (nextTick importé de "vue") :
//   router.beforeResolve(() => new Promise((resolve) =>
//     withViewTransition(async () => { resolve(); await nextTick(); })));
// SvelteKit :  onNavigate((nav) => new Promise((resolve) =>
//   withViewTransition(async () => { resolve(); await nav.complete; })));
```

Le CSS `::view-transition-old/new` ci-dessus s'applique aussi en SPA (sans la règle `@view-transition`).

### React
- React Router v7 : ajouter la prop `viewTransition` sur `<Link>` / `<NavLink>` ; le CSS `::view-transition-*` fait le reste.
- Next.js App Router : les navigations client ne déclenchent pas `@view-transition`. Option officielle : `experimental.viewTransition: true` dans `next.config` + `<ViewTransition>` importé de `react` ; la doc Next (v16.2) la marque encore expérimentale et déconseillée en production : la proposer à l'utilisateur, ne pas l'imposer.
- SPA React maison : `document.startViewTransition(() => flushSync(() => setPage(next)))` (`flushSync` de `react-dom`) dans un handler client.
- Aucun code serveur : le CSS va dans `app/globals.css`.

## Pièges
- Deux éléments visibles avec le même `view-transition-name` sur une page : la transition est annulée (erreur console). Noms uniques, générés depuis l'identifiant du projet.
- La règle `@view-transition` doit être présente sur la page de départ ET la page d'arrivée.
- Transitions cross-origin (autre domaine, sous-domaine) : non supportées, navigation normale.
- Garder des durées courtes (200 à 400 ms) : au-delà, le site paraît lent.
- Ne pas animer `width`/`height` dans les keyframes : laisser le navigateur interpoler le groupe, n'ajouter qu'opacité et transform.

## Vérification
- Chrome/Edge 126+ ou Safari 18.2+ : cliquer un lien interne, fondu visible, aucun flash blanc.
- Image partagée : la miniature se transforme en grande image ; aucune erreur « duplicate view-transition-name ».
- Mouvement réduit activé : navigation instantanée.
- Firefox : vérifier que la navigation reste correcte (support cross-document partiel selon la version).
- Mobile 390 px : bouton retour du navigateur fonctionnel, pas de page figée.

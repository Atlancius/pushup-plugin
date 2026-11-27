# Famille Astro

- **Styles globaux** : feuille importée dans le layout principal (`src/layouts/*.astro`) ou `<style is:global>` ; un `<style>` simple est scopé au composant.
- **Polices** : `public/fonts/` et `@font-face` dans la feuille Pushup ; URL absolues (`/fonts/…`).
- **Scripts** : `<script>` dans un composant `.astro` est groupé et chargé une fois (module) : y placer GSAP importé depuis npm. `<script is:inline>` seulement pour le script de tête des variantes.
- **Îlots** : un composant React, Vue ou Svelte existant se monte avec `client:visible` (ou `client:idle`) : c'est déjà un montage différé, idéal pour la 3D.
- **Transitions de page** : si le site utilise `<ClientRouter />` (View Transitions d'Astro), réinitialiser les effets sur `astro:page-load`.
- **Monter après le premier rendu** : `client:idle` pour un îlot, sinon `requestIdleCallback` dans le script.

# Famille Vue (Nuxt, Vue + Vite)

- **Styles globaux** : Nuxt `assets/css/main.css` déclaré dans `nuxt.config` (`css: [...]`) ; Vue + Vite : feuille importée dans `src/main.js`. Pushup ajoute `pushup-direction.css` à la suite.
- **Polices** : fichiers dans `public/fonts/` (ou paquet Fontsource) et `@font-face` dans la feuille Pushup.
- **Effets DOM** : dans `onMounted` du composant concerné ; nettoyage dans `onBeforeUnmount` (`ctx.revert()` pour GSAP, `dispose()` pour Three.js).
- **Client seulement (Nuxt)** : composant suffixé `.client.vue` ou enveloppé dans `<ClientOnly>` ; plugins GSAP enregistrés dans un plugin Nuxt `*.client.ts`.
- **Monter après le premier rendu** : `onMounted(() => requestIdleCallback(mount))`.
- **Script de tête (variantes)** : `app.vue` via `useHead({ script: [{ innerHTML: …, tagPosition: 'head' }] })` ; Vue + Vite : `index.html`.

# Famille Svelte (SvelteKit, Svelte + Vite)

- **Styles globaux** : SvelteKit, feuille importée dans `src/routes/+layout.svelte` (ou `src/app.css`) ; les styles d'un composant sont scopés, donc les règles globales de Pushup vont dans la feuille globale ou dans `:global(...)`.
- **Polices** : `static/fonts/` et `@font-face` dans la feuille Pushup.
- **Effets DOM** : `onMount` (exécuté seulement côté client), nettoyage par la fonction retournée par `onMount` ; une action Svelte (`use:reveal`) convient aux effets par élément.
- **Client seulement** : import dynamique dans `onMount` (`const { gsap } = await import('gsap')`), jamais au niveau du module pour Three.js.
- **Monter après le premier rendu** : `onMount(() => requestIdleCallback(mount))`.
- **Script de tête (variantes)** : `src/app.html`, dans `<head>`.

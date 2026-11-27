# Famille React (Next.js, Vite, Remix, TanStack Start, Gatsby)

- **Styles globaux** : Next.js App Router `app/globals.css` importé dans `app/layout.tsx` ; Pages Router `styles/globals.css` importé dans `pages/_app.tsx` ; Vite `src/index.css` ou la feuille importée par `src/main.jsx`. Pushup ajoute sa feuille (`pushup-direction.css`) à côté et l'importe juste après.
- **Polices** : `next/font/local` (Next.js) ou paquet Fontsource importé dans le point d'entrée ; jamais de lien Google Fonts.
- **Composant client** : tout effet qui touche au DOM ou à `window` vit dans un composant `'use client'` (Next.js App Router).
- **GSAP** : `@gsap/react` et `useGSAP(() => { … }, { scope: ref })` ; `gsap.registerPlugin(useGSAP, ScrollTrigger)` une fois dans un module partagé ; `gsap.matchMedia()` pour le mouvement réduit.
- **Chargement côté client seulement** : `next/dynamic(() => import('./Scene'), { ssr: false })` pour Three.js / React Three Fiber ; dans Vite, `lazy(() => import('./Scene'))` + `Suspense`.
- **Monter après le premier rendu** : `useEffect` + `requestIdleCallback`, ou montage conditionné à un état passé à `true` après le premier effet.
- **Script de tête (variantes)** : `app/layout.tsx` avec `<script dangerouslySetInnerHTML>` en premier dans `<head>` et `suppressHydrationWarning` sur `<html>` ; Vite : `index.html`.
- **Ne jamais** ajouter React à un site qui n'en a pas : une recette d'origine React se reproduit en JS natif dans les autres familles.

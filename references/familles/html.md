# Famille HTML pur

Site statique : fichiers `.html`, `.css`, `.js` servis tels quels, sans bundler.

- **Styles globaux** : la feuille liée dans le `<head>` de chaque page (souvent `css/style.css`). Pushup ajoute ses règles dans une feuille dédiée (`css/pushup-direction.css`) liée **après** la feuille d'origine, sur chaque page du périmètre.
- **Polices** : fichiers `woff2` dans `css/fonts/`, `@font-face` dans la feuille Pushup, URL relatives à la feuille.
- **Dépendances JS** (GSAP, Three.js) : pas de npm dans le site. Copier les fichiers de distribution de la version exacte (`gsap.min.js`, `ScrollTrigger.min.js`…) dans `js/`, les charger avec `<script src="js/…" defer>` avant le script de l'effet, et utiliser les globales (`gsap`, `ScrollTrigger`). Les fichiers `*.min.js` sont ignorés par `check-guardrails.mjs`.
- **Code de l'effet** : un fichier par effet dans `js/` (`js/reveal-lines.js`), chargé en `defer`, enveloppé dans une IIFE ou un `addEventListener('DOMContentLoaded', …)`.
- **Monter après le premier rendu** : `addEventListener('load', () => requestIdleCallback ? requestIdleCallback(mount) : setTimeout(mount, 1000))`.
- **Plusieurs pages** : chaque page du périmètre reçoit les mêmes `<link>` et `<script>` ; vérifier qu'aucune page n'est oubliée (`detect-stack.mjs` liste les pages).
- **Fins de ligne** : un fichier ouvert par Git sous Windows peut être en CRLF ; une recherche-remplacement doit accepter `\r?\n`.

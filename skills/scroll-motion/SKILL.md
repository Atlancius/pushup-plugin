---
name: scroll-motion
description: Passe mouvement et narration au scroll de Pushup — apparitions, parallaxe, textes révélés, sections épinglées, défilement horizontal, transitions de page, scroll fluide — sur sa propre branche, avec garde-fous et validation visuelle. Chargé par le skill pushup, pas en direct.
user-invocable: false
---

# Pushup — passe scroll et mouvement

Suis `${CLAUDE_PLUGIN_ROOT}/references/passe.md` avec l'axe `scroll-motion`. Ce qui suit précise l'axe.

Repères pour la procédure :

- `<plugin>` = `${CLAUDE_PLUGIN_ROOT}`
- `<catalogue_dir>` = `${user_config.catalogue_dir}`
- `<axe>` = `scroll-motion`

## Le scroll doit raconter

Avant de choisir des effets, écris en trois lignes l'histoire que le scroll raconte sur la page d'accueil, par exemple : « on entre par une image plein écran qui se dévoile ; la promesse arrive ligne par ligne ; les trois offres défilent à l'horizontale ». Les options proposées servent cette histoire. Un effet qui ne sert rien est retiré.

## Choix de l'outil

1. **CSS d'abord** : apparitions, barre de progression, parallaxe douce avec `animation-timeline` sous `@supports`. Zéro JS, aucun risque.
2. **GSAP + ScrollTrigger** : pin, scrub, séquences, texte découpé. Une seule séquence orchestrée par page.
3. **Lenis** seulement si la personne a choisi « spectaculaire », desktop uniquement, et toujours relié à ScrollTrigger.
4. **View Transitions** pour les transitions entre pages : amélioration progressive, la navigation normale reste le repli.

Dosage selon le niveau :

- **subtil** : CSS seul ;
- **affirmé** : une scène GSAP forte (hero ou section clé) et des apparitions CSS ailleurs ;
- **spectaculaire** : deux ou trois scènes au plus, reliées par la narration.

## Pièges propres à l'axe

- Contenu caché qui ne réapparaît jamais si le JS échoue : l'état caché ne doit exister que lorsque l'animation tourne (`gsap.from` après montage, ou CSS sous `@supports` + `no-preference`).
- Pin et défilement horizontal sur mobile : remplacés par la mise en page empilée native sous 768 px.
- Images et polices qui chargent après l'initialisation : `ScrollTrigger.refresh()` une fois tout chargé.
- Deux bibliothèques ou CSS + GSAP sur la même propriété : un seul pilote par propriété.
- Couleurs animées par GSAP en HEX, RGB ou HSL, jamais en `oklch`.
- Next.js et frameworks à rendu serveur : composant client, `useGSAP` avec `scope`, import dynamique des plugins côté client.

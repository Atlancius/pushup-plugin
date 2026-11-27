---
id: 21st-designali-in-shiny-button
titre: "bouton Shiny Button (Ali Imam)"
axe: micro
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [futuriste, technique, luxe]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@designali-in/components/shiny-button"
---

# bouton Shiny Button (Ali Imam)

> Recette importée du catalogue de Jeff Martini, d'après Ali Imam (https://21st.dev/@designali-in/components/shiny-button). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Grand bouton en pilule, fond noir, texte blanc en Inter 500 à 18 px.
- Un éclat bleu et blanc court en permanence le long de la bordure d'1 px, en tour complet toutes les 3 s.
- Au survol ou au focus clavier : l'éclat s'élargit, se décale et vire au bleu lavande ; une trame de points fins apparaît par secteurs ; un reflet bleu tourne à l'intérieur ; un halo bleu monte du bas et respire.
- À l'appui, le bouton descend d'1 px.

## Quand l'utiliser

- Bouton pilule noir dont la bordure est un conic-gradient tournant grâce à des propriétés CSS typées (@property), avec trame de points masquée, reflet interne qui pivote et halo qui respire au survol.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Aucune dépendance npm ; styles écrits dans une balise `<style jsx>` (styled-jsx).
- Fichier : `src/components/ui/shiny-button.tsx`, `"use client"`.
- Export : `ShinyButton`. Props : `children`, `onClick`, `className` (chaîne vide par défaut). Aucune autre prop transmise.
- Variables : `--shiny-cta-bg` `#000000`, `--shiny-cta-bg-subtle` `#1a1818`, `--shiny-cta-fg` `#ffffff`, `--shiny-cta-highlight` `blue`, `--shiny-cta-highlight-subtle` `#8484ff`, `--duration` `3s`, `--shadow-size` `2px`.
- Transition : `800ms cubic-bezier(0.25, 1, 0.5, 1)`.
- Rembourrage `1.25rem 2.5rem`, rayon `360px`.
- Propriétés enregistrées via `@property` : `--gradient-angle` (angle, 0deg), `--gradient-angle-offset` (angle, 0deg), `--gradient-percent` (pourcentage, 5 %), `--gradient-shine` (couleur, blanc).
- Police Inter chargée par un `@import` Google Fonts dans le style.

### Mécanique

1. Bordure transparente d'1 px et double fond : un aplat noir limité à `padding-box`, puis un `conic-gradient` sur `border-box` qui ne se voit que dans la bordure.
2. Le dégradé conique part de l'angle courant moins le décalage, et place transparent, bleu, couleur d'éclat, bleu, transparent à des multiples de `--gradient-percent`.
3. Une animation linéaire infinie fait passer `--gradient-angle` de 0 à 360deg ; comme la propriété est typée, le navigateur interpole l'angle.
4. Pseudo-élément avant : trame de points en `radial-gradient` répété (pas de 4 px), masquée par un dégradé conique qui suit l'angle plus 45deg, opacité 0,4.
5. Pseudo-élément après : carré pleine largeur avec un dégradé linéaire bleu en biais, masque radial ouvert en bas, opacité 0,6, qui pivote (`rotate` 360deg).
6. Pseudo-élément du `span` : ombre interne bleue en bas, opacité 0 au repos, 1 au survol, pulsation d'échelle 1 à 1,2 sur 4,5 s.
7. Chaque élément a deux animations empilées : la principale qui tourne toujours, une seconde inversée plus lente en pause, relancée au survol ; `animation-composition: add` additionne leurs effets.
8. Survol et focus modifient les propriétés typées, qui transitent sur 800 ms grâce à `transition-property` listant ces variables.

### Interaction et accessibilité

- Survol et `focus-visible` traités de façon identique : bon point pour le clavier.
- `outline-offset: 4px` conserve le contour natif décalé.
- Manque : aucune règle `prefers-reduced-motion` alors que trois animations tournent sans fin.
- Manque : pas de `type`, de `disabled`, d'`aria-*` ni de ref transmis.
- Contraste blanc sur noir correct ; le bleu pur `blue` sur noir est peu lisible mais décoratif.

### Reconstruire avec un agent

1. Écrire la feuille dans un module CSS ou dans la CSS globale avec une classe préfixée, pas dans `style jsx`.
2. Enregistrer les quatre propriétés `@property`, poser le double fond padding-box et border-box, animer l'angle.
3. Ajouter les trois couches décoratives (points masqués, reflet tournant, halo) en pseudo-éléments.
4. Envelopper les animations dans `@media (prefers-reduced-motion: no-preference)`.
5. Exposer toutes les props du bouton natif ; servir Inter depuis le projet.
6. Critères de fin : éclat qui tourne en 3 s en Chrome, Safari et Firefox récents ; repli statique propre sans `@property` ; aucune animation en mouvement réduit ; aucune requête réseau vers Google Fonts.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Licence non déclarée : s'inspirer de la mécanique, ne pas réutiliser le code tel quel sans accord de l'auteur.
- Provenance : la description publiée parle de préserver la fonctionnalité « originale », ce qui suggère un portage d'un effet CSS d'un autre auteur, non crédité.
- `style jsx` exige styled-jsx (Next.js) ; ailleurs React avertit sur l'attribut et la CSS devient globale non isolée.
- `@import` de police à l'intérieur d'un composant : requête externe à chaque montage et transfert d'IP vers Google (RGPD).
- `@property` et `animation-composition` exigent des navigateurs récents ; sans eux, la bordure reste figée.
- Sélecteurs `.shiny-cta span` : tout `span` imbriqué dans les enfants reçoit aussi le halo.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

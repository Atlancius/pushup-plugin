# Garde-fous Pushup (portes bloquantes)

Une passe ne fusionne pas tant qu'un garde-fou bloquant échoue. Chaque point indique comment le vérifier.

1. **Contenu visible sans animation.** Jamais d'`opacity: 0` (ni `visibility: hidden`, ni transformation hors écran) dans l'état initial d'un contenu, sauf sous `@supports (animation-timeline: view())` combiné à `@media (prefers-reduced-motion: no-preference)`, ou via une classe ajoutée par JS après le montage.
   *Vérifier* : chercher `opacity: 0` et `opacity:0` dans les styles ajoutés ; capture avec JS désactivé si possible.
2. **Mouvement réduit.** Sous `prefers-reduced-motion: reduce`, chaque effet affiche son état final, sans transition (CSS `@media` ou `gsap.matchMedia()`).
   *Vérifier* : `capture.mjs shoot --reduit` ; tout le contenu est lisible.
3. **Propriétés animées.** Seulement `transform`, `opacity`, `filter`. Interdits : `transition: all`, animation de `width`, `height`, `top`, `left`, `margin`, `padding`, et CSS et GSAP sur la même propriété.
   *Vérifier* : relire les règles et timelines ajoutées.
4. **Smooth-scroll.** Lenis seulement sur desktop, coupé sous 768 px et en mouvement réduit, toujours relié à ScrollTrigger (`lenis.on('scroll', ScrollTrigger.update)` et `gsap.ticker`).
   *Vérifier* : code d'initialisation ; capture mobile.
5. **Effets lourds** (canvas, WebGL, shaders, Three.js). Garde : largeur ≥ 768 px, pointeur fin, pas de mouvement réduit ; fallback statique rendu d'abord ; montage différé après le premier rendu.
   *Vérifier* : capture mobile = fallback ; aucune erreur console.
6. **Texte découpé** (lettres, mots). Copie lisible `sr-only` du texte entier, plus version découpée `aria-hidden="true"`.
   *Vérifier* : lecture du balisage.
7. **Budget.** JS ajouté et LCP mobile sous le budget fixé en phase intentions (défaut : 150 ko gzip ajoutés, LCP mobile ≤ 2,5 s).
   *Vérifier* : taille des dépendances ajoutées ; mesure en preview quand les captures sont disponibles.
8. **Accessibilité.** Contraste AA, focus visible, cibles tactiles ≥ 44 px, un curseur personnalisé n'est jamais le seul indicateur.
   *Vérifier* : relecture et captures.
9. **Une seule séquence orchestrée par page.** Pas deux intros animées concurrentes.
   *Vérifier* : relecture des timelines.

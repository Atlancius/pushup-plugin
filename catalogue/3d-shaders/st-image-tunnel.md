---
id: st-image-tunnel
titre: "Image Tunnel"
axe: 3d-shaders
niveau: affirme
familles: [html, react, vue, svelte, astro]
ambiances: [cinematique, futuriste, ludique]
dependances: []
poids_js_kb: 4
cout_mobile: moyen
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide"
source: "https://www.scrolltide.co/components"
---

# Image Tunnel

> Recette importée du catalogue de Jeff Martini, d'après Scrolltide (https://www.scrolltide.co/components). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- La boîte du composant est la section d'un couloir 3D réel qui s'enfonce au loin.
- Images accrochées sur les quatre parois :
  - sur les côtés, des panneaux plutôt verticaux à hauteurs variées ;
  - au sol et au plafond, des panneaux plus larges posés à plat.
- Une armature fine dessine les arêtes longitudinales et des anneaux réguliers.
- La caméra avance sans fin. Les panneaux s'effacent vers le fond.
- Le couloir pivote légèrement vers le pointeur.
- Un clic arrête ou relance. Un appui maintenu fait foncer.
- Un titre en serif (Instrument Serif) et une ligne de texte au centre.
- Démo : onze images abstraites néon sur noir, titre « Keep walking », preset `night`.

## Quand l'utiliser

- Un couloir sans fin d'images sur les quatre parois, parcouru par une caméra qui avance, avec une fine armature filaire, un léger parallaxe vers le pointeur, un clic pour stopper et un appui long pour accélérer. Vraie 3D CSS (perspective, preserve-3d) en unités cqw, une boucle requestAnimationFrame, disposition par hash déterministe ; React seul en dépendance, pas de WebGL.
- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.

## Mise en œuvre

### Stack et API

- Vite 6 + React 19 en JSX, aucune autre dépendance. Transforms 3D CSS, unités `cqw`. Polices Inter et Instrument Serif.
- Items : URL ou objets `{src}`.
- Props :
  - `preset` (`night`), `theme`, `label` (« Image tunnel »), `title`, `subtitle`.
  - Couloir, en largeurs : `aspect` 1.556, `depth` 3.57, `perspective` 1.286, `density` 1, `fadeLength` 1.
  - Armature : `grid` true, `ringSpacing` 0.179, `lineWidth` 1 px.
  - Mouvement : `speed` 0.686 largeur/s, `parallaxX` 3.5°, `parallaxY` 2.5°, `clickToPause` true, `boost` 4, `pauseOnHover` false.
- Presets (fond / armature / panneau) :
  - `night` #000000 / blanc à 10 % / #050505.
  - `gallery` #f3f1ec / brun à 12 % / #e4e0d8.
  - `signal` #05060f / bleu à 22 % / #0b0e1e.
  - `ember` #0e0604 / orange à 16 % / #1a0c07.
- Le fond sert aussi de paroi du fond : le couloir finit dans la teinte qui l'éclaire.

### Mécanique

1. Tout est exprimé en largeurs du composant. H = 1 / aspect est sa hauteur en largeurs.
2. Hash déterministe : partie fractionnaire d'un sinus de (index × constante + sel × constante). Même couloir à chaque rendu et sur chaque machine.
3. Accrochage, paroi par paroi, avec une part de densité : gauche 1, droite 1, plafond 0,45, sol 0,7.
4. Départ à un z légèrement négatif tiré du hash. On marche vers −depth : déposer un panneau, puis avancer de sa longueur plus un écart.
5. Écart = interpolation 0,06–0,16 / (part × densité).
6. Dimensions sur les côtés : longueur 0,1–0,27, largeur 0,1–0,25. Au sol et au plafond : longueur 0,1–0,3, largeur 0,19–0,45.
7. Décalage transversal aléatoire dans la place restante (demi-paroi − demi-panneau − 0,02).
8. Orientation par paroi : rotation Y de +90° à gauche, −90° à droite, rotation X de −90° au plafond, +90° au sol.
9. Vue : un enfant porte `perspective` en cqw. Sur la racine, les cqw se résoudraient contre le parent.
10. La scène interne est en `preserve-3d`. Un fond est placé à −depth × 1,002.
11. Chaque enfant 3D est ancré à 50 %/50 % et centré par marges négatives, pas par translate : la rotation de paroi pivote ainsi sur son milieu.
12. Panneau : largeur et hauteur en cqw selon la paroi (côtés : longueur × largeur ; sol et plafond : l'inverse).
13. L'image est choisie par (k × 7 + i) modulo le nombre d'items.
14. Position par frame, avec L = depth + 0,2 : z = repli de (z0 + parcours + depth) sur L, moins depth. Passé l'entrée, le panneau réapparaît au fond, où il est déjà effacé.
15. x = ±0,5 sur les côtés, sinon le décalage. y = ±H/2 au plafond et au sol, sinon le décalage.
16. Fondu = clamp((z + depth) / fadeLength, 0, 1). Masqué sous 0,002.
17. Anneaux : un cadre bordé plein écran tous les `ringSpacing`, déplacé en Z par le même repli et le même fondu.
18. Arêtes : des barres longues de `depth`, centrées à mi-profondeur.
    - Huit sur les côtés, aux hauteurs −1, −0,34, 0,34 et 1 × H/2.
    - Quatre au sol et au plafond, à ±0,25 de largeur.
    - Chacune est tournée pour courir le long du couloir.
19. Vitesse : cible 0 (mouvement réduit, pause, ou survol avec `pauseOnHover`), `boost` (appui maintenu) ou 1. Lissage exponentiel au taux 3 en boost, 5 sinon. Parcours += speed × taux × dt.
20. Parallaxe : pointeur normalisé entre −1 et 1. La scène tourne vers lui (rotation Y jusqu'à parallaxX, rotation X jusqu'à parallaxY, signe inversé), lissée au taux 4. Retour au centre sans pointeur.
21. On ne repeint que si le parcours a changé ou si l'état est marqué sale.

### Interaction et accessibilité

- Racine `role="region"`, `aria-roledescription` « image tunnel », `aria-label`, focusable si `clickToPause`. Anneau de focus interne.
- Espace ou Entrée basculent la pause.
- Appui : au-delà de 260 ms, c'est un boost. Au relâchement, un appui court et immobile (moins de 6 px) bascule la pause. Un boost relâché annule la pause.
- Sortie du pointeur ou `pointercancel` : on annule l'appui et le boost.
- Vue et texte ignorent le pointeur. Les images ont un `alt` vide : le couloir est décoratif, le sens passe par le titre.
- `prefers-reduced-motion` : couloir immobile, pas de parallaxe.
- Boucle suspendue hors écran par IntersectionObserver.

### Reconstruire avec un agent

1. Écrire le hash et la fonction d'accrochage. Mémoriser les panneaux sur profondeur, hauteur et densité.
2. Écrire le composant : variables CSS en cqw, rendu vue → scène → fond, arêtes, anneaux, panneaux centrés par marges, bloc de texte.
3. Écrire la boucle : lissage de vitesse, parcours replié, parallaxe lissée, peinture des panneaux et anneaux.
4. Ajouter appui court ou long, clavier, survol, IntersectionObserver.
5. CSS : perspective sur l'enfant de vue, preserve-3d, styles des arêtes, anneaux et panneaux, titre serif en clamp sur cqw.
6. Critères de fin :
   - Couloir cohérent sur quatre parois à toutes les largeurs.
   - Mouvement continu sans saut au recyclage.
   - Disposition identique à chaque rechargement.
   - Clic : arrêt en douceur. Appui long : accélération ×4.
   - Léger pivot vers le pointeur.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Utiliser `Math.random()` : le couloir change à chaque montage.
- Centrer les panneaux par translate : la rotation de paroi pivote au mauvais endroit et les panneaux décollent du mur.
- Mettre la perspective sur la racine en cqw : mauvaise résolution des unités.
- Couper la vitesse net au clic : le couloir doit ralentir et accélérer en douceur.
- Armature trop contrastée : elle doit rester un échafaudage discret.
- Démo : la numérotation des images saute le n° 8 (01 à 07, puis 09 à 12). Ce n'est pas une erreur, elles sont bien onze.

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

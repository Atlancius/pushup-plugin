---
id: 21st-iamsatish4564-eclipse-button
titre: "Bouton magnétique Eclipse Button (iamsatish4564)"
axe: micro
niveau: affirme
familles: [react]
ambiances: [ludique, minimal, technique]
dependances: [motion]
poids_js_kb: 35
cout_mobile: moyen
reduced_motion: "à garantir à l'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)"
sans_js: "à garantir à l'implémentation : contenu visible et utilisable sans JS"
licence: "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
source: "https://21st.dev/@iamsatish4564/components/eclipse-button"
---

# Bouton magnétique Eclipse Button (iamsatish4564)

> Recette importée du catalogue de Jeff Martini, d'après iamsatish4564 (https://21st.dev/@iamsatish4564/components/eclipse-button). La source reste à créditer. Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

- Un bouton en pilule, texte en majuscules grasses très espacées.
- Au survol, un disque de 100 px de rayon suit le pointeur à l'intérieur du bouton ; dans ce disque, fond et texte sont inversés (noir devient blanc, blanc devient noir).
- Le disque porte un léger grain (bruit fractal SVG en `mix-blend-overlay`, opacité 20 %).
- Le bouton entier glisse de quelques pixels vers le curseur (effet « aimant »).
- Le contenu s'élargit un peu au survol (espacement des lettres et échelle 1,02).
- Au clic, le bouton se tasse à 95 %.
- État chargement : spinner rotatif à la place de l'icône de gauche, bouton grisé et non cliquable.

## Quand l'utiliser

- Bouton pilule qui suit légèrement le curseur et révèle, sous un disque qui suit la souris, une copie de son contenu aux couleurs inversées ; ressorts Motion et clip-path circulaire animé.
- Éviter de multiplier les effets : un ou deux composants signature par page.

## Mise en œuvre

### Stack et API

- Fichier : `src/components/ui/eclipse-button.tsx`, `'use client'`.
- Dépendances : `motion` (import `motion/react`), `lucide-react` (icône `Loader2`), `cn` depuis `@/lib/utils`.
- Export nommé `EclipseButton`, `forwardRef` vers un `button`.
- Props : `text`, `variant` (`primary` | `outline` | `ghost` | `destructive`, défaut `primary`), `size` (`default` | `sm` | `lg` | `icon`, défaut `default`), `isLoading` (défaut `false`), `leftIcon`, `rightIcon`, plus les attributs natifs du bouton.
- Couleurs par variante (base puis calque) :
  - `primary` : `bg-neutral-950 text-white`, calque `bg-white text-neutral-950`.
  - `outline` : fond transparent, bordure `neutral-200`, calque `bg-neutral-900 text-white`.
  - `ghost` : texte `neutral-600`, calque `bg-neutral-100 text-neutral-900`.
  - `destructive` : `bg-red-600`, calque blanc à texte rouge.
- Tailles : `h-12 px-8 text-sm`, `h-10 px-5 text-xs`, `h-16 px-10 text-base`, carré `h-12 w-12`.
- Classes communes : `rounded-full border font-bold uppercase tracking-widest overflow-hidden isolate`.

### Mécanique

1. Deux valeurs Motion stockent la position du pointeur relative au bouton (via `getBoundingClientRect`).
2. Chacune passe dans un ressort `useSpring` (`stiffness: 250`, `damping: 25`) pour lisser le suivi.
3. Effet aimant : le décalage du bouton vaut `(x - 50) * 0.15` et `(y - 20) * 0.15`, appliqué en `x`/`y` du `motion.button`.
4. Le contenu est rendu deux fois : une couche de base (`z-10`) et un calque absolu (`z-20`, `inset-0`) aux couleurs inversées, `aria-hidden`.
5. Le calque reçoit un `clipPath` dérivé des ressorts : `circle(100px at Xpx Ypx)` pendant le survol, `circle(0px at 50% 50%)` sinon ; même valeur en `WebkitClipPath`.
6. Un filtre SVG caché (`feTurbulence` fractal, `baseFrequency 0.8`, 3 octaves, puis matrice de couleur et fusion `screen`) est appliqué à une div du calque pour le grain.
7. Le contenu anime `letterSpacing` de `0em` à `0.05em` et `scale` à 1,02 en 0,4 s, easing `[0.16, 1, 0.3, 1]`.
8. `whileTap` réduit l'échelle à 0,95.

### Interaction et accessibilité

- Focus clavier visible : anneau `ring-2 ring-neutral-950` avec décalage.
- Le calque dupliqué est masqué aux lecteurs d'écran ; le texte n'est lu qu'une fois.
- Désactivé ou en chargement : curseur interdit, opacité 60 %, suivi souris coupé.
- Aucun équivalent clavier ou tactile de l'effet : sur mobile, seul le tassement au toucher reste.
- Aucun respect de `prefers-reduced-motion` : ressorts et déplacement restent actifs.
- En mode `icon` sans texte, aucun `aria-label` n'est imposé : à fournir par l'appelant.

### Reconstruire avec un agent

1. Créer un bouton `forwardRef` avec variantes et tailles en tables de classes.
2. Suivre la souris en coordonnées locales, lisser par ressort.
3. Dupliquer le contenu dans un calque absolu inversé, masqué par un `clip-path` circulaire centré sur la position lissée.
4. Calculer l'effet aimant depuis le centre réel du bouton (largeur/2, hauteur/2), pas depuis des constantes.
5. Générer un identifiant de filtre unique par instance (`useId`).
6. Désactiver aimant et halo sous `prefers-reduced-motion`.
7. Critères de fin : au repos le bouton est exactement à sa place ; le disque suit le curseur sans saut ; deux boutons sur la page n'interfèrent pas ; Tab montre l'anneau de focus.

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors `@supports` + `prefers-reduced-motion: no-preference`.
- `prefers-reduced-motion: reduce` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement `(min-width: 768px) and (pointer: fine)`, fallback statique rendu d'abord, montage différé.
- N'animer que `transform`, `opacity`, `filter`, `clip-path` ; pas de `transition: all`.
- Respecter `.pushup/direction.md` : palette, polices et interdits remplacent ceux de la source.

## Pièges

- Licence non déclarée : s'inspirer de la mécanique, ne pas réutiliser le code tel quel sans accord de l'auteur.
- Bug de repos : les valeurs souris valent 0 au montage et après la sortie, donc le bouton reste décalé d'environ `-7.5 px` en x et `-3 px` en y ; le centre supposé (50, 20) ne correspond à aucune taille réelle.
- À la sortie, la position revient à (0, 0) : le disque glisse vers le coin haut-gauche pendant qu'il se referme.
- L'identifiant `noiseFilter` est global : plusieurs boutons partagent le même `id` dans le DOM.
- `useTransform` est appelé directement dans l'objet `style` du JSX, et sa fonction lit `isHovered` par fermeture : fragile si React ou Motion mémorise le transformateur.
- Les props sont étalées en `as any` après `type='button'` : un `type="submit"` passe, mais le typage est perdu.
- La description publiée est vide de contenu (une phrase générique) ; l'aperçu publié pointe vers un autre compte que l'auteur affiché.
- Dépend de `cn` à `@/lib/utils` (convention shadcn, non fournie).

## Vérification

- `check-guardrails.mjs` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans `.pushup/rapport/passes.md`.

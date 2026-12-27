---
name: micro
description: Passe micro-interactions de Pushup (boutons, liens, cartes, onglets, curseur, retours d'état), sur sa propre branche, avec garde-fous et validation visuelle. Chargé par le skill pushup, pas en direct.
user-invocable: false
---

# Pushup : passe micro-interactions

Suis `${CLAUDE_PLUGIN_ROOT}/references/passe.md` avec l'axe `micro`.

Repères pour la procédure :

- `<plugin>` = `${CLAUDE_PLUGIN_ROOT}`
- `<catalogue_dir>` = `${user_config.catalogue_dir}`
- `<axe>` = `micro`

## Ce que cette passe améliore

Le site répond quand on le touche. Chaque élément interactif a un retour clair : survol, focus, appui, chargement, succès.

## Où agir, dans l'ordre

1. **Les bases d'abord** (toujours, même au niveau subtil) : états `:hover`, `:focus-visible` et `:active` cohérents sur tous les liens et boutons, transitions de 150 à 250 ms sur `transform`, `opacity` et `color`, cibles tactiles ≥ 44 px.
2. **Un ou deux composants signature** : le bouton d'appel principal, les cartes d'offre, la navigation. Choisis-les dans le catalogue personnel s'il y en a un, sinon ci-dessous.
3. **Effets de pointeur** (curseur, magnétisme, traînées d'images) : seulement au niveau spectaculaire, desktop et pointeur fin, jamais comme seul indicateur.

## Options sans recette

Pushup ne livre aucune recette pour cet axe. Sans catalogue personnel, compose 2 ou 3 options à partir de ces techniques, en t'arrêtant au niveau demandé. Chacune pèse 0 à 1 ko.

| Niveau | Technique | Où | Au doigt, au clavier, en mouvement réduit |
|---|---|---|---|
| subtil | États cohérents : couleur, léger enfoncement à l'appui, contour de focus net | tous les liens et boutons | identique, sans déplacement en mouvement réduit |
| subtil | Soulignement qui se trace (`transform: scaleX` sur un pseudo-élément) | liens de texte et de menu | souligné d'office au focus ; sans transition en mouvement réduit |
| affirmé | Bouton d'appel en deux temps : le libellé glisse, une flèche entre | bouton principal | même effet au focus ; état final fixe en mouvement réduit |
| affirmé | Carte qui se soulève : `translateY` et ombre portée d'un pseudo-élément en `opacity` | cartes d'offre, de projet | toute l'information visible sans survol |
| affirmé | Onglets à repère glissant : un seul repère déplacé en `transform` | onglets, filtres | flèches du clavier, `aria-selected` ; repère posé sans glisser |
| spectaculaire | Halo qui suit le pointeur : deux variables CSS et un dégradé radial | hero, grille de cartes | absent au doigt ; halo fixe et centré |
| spectaculaire | Bouton aimanté : déplacement de 6 px au plus vers le pointeur | un seul bouton par page | absent au doigt et en mouvement réduit |

## Pièges propres à l'axe

- Survol seul : tout ce qui se révèle au survol doit aussi se révéler au focus clavier et être accessible au doigt (ouvert d'office ou au toucher).
- Un composant importé d'une recette React dans un site sans React : reproduis la mécanique en CSS et JS natif, n'ajoute pas React.
- Curseur personnalisé : garde le curseur système, ne le masque pas ; le curseur décoratif suit, il ne remplace pas.
- Pas plus de deux effets signature par page : au-delà, plus rien ne ressort.
- Recettes de la couche B : crédite la source dans `.pushup/rapport/passes.md`.

---
name: typo-da
description: Passe typographie et direction artistique de Pushup — échelle, paires de polices, grille, texture, détails éditoriaux, typo expressive — sur sa propre branche, avec validation visuelle. Chargé par le skill pushup, pas en direct.
user-invocable: false
---

# Pushup — passe typographie et direction artistique

Suis `${CLAUDE_PLUGIN_ROOT}/references/passe.md` avec l'axe `typo-da`. Ce qui suit précise l'axe.

Repères pour la procédure :

- `<plugin>` = `${CLAUDE_PLUGIN_ROOT}`
- `<catalogue_dir>` = `${user_config.catalogue_dir}`
- `<axe>` = `typo-da`

## Ce que cette passe améliore

- **Hiérarchie** : l'œil sait quoi lire en premier. Grand contraste d'échelle entre le titre et le texte.
- **Caractère** : une typographie qui porte l'ambiance au lieu d'une police système.
- **Rythme** : grille, marges, respirations, ruptures volontaires.
- **Matière** : grain, filets, petites capitales, numérotation : les détails qui font « édité ».

## Ordre conseillé

1. Les fondations d'abord (niveau subtil) : échelle fluide, paire de polices, mesure du texte. Sans elles, les effets expressifs tombent à plat.
2. Puis la composition (affirmé) : grille asymétrique, titres géants, étiquettes.
3. Enfin l'expressif (spectaculaire), sur un ou deux titres seulement, jamais sur le texte courant.

Si la direction a déjà posé les polices et la palette, n'en change pas : cette passe les **exploite** (échelle, graisses, composition), elle ne les remplace pas.

## Pièges propres à l'axe

- Changer de police modifie la hauteur des blocs : vérifie le mobile 390 px, en particulier les débordements de titres et les boutons sur deux lignes.
- Le chargement des polices décale la mise en page : `font-display: swap`, et une police de repli de métriques proches (`size-adjust` si nécessaire).
- Un titre géant ne doit jamais créer de défilement horizontal : `overflow-x: clip` sur le conteneur, et une vérification en capture mobile.
- Effets typographiques au pointeur : desktop et pointeur fin seulement.
- Contraste AA sur chaque couleur de texte, y compris les textes sur image.

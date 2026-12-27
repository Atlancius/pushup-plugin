---
name: review
description: Contrôle de Pushup. Garde-fous bloquants (script et relecture), captures desktop, mobile et mouvement réduit, nouvelle note sur 100. Chargé par le skill pushup après chaque passe ou en contrôle final, pas en direct.
user-invocable: false
---

# Pushup : contrôle

Deux usages :

- **Après une passe**, sur sa branche, avant la question « garder ? » (étape 4 de `references/passe.md`).
- **Contrôle final**, sur la branche cible, une fois toutes les passes terminées.

## 1. Garde-fous automatiques

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-guardrails.mjs"            # après une passe
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-guardrails.mjs" --tout     # contrôle final
```

- Code 1 : chaque `bloquant` donne la règle, le fichier, la ligne et un conseil. Corrige, commite, relance jusqu'à 0 bloquant. En contrôle final, ouvre d'abord une passe `correctif` (`pass.mjs open --axe correctif`) : on ne corrige jamais directement sur la branche cible.
- `code_tiers_ignore` : fichiers de bibliothèque non contrôlés. Si l'un d'eux est du code du site, relis-le à la main.
- `avertissements` : lis chaque cas. Corrige-le, ou note pourquoi il est acceptable dans `.pushup/rapport/passes.md`.

## 2. Ce que le script ne voit pas

Relis `${CLAUDE_PLUGIN_ROOT}/references/garde-fous.md` et vérifie à la main, sur le code ajouté :

- texte découpé : copie complète lisible plus version `aria-hidden` ;
- effets lourds : garde desktop et pointeur fin, fallback statique ;
- contraste AA des textes ajoutés ou recolorés, focus visible, cibles tactiles ≥ 44 px ;
- une seule séquence orchestrée par page ;
- poids ajouté : somme des `poids_js_kb` des recettes utilisées, comparée au budget.

## 3. Captures

Si `outils.captures` vaut true : série normale et série `--reduit`, sur les pages du périmètre (sans « / » initial).

- **Mouvement réduit** : tout le contenu est visible, dans son état final.
- **Mobile** : `debordements` vide dans la sortie de `capture.mjs` (il nomme l'élément qui dépasse), pas de pin ni de scroll horizontal, textes lisibles.
- **Console** : aucune erreur.

Sans captures : demande à la personne de vérifier ces trois points sur son téléphone ou en réduisant la fenêtre, avec une liste à cocher.

## 4. Note

Applique `${CLAUDE_PLUGIN_ROOT}/references/grille-notation.md` par rapport à l'ambiance choisie, critère par critère. Annonce l'écart avec la note précédente et ce qui l'explique, en une ou deux phrases. Enregistre : `state.mjs set notes.actuelle <N>`.

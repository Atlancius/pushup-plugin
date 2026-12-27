# Procédure commune d'une passe d'axe

Utilisée par les skills `typo-da`, `micro`, `scroll-motion` et `3d-shaders`.

Repères (donnés par le skill qui t'envoie ici, ce fichier ne les substitue pas) :

- `<plugin>` : dossier du plugin ;
- `<catalogue_dir>` : catalogue personnel, vide s'il n'est pas réglé ;
- `<axe>` : axe de la passe.

Scripts : `node "<plugin>/scripts/<script>.mjs"`, depuis la racine du site.

## 1. Ouvrir

```bash
node "<plugin>/scripts/pass.mjs" open --axe <axe>
```

Lis `.pushup/direction.md` et `state.mjs get intentions` : niveau de l'axe, ambiance, périmètre, contraintes, budget.

## 2. Choisir les options

1. Cherche dans le catalogue :

   ```bash
   node "<plugin>/scripts/catalogue.mjs" search --axe <axe> --famille <famille> --ambiance <a,b,c> --niveau-max <niveau de l'axe> --max-kb <budget restant> [--mobile moyen] [--dir "<catalogue_dir>"]
   ```

   - `--dir` seulement si `<catalogue_dir>` n'est pas vide.
   - Budget restant = `intentions.budget.js_ajoute_kb` moins le poids des passes déjà fusionnées.
   - Contrainte « public sensible au mouvement » ou « mobile d'abord » : `--mobile faible`.
   - `--niveau-max` écarte les recettes au-dessus du niveau demandé pour l'axe.
   - Si `outils.mcp_21st` vaut true et que les outils du MCP 21st.dev sont disponibles dans la session, tu peux aussi y chercher un composant. Il passe par les mêmes garde-fous, et sa page d'origine, son auteur et sa licence sont notés dans le journal des passes (exigence des CGU de 21st.dev).
   - **Aucun résultat** : la passe continue. Si `message` dit que l'axe n'a aucune recette, dis-le simplement (« Pushup n'a pas de recette toute prête pour cet axe : je te propose des options conçues pour ton site »), puis compose tes 2 ou 3 options avec la section « Options sans recette » du skill de l'axe et passe au point 4. Si seuls les filtres sont trop stricts, relance une fois sans `--ambiance` ni `--mobile`, puis fais de même.
2. Lis en entier les recettes candidates (chemin `fichier`, relatif à `<plugin>` pour la couche A).
3. Retiens **2 ou 3 options** qui répondent aux faiblesses du scan, collent à `direction.md` et ne se marchent pas dessus. Une option peut combiner deux recettes compatibles.
4. Présente chaque option en une question à choix fermé, recommandée en premier :
   - ce que verra le visiteur, en une phrase ;
   - où, sur le site (quelles sections, quelles pages) ;
   - le coût : poids ajouté et effet sur mobile ;
   - pour une recette de la couche B : sa source et sa licence.

## 3. Appliquer

- Lis `<plugin>/references/familles/<famille>.md` (famille `autre` : pas de fiche, suis la structure du projet) : où vont les styles globaux, les polices et les scripts, comment charger une dépendance côté client et monter un effet après le premier rendu.
- Implémente l'option retenue en suivant la section « Mise en œuvre » de chaque recette, adaptée à la famille du site : sous-section Vanilla ou React quand elle existe ; pour une recette importée d'une stack React, reproduis la mécanique en JS natif ou en CSS dans un site sans React, sans ajouter React.
- Respecte `direction.md` : palette, polices, interdits.
- Dépendance npm à ajouter : annonce-la avant de l'installer, avec la version exacte, et installe-la avec le gestionnaire du projet.
- Commits atomiques, avec `node "<plugin>/scripts/commit.mjs" --message "pushup: <axe>, <ce qui change>"`. Jamais `git add -A` : `commit.mjs` écarte `.env`, clés et `node_modules`.

## 4. Vérifier

1. Preview (`preview.mjs start`) et URL donnée à la personne.
2. Charge le skill `pushup:review`, usage « après une passe » : garde-fous automatiques (`check-guardrails.mjs`), relecture de ce que le script ne voit pas, captures normales et en mouvement réduit, nouvelle note.
3. Aucun bloquant restant avant de passer au § 5.

## 5. Décider

Demande, après que la personne a regardé :

- **Garder** : `pass.mjs merge --message "<option retenue en quelques mots>"`. Recalcule la note avec la grille (`state.mjs set notes.actuelle <N>`) et annonce le gain.
- **Ajuster** : `pass.mjs boucle`, puis demande ce qui ne va pas avec un choix fermé (trop fort, trop discret, trop lent, ne va pas avec le reste, autre). Corrige et reviens au § 4. Si `limite_atteinte` vaut true, propose seulement de garder ou d'abandonner.
- **Abandonner** : `pass.mjs abandon --commit-brouillon`. Le site revient à l'identique.

## 6. Mémoriser

Ajoute une ligne à `.pushup/rapport/passes.md` : passe, option, recettes utilisées (id, couche, licence, source, ou « sans recette »), poids ajouté, dépendances, décision.

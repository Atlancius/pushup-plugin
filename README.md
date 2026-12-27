# Pushup

Plugin Claude Code qui pousse le design d'un site existant vers une expérience immersive : direction artistique, typographie, micro-interactions, mouvement au scroll, 3D et shaders. Il s'installe aussi dans Codex, avec des limites décrites [plus bas](#dans-codex).

Chaque changement se fait sur une branche de test. Tu le vois tourner sur ton ordinateur, et il ne rejoint ton site qu'après ton accord.

## Installation

Dans un terminal :

```text
claude plugin marketplace add https://github.com/Atlancius/pushup-plugin.git
claude plugin install pushup@pushup
```

Ou dans Claude Code :

```text
/plugin marketplace add Atlancius/pushup-plugin
/plugin install pushup@pushup
```

Mise à jour, dans un terminal :

```text
claude plugin marketplace update pushup
claude plugin update pushup@pushup
```

Prérequis : Node.js 20 ou plus récent, et Git. S'ils manquent, le wizard le détecte et guide l'installation (Windows, macOS, Linux). Le site lui-même n'a pas besoin de Node.

L'usage de Pushup est régi par le fichier `LICENSE` de ce dépôt.

## Utilisation

Ouvre Claude Code dans le dossier de ton site, puis :

```text
/pushup
```

Le wizard te pose ses questions une par une et reprend où tu t'es arrêté.

| Commande | Rôle |
|---|---|
| `/pushup` (ou `/pushup:pushup`) | Lance ou reprend le parcours complet |
| `/pushup:status` | Où tu en es, sans rien modifier |
| `/pushup:undo` | Annule la dernière passe acceptée, sans réécrire l'historique |
| `/pushup:catalogue` | Explore les recettes d'effets disponibles |

### Dans Codex

Dans un terminal :

```text
codex plugin marketplace add Atlancius/pushup-plugin
codex plugin add pushup@pushup
```

Puis ouvre Codex dans le dossier de ton site et tape `$pushup:pushup`. Les autres commandes sont `$pushup:status`, `$pushup:undo` et `$pushup:catalogue`.

| Dans Codex | État |
|---|---|
| Installation, lancement par `$pushup:…`, scripts (preview, captures, garde-fous, rapport) | Fonctionne |
| Garde de la branche principale | Fonctionne après ton accord : tape `/hooks` et approuve le hook de Pushup. Sans cet accord, Codex ne le lance pas |
| Questions à choix | Remplacées par des listes numérotées dans la conversation |
| Relecture par l'agent `design-critic` | Pas installée comme agent : Codex la confie à un sous-agent s'il le peut, sinon il relit lui-même, et la note n'est plus indépendante |
| Réglages `catalogue_dir` et `captures_auto` | Absents : donne le dossier de ton catalogue dans la conversation |

Vérifié avec Codex CLI 0.172.0 sous Windows : installation, chargement du parcours et blocage de la branche principale. Le parcours complet n'a pas encore été suivi de bout en bout dans Codex. Pour un premier essai, préfère Claude Code.

## Le parcours

1. **Préparation** : Node et Git vérifiés, Git initialisé ou nettoyé avec ton accord, détection du site, choix des outils (tous optionnels). Sites reconnus : HTML pur, Next.js, React + Vite, Remix, Gatsby, Preact, Vue/Nuxt, Svelte/SvelteKit, Astro, Eleventy, Vite seul, Hugo, Jekyll, PHP, tout projet qui a un script `dev`, et les sites déjà servis par un autre outil (WordPress avec Local, MAMP, Docker), sur lesquels Pushup se branche par leur adresse locale.
2. **Scan** : preview locale, captures desktop/tablette/mobile, note sur 100 et trois faiblesses.
3. **Intentions** : ambiance, axes, niveau par axe (subtil, affirmé, spectaculaire), périmètre, contraintes et budget.
4. **Direction artistique** : trois directions appliquées à ton vrai site (`?variant=a|b|c`, sélecteur flottant), choix, nettoyage, validation.
5. **Passes par axe** : typographie, micro-interactions, scroll, 3D. Pour chacune : 2 ou 3 options tirées du catalogue, appliquées sur une branche `pushup/NN-…`, contrôlées, puis gardées, ajustées ou abandonnées.
6. **Contrôle final** : garde-fous sur tout le site, captures, relecture indépendante par l'agent `design-critic`, corrections dans une passe dédiée.
7. **Récap** : rapport HTML hors ligne (`.pushup/rapport/index.html`) avec notes avant/après, passes, captures, recettes et crédits, puis nettoyage des branches.

Rien n'est jamais poussé ni publié par Pushup.

## Sécurités

- Une seule passe ouverte à la fois, sur sa propre branche. Un hook refuse toute modification de ta branche principale pendant une passe.
- Fusion `--no-ff` après ton accord ; abandon = branche rangée sous `pushup/abandon/…` ; annulation par `git revert`. Jamais de reset, stash, rebase ni push. Le nettoyage final ne propose que les branches créées par Pushup.
- **Fichiers sensibles** : `.env`, clés, identifiants et `node_modules` ne sont jamais enregistrés dans Git par Pushup. S'ils ne sont pas déjà ignorés, il les écarte sur ton ordinateur, sans toucher à ton site.
- **Preview** : visible depuis ton ordinateur seulement. Les fichiers cachés (`.env`, `.git`) et ceux situés hors du site ne sont jamais servis.
- **Garde-fous bloquants** : contenu caché sans repli, `transition: all`, propriétés de mise en page animées, mouvement réduit oublié, Lenis sans pont ScrollTrigger ou actif sur mobile, Google Fonts (RGPD), restes de variantes. Effets lourds réservés au desktop, avec un fallback statique.

## Catalogue

20 recettes originales, livrées sous la licence du plugin :

| Axe | Recettes livrées |
|---|---|
| Typographie et direction artistique | 10 |
| Mouvement et narration au scroll | 10 |
| Micro-interactions | aucune |
| 3D et shaders | aucune |

Les passes micro-interactions et 3D existent quand même. Pushup te dit qu'il n'a pas de recette toute prête, puis conçoit deux ou trois options pour ton site à partir de techniques décrites dans le plugin. Tu choisis, tu regardes et tu gardes ou non, comme pour les autres passes.

**Catalogue personnel** : le réglage `catalogue_dir` ajoute ton propre dossier de recettes, pour tous les axes. Rien n'en est copié dans le plugin. Deux formats sont lus :

- le format Pushup : prends une recette de `catalogue/` comme modèle ;
- un format plus libre, converti à la lecture : un fichier Markdown avec `type: recipe`, `title`, `tldr`, `tags` et `source_url` en tête, puis des sections « Résultat visé », « Stack », « Mécanique » et « Pièges ».

Une recette tirée d'un site ou d'un service reste soumise aux conditions de sa source. Vérifie que tu as le droit de l'utiliser.

## Exemple de rapport

Parcours réel du 22 octobre 2026, avec la version 1.0, sur un site vitrine de restaurant (HTML pur) : direction, quatre passes et une passe correctif. Le catalogue de cette version contenait aussi des recettes de micro-interactions et de 3D.

![Rapport Pushup](docs/rapport-exemple.png)

## Réglages

- **Catalogue de recettes personnel** (`catalogue_dir`) : voir ci-dessus.
- **Captures automatiques** (`captures_auto`) : Pushup propose d'installer Playwright dans son propre dossier de données, jamais dans ton site. Le navigateur Chromium (environ 150 Mo) va dans le cache de Playwright, partagé avec tes autres projets.

## Développement

```bash
npm test
```

```bash
npm run catalogue
```

```bash
npm run validate
```

- `npm test` : 39 tests Node sans dépendance, dont un parcours complet de bout en bout. Ils tournent sous Windows, macOS et Linux à chaque envoi sur GitHub. Avec `PUSHUP_TEST_PLAYWRIGHT_DATA=<dossier contenant capture/node_modules/playwright>`, le test de détection de débordement tourne aussi dans un vrai navigateur.
- `npm run catalogue` : valide les recettes et régénère `catalogue/index.json`.
- `npm run validate` : `claude plugin validate --strict`.
- `.\tools\run-evals.ps1` (Windows) : lance les 6 cas d'eval du dossier `evals/`, avec et sans plugin (appels de modèle facturés à ton compte, environ 3 $). Le script place le Bash de Git avant celui de WSL, sinon les scripts de préparation échouent. Ailleurs : `claude plugin eval . --trust-plugin --scaffold --allow-tools Edit Write`. Aucun cas n'accorde `Bash`, refusé sous Windows natif faute de bac à sable.
- `node scripts/format-externe.mjs import --from <dossier> --selection <selection.json> --out <dossier>` : convertit pour de bon une sélection de ton catalogue personnel au format Pushup. Le format de `selection.json` est décrit en tête du script.

## Licence

Plugin propriétaire de Jeff Martini. Voir [LICENSE](LICENSE). Les distributeurs autorisés par écrit peuvent le remettre gratuitement à leurs apprenants. Le code que Pushup ajoute à ton site t'appartient.

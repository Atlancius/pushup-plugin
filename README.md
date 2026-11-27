# Pushup

Plugin Claude Code qui pousse le design d'un site existant vers une expérience immersive : direction artistique, typographie, micro-interactions, mouvement au scroll, 3D et shaders.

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

Mise à jour : `claude plugin update pushup@pushup`.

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
- Fusion `--no-ff` après ton accord ; abandon = branche rangée sous `pushup/abandon/…` ; annulation par `git revert`. Jamais de reset, stash, rebase ni push.
- **Garde-fous bloquants** : contenu caché sans repli, `transition: all`, propriétés de mise en page animées, mouvement réduit oublié, Lenis sans pont ScrollTrigger ou actif sur mobile, Google Fonts (RGPD), restes de variantes. Effets lourds réservés au desktop, avec un fallback statique.

## Catalogue

56 recettes livrées, réparties sur 4 axes :

| Axe | Recettes |
|---|---|
| Typographie et direction artistique | 16 |
| Mouvement et narration au scroll | 16 |
| Micro-interactions | 13 |
| 3D et shaders | 11 |

- **20 recettes originales Pushup** (licence du plugin).
- **36 recettes du catalogue de Jeff Martini**, dérivées de Scrolltide et de 21st.dev. Chacune indique sa source et sa licence. Elles restent soumises aux conditions de leur source.

**Catalogue personnel** : le réglage `catalogue_dir` ajoute un dossier de recettes. Le format Pushup et le format BrainOS sont lus tous les deux ; une recette BrainOS est convertie à la volée.

## Exemple de rapport

Parcours réel du 22 octobre 2026 sur un site vitrine de restaurant (HTML pur) : direction, quatre passes et une passe correctif.

![Rapport Pushup](docs/rapport-exemple.png)

## Réglages

- **Catalogue de recettes personnel** (`catalogue_dir`) : voir ci-dessus.
- **Captures automatiques** (`captures_auto`) : Pushup propose d'installer Playwright dans son propre dossier de données, jamais dans ton site.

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

- `npm test` : 22 tests Node sans dépendance, dont un parcours complet de bout en bout. Avec `PUSHUP_TEST_PLAYWRIGHT_DATA=<dossier contenant capture/node_modules/playwright>`, le test de détection de débordement tourne aussi dans un vrai navigateur.
- `npm run catalogue` : valide les recettes et régénère `catalogue/index.json`.
- `npm run validate` : `claude plugin validate --strict`.
- `.\tools\run-evals.ps1` (Windows) : lance les 6 cas d'eval du dossier `evals/`, avec et sans plugin (appels de modèle facturés à ton compte, environ 3 $). Le script place le Bash de Git avant celui de WSL, sinon les scripts de préparation échouent. Ailleurs : `claude plugin eval . --trust-plugin --scaffold --allow-tools Edit Write`. Aucun cas n'accorde `Bash`, refusé sous Windows natif faute de bac à sable.
- Importer de nouvelles recettes BrainOS : ajouter leurs entrées dans `tools/selection-brainos.json`, puis lancer `node scripts/brainos-recipe.mjs import --from <dossier _recipes> --selection tools/selection-brainos.json --out catalogue`.

## Licence

Plugin propriétaire de Jeff Martini. Voir [LICENSE](LICENSE). Les distributeurs autorisés par écrit peuvent le remettre gratuitement à leurs apprenants. Le code que Pushup ajoute à ton site t'appartient.

# Pushup : spécification v1

> Plugin Claude Code qui pousse le design d'un site existant vers une expérience immersive, par un wizard interactif, une passe à la fois, sur branche séparée, avec validation visuelle avant chaque fusion.

- Auteur et propriétaire : Jeff Martini.
- Statut : livré, version 1.1.1.
- Date : 2026-10-22, révisée le 2026-12-27.
- Distribution : dépôt public `Atlancius/pushup-plugin`. Licence propriétaire (fichier `LICENSE`) : l'auteur accorde le droit de partage par autorisation écrite séparée.
- Aucune référence à une formation, un organisme ou une marque tierce dans le plugin.

---

## 1. Problème et cible

Un site généré avec de l'IA marche, mais il a l'air générique : sections empilées, typo par défaut, aucun mouvement, aucune sensation. Passer à un site « qui se vit » demande des choix de direction artistique, de typographie, de motion, de 3D et de micro-interactions, puis une implémentation propre (performance, mobile, accessibilité). Les non-développeurs ne savent ni quoi demander ni comment vérifier.

**Utilisateur cible** : une personne qui sait lancer Claude Code et a déjà un site (le sien ou celui d'un client), sans savoir coder. Le plugin doit aussi servir à un développeur pressé.

**Promesse** : en une session, le site passe d'une note de départ à une note mesurée plus haute. Chaque changement a été vu tourner en local et accepté explicitement.

## 2. Principes non négociables

1. **Rien sur `main` sans un oui.** Chaque passe vit sur sa propre branche. Elle ne fusionne qu'après validation visuelle sur le serveur local.
2. **Voir avant d'accepter.** Chaque proposition est montrée en vrai : serveur local lancé, URL donnée, captures avant/après quand c'est possible.
3. **L'utilisateur choisit.** Axes, niveau d'intensité, outils, recettes : le wizard propose des choix fermés avec une recommandation, il n'impose rien.
4. **N'importe quel site.** Stack détectée au scan ; adaptation par famille (HTML pur, React, Vue, Svelte, Astro).
5. **Outils optionnels.** Navigateur et Claude Code suffisent. Pencil, Figma, MCP 21st.dev, Playwright : proposés, jamais requis.
6. **Immersif mais sain.** Performance mobile, `prefers-reduced-motion`, contenu lisible sans JS et accessibilité sont des portes bloquantes, pas des conseils.
7. **Multiplateforme.** Windows, macOS, Linux. Scripts en Node uniquement, aucun chemin codé en dur, aucun script shell requis.
8. **Réversible.** Une passe refusée ne laisse aucune trace sur `main`. Une passe fusionnée se défait par `/pushup:undo`.

## 3. Catalogue de recettes et licences

### 3.1 Contrainte

Un catalogue de composants ou de modèles publié par un tiers a ses propres conditions. Beaucoup interdisent de redistribuer un contenu, même modifié, ou d'en tirer une autre bibliothèque. Le plugin est public : il ne peut donc livrer que des recettes écrites pour lui.

Décision D1, révisée le 2026-12-27 par l'auteur : **le plugin livre ses 20 recettes originales et rien d'autre.** Les 36 recettes dérivées de catalogues tiers, présentes de la 1.0 à la 1.0.5, sont retirées. Un utilisateur qui a droit à un catalogue le branche en couche B.

Conséquence : deux axes, `micro` et `3d-shaders`, n'ont plus de recette livrée. Leur passe reste complète :

- `catalogue.mjs search` renvoie `total: 0` et un `message` qui le dit ;
- le skill de l'axe porte une section « Options sans recette » : des techniques génériques par niveau, avec leur poids et leur fallback ;
- le wizard annonce à la personne qu'il n'a pas de recette toute prête, puis propose 2 ou 3 options conçues pour son site ;
- aperçu, garde-fous, relecture et fusion restent identiques.

### 3.2 Trois couches

| Couche | Contenu | Livré avec le plugin |
|---|---|---|
| **A. Recettes Pushup** | Recettes originales écrites pour Pushup, fondées sur des techniques génériques (CSS scroll-driven, GSAP ScrollTrigger, Lenis, R3F, shaders classiques, micro-interactions). Axes couverts : `typo-da` et `scroll-motion`. | Oui |
| **B. Catalogue local** | Dossier de recettes de l'utilisateur, déclaré dans `userConfig.catalogue_dir`. Il y pointe sa propre bibliothèque ou celle de ses abonnements, pour tous les axes. | Non, référencé |
| **C. Sources connectées** | Services que l'utilisateur branche avec son propre compte, par exemple le MCP officiel 21st.dev avec sa clé. | Non, connecteur optionnel |

Le moteur de recherche (`pushup:catalogue`) fusionne les trois couches. Chaque résultat affiche sa couche, sa source et sa licence.

### 3.3 Format d'une recette

Un fichier Markdown par recette, avec un frontmatter strict :

```yaml
id: scroll-reveal-mask-wipe          # kebab-case, unique dans sa couche
titre: "Révélation en volet masqué"
axe: scroll-motion                   # scroll-motion | 3d-shaders | typo-da | micro
niveau: affirme                      # subtil | affirme | spectaculaire
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, cinematique]   # 1 à 5 parmi les 10 ambiances du wizard
dependances: [gsap]                  # vide si CSS seul
poids_js_kb: 28                      # estimation gzip ajoutée
cout_mobile: faible                  # faible | moyen | eleve
reduced_motion: "état final affiché, sans transition"
sans_js: "contenu visible, pas d'opacity:0 initial"
licence: "Pushup"                    # ou licence de la source
source: null                         # URL d'origine si couche B/C
```

Corps : **Résultat visé**, **Quand l'utiliser**, **Mise en œuvre** (une sous-section par famille : vanilla, React…), **Pièges**, **Vérification**.

`scripts/catalogue.mjs build` valide les recettes et génère `catalogue/index.json` (couche A). La couche B est lue et validée à chaque recherche ; une recette au format externe (`type: recipe`) y est convertie à la volée par `scripts/format-externe.mjs`, qui sait aussi convertir pour de bon une sélection vers un dossier. Un test vérifie que la couche A ne contient que des recettes sans source tierce.

## 4. Parcours utilisateur

Commande d'entrée : `/pushup`. L'état vit dans `.pushup/state.json` à la racine du site. Il est ajouté au `.gitignore` du site.

### Phase 0 : Préparation

1. Vérifier que le dossier est un dépôt Git.
   - Sinon, expliquer en une phrase pourquoi c'est nécessaire (pouvoir revenir en arrière), puis proposer `git init` et un premier commit « état initial ». Ne rien faire sans oui.
2. Vérifier que l'arbre de travail est propre.
   - Sinon, montrer les fichiers modifiés et proposer un commit « avant Pushup ». Ne jamais faire de stash, de reset ni d'écrasement.
3. Noter la branche de départ (`main` ou autre) : c'est la **branche cible** des fusions.
4. Détecter la stack (`scripts/detect-stack.mjs`) : famille, framework, gestionnaire de paquets, commande de dev, port, pages.
5. Demander les outils voulus (choix multiple, tout optionnel) : captures automatiques (Playwright installé dans `${CLAUDE_PLUGIN_DATA}`), Pencil, Figma, MCP 21st.dev. Retenir les choix dans l'état.

### Phase 1 : Scan

1. Lancer le serveur local (`scripts/preview.mjs start`) et donner l'URL.
2. Captures desktop 1440, tablette 768 et mobile 390 si Playwright est choisi. Sinon, demander à l'utilisateur de regarder et de décrire.
3. Noter le site sur 100 selon la grille du § 8 et nommer les trois faiblesses principales, en langage simple.
4. Écrire `.pushup/rapport/00-scan.md` et les captures.

### Phase 2 : Intentions

Questions fermées, une à la fois, chacune avec une recommandation :

1. **Ambiance** : 3 à 5 mots parmi une liste (cinématique, éditorial, organique, technique, luxe, ludique, brutal…) ou texte libre. URL de référence optionnelle.
2. **Axes** (choix multiple) : scroll et motion, 3D et shaders, typo et direction artistique, micro-interactions.
3. **Niveau par axe** : subtil, affirmé ou spectaculaire, avec pour chacun le coût perf annoncé.
4. **Périmètre** : toutes les pages, ou la page d'accueil d'abord (recommandé).
5. **Contraintes** : charte imposée (couleurs, logos, polices), budget perf (défaut : LCP mobile ≤ 2,5 s, JS ajouté ≤ 150 ko gzip), public sensible au mouvement.

### Phase 3 : Direction artistique

1. Branche `pushup/01-direction`.
2. Trois directions **réellement différentes**, visibles sur la vraie page via `?variant=a|b|c`. Chacune règle palette, typographie, grille et ton, et laisse les contenus intacts.
3. Preview locale et captures des trois.
4. L'utilisateur choisit, mélange (« la typo de B avec les couleurs de A ») ou relance une fois.
5. Le sélecteur de variantes est retiré, seule la direction retenue reste, puis on demande la validation finale et on fusionne.
6. La direction retenue est écrite dans `.pushup/direction.md` : tokens, polices, adjectifs, interdits. Toutes les passes suivantes s'y conforment.

La phase 3 est sautable si l'utilisateur a une charte stricte : on dérive alors `direction.md` de l'existant.

### Phase 4 : Passes par axe

Pour chaque axe coché, dans l'ordre typo-da → micro → scroll-motion → 3d-shaders (du moins risqué au plus lourd) :

1. Branche `pushup/NN-<axe>` créée depuis la branche cible à jour.
2. Proposer 2 ou 3 options du catalogue adaptées à la direction, au niveau et à la stack. Pour chacune : résultat en une phrase, endroit du site concerné, coût perf, couche et licence.
3. Appliquer l'option choisie : commits atomiques sur la branche.
4. Relancer la preview, captures avant/après, rejouer les garde-fous du § 7.
5. Demander à l'utilisateur :
   - **Garder** : fusion `--no-ff` dans la branche cible, avec un message clair.
   - **Ajuster** : il décrit ce qui ne va pas, on corrige sur la même branche. Trois boucles maximum, puis on propose de garder ou d'abandonner.
   - **Abandonner** : retour sur la branche cible. La branche est conservée sous `pushup/abandon/...` jusqu'au récap, rien n'est supprimé sans oui.
6. Mettre l'état à jour. L'utilisateur peut s'arrêter là et reprendre plus tard.

### Phase 5 : Contrôle final

Sur la branche cible fusionnée :

- garde-fous du § 7 sur toutes les pages du périmètre ;
- relecture indépendante par l'agent `design-critic`, qui n'a pas vu les décisions ;
- nouvelle note sur 100.

Un échec bloquant ouvre une passe corrective `pushup/NN-correctif`.

### Phase 6 : Récap

- Rapport `.pushup/rapport/index.html` : note avant et après par critère, captures avant/après, liste des passes fusionnées et abandonnées, poids ajouté, dépendances ajoutées, licences et crédits des recettes utilisées.
- Proposer de supprimer les branches abandonnées, après une liste et un oui.
- **Aucun push distant automatique.** Push, publication ou déploiement seulement sur demande explicite.

### Reprise et annulation

- `/pushup` dans un site où `.pushup/state.json` existe reprend à la dernière étape non terminée.
- `/pushup:status` affiche, en lecture seule, l'état, les branches et la prochaine action.
- `/pushup:undo` défait la dernière passe fusionnée par `git revert -m 1` (jamais de reset), après confirmation.

## 5. Gestion Git

| Situation | Comportement |
|---|---|
| Pas de dépôt | Proposer `git init` et un commit initial. |
| Arbre sale | Proposer un commit. Jamais de stash ni de reset. |
| Branche cible avancée pendant une passe | Rebase interdit : fusion de la cible dans la branche de passe, puis nouvelle preview. |
| Conflit | Résolution selon l'intention des deux côtés, montrée à l'utilisateur, puis nouvelle preview. |
| Dépôt avec remote | `git fetch` au démarrage. Divergence avec l'amont : on s'arrête et on explique. |
| Fusion | `git merge --no-ff pushup/NN-<axe>` avec le message `pushup: <axe>, <option retenue>`. |
| Annulation | `git revert -m 1 <merge>`. |

Le hook `PreToolUse` (§ 6.4) refuse toute écriture de fichier du site sur la branche cible tant qu'une passe est ouverte.

## 6. Architecture du plugin

### 6.1 Arborescence

```text
pushup/
├─ .claude-plugin/
│  ├─ plugin.json
│  └─ marketplace.json        # marketplace du dépôt GitHub de Jeff
├─ skills/
│  ├─ pushup/                 # /pushup (ou /pushup:pushup) : wizard, machine à états, reprise
│  ├─ status/                 # lecture seule
│  ├─ undo/                   # revert de la dernière passe
│  ├─ scan/                   # stack, captures, note, faiblesses
│  ├─ direction/              # 3 variantes ?variant=, direction.md
│  ├─ typo-da/  micro/  scroll-motion/  3d-shaders/
│  ├─ catalogue/              # recherche fusionnée couches A, B, C
│  └─ review/                 # garde-fous, captures, note
├─ agents/
│  └─ design-critic.md        # relecture indépendante, lecture seule
├─ hooks/
│  └─ hooks.json              # garde de branche
├─ scripts/                   # Node ≥ 20, aucune dépendance
│  ├─ lib.mjs                 # utilitaires partagés
│  ├─ programme.mjs           # lancer un programme du PATH, jamais celui du dossier courant (Windows)
│  ├─ state.mjs               # lecture/écriture validée de state.json
│  ├─ detect-stack.mjs
│  ├─ preview.mjs             # start | status | stop
│  ├─ capture.mjs             # check | install | shoot (débordements, animations figées)
│  ├─ commit.mjs              # seul chemin de commit : fichiers sensibles et node_modules écartés
│  ├─ pass.mjs                # open | boucle | sync | merge | abandon | undo | cleanup | list
│  ├─ check-guardrails.mjs    # garde-fous statiques sur le diff d'une passe
│  ├─ guard-branch.mjs        # appelé par le hook
│  ├─ catalogue.mjs           # build | check | search | show
│  ├─ format-externe.mjs      # conversion des recettes d'un catalogue personnel
│  └─ report.mjs              # rapport HTML hors ligne
├─ catalogue/
│  ├─ index.json              # généré
│  └─ typo-da/  scroll-motion/
├─ references/
│  ├─ passe.md                # procédure commune d'une passe d'axe
│  ├─ variantes.md            # mécanisme ?variant= et nettoyage
│  ├─ grille-notation.md
│  ├─ garde-fous.md
│  └─ familles/               # html.md, react.md, vue.md, svelte.md, astro.md
├─ evals/                     # cas pour claude plugin eval
├─ test/                      # tests Node (npm test) et fixtures
├─ tools/                     # lancement des evals
├─ docs/                      # cette spécification, exemple de rapport
├─ package.json               # scripts de développement seulement
├─ README.md
├─ LICENSE
└─ CHANGELOG.md
```

Pas de dossier `bin/`, pour garder la compatibilité avec une installation via claude.ai.

### 6.2 `plugin.json`

```json
{
  "name": "pushup",
  "displayName": "Pushup",
  "version": "1.1.1",
  "description": "Pousse le design d'un site existant vers une expérience immersive, passe par passe, sur branche, avec validation visuelle.",
  "author": { "name": "Jeff Martini" },
  "repository": "https://github.com/Atlancius/pushup-plugin",
  "license": "SEE LICENSE IN LICENSE",
  "keywords": ["design", "animation", "scroll", "webgl", "immersive", "wizard"],
  "userConfig": {
    "catalogue_dir": {
      "type": "directory",
      "title": "Catalogue de recettes personnel",
      "description": "Dossier de recettes à ajouter au catalogue Pushup (optionnel)."
    },
    "captures_auto": {
      "type": "boolean",
      "title": "Captures automatiques",
      "description": "Installer Playwright dans le dossier de données du plugin pour les captures avant/après",
      "default": true
    }
  }
}
```

Le plugin est entièrement en français : questions, rapport, recettes et messages d'erreur. Le champ `license` renvoie au fichier `LICENSE` propriétaire (D3).

### 6.3 Skills

| Skill | Invocable | Rôle |
|---|---|---|
| `pushup` | Utilisateur | Seule porte d'entrée : enchaîne les phases, pose les questions, appelle les autres skills, écrit l'état. |
| `status` | Utilisateur | Résumé lecture seule. |
| `undo` | Utilisateur | Revert de la dernière passe après confirmation. |
| `scan` | Interne | Phase 1. |
| `direction` | Interne | Phase 3. |
| `typo-da`, `scroll-motion`, `micro`, `3d-shaders` | Interne | Une passe d'axe : options, implémentation par famille, pièges propres à l'axe. |
| `catalogue` | Utilisateur et interne | Recherche par axe, niveau, famille, ambiance et coût. |
| `review` | Interne | Garde-fous et note. |

Invocation (frontmatter vérifié dans la doc Claude Code le 2026-10-22) :

- `pushup`, `status`, `undo` : `disable-model-invocation: true`. Seul l'utilisateur les lance ; Claude ne peut jamais déclencher un `undo` de lui-même.
- Skills internes : `user-invocable: false`. Ils sont masqués du menu `/` et chargés par le wizard.
- `catalogue` : comportement par défaut.
- Le skill d'entrée vit dans `skills/pushup/` : un skill de plugin prend le nom de son dossier (le champ `name` du frontmatter n'est pas appliqué, constaté avec Claude Code 2.1.295). Il répond à `/pushup:pushup` et à la forme courte `/pushup`, vérifiées toutes deux par les evals `entree-complete` et `entree-courte`.

Chaque `SKILL.md` reste court : les détails vont dans `references/` et sont chargés à la demande.

### 6.4 Hook de garde de branche

`PreToolUse` sur `Write|Edit|MultiEdit`, qui lance `node ${CLAUDE_PLUGIN_ROOT}/scripts/guard-branch.mjs` si Node est présent. `commandWindows` donne la même commande en PowerShell pour Codex sous Windows.

- Si `.pushup/state.json` indique une passe ouverte et que la branche courante est la branche cible, refuser avec un message clair.
- Fail closed seulement dans ce cas précis. Hors session Pushup (pas d'état), ne rien faire.
- Lit aussi les fichiers d'un patch `apply_patch` (Codex).

### 6.5 Agent `design-critic`

Lecture seule (Read, Grep, Glob et captures). Il reçoit les captures, `direction.md` et la grille. Il ne reçoit ni les options écartées ni le raisonnement de la passe. Il rend une note par critère et au plus 5 constats, classés par gravité.

### 6.6 Codex

Le plugin s'installe aussi dans Codex, sans second manifeste. Constaté avec Codex CLI 0.172.0 sous Windows, dans une configuration isolée :

- les skills se lancent par `$pushup:<nom>` ; `agents/openai.yaml` y coupe le déclenchement automatique, sauf pour `catalogue` ;
- `${CLAUDE_PLUGIN_ROOT}`, `${CLAUDE_PLUGIN_DATA}` et `${user_config.…}` restent tels quels dans les skills : le wizard donne les équivalences (§ 0 du skill `pushup`) ;
- le hook ne tourne qu'après approbation par `/hooks` ; il bloque alors la branche cible ;
- `agents/` et `userConfig` ne sont pas repris.

Le parcours complet n'a pas été suivi de bout en bout dans Codex.

### 6.7 Fichiers sensibles et preview

- Tout commit passe par `commit.mjs`. `.env`, clés, identifiants et `node_modules/` non suivis sont écartés par `.git/info/exclude` : la règle vaut pour toutes les branches et ne modifie pas le site. Un fichier sensible déjà suivi et modifié arrête le commit (code 5).
- La preview statique n'écoute que sur 127.0.0.1, refuse un en-tête `Host` étranger, ne sert ni fichier caché ni fichier hors du site.
- `preview.mjs` marque son processus par un jeton et ne l'arrête que si ce jeton est retrouvé dans sa ligne de commande.

## 7. Garde-fous (portes bloquantes)

Tirés des conventions motion éprouvées en production :

1. **Contenu visible sans animation** : jamais d'`opacity: 0` initial hors `@supports (animation-timeline: view())` et `prefers-reduced-motion: no-preference`, ou hors classe ajoutée par JS après montage.
2. **Mouvement réduit** : chaque effet a un état final statique sous `prefers-reduced-motion: reduce` (CSS ou `gsap.matchMedia()`).
3. **Propriétés animées** : `transform`, `opacity` et `filter` seulement. Interdits : `transition: all`, l'animation de `width/height/top/left/margin/padding`, CSS et GSAP sur la même propriété.
4. **Smooth-scroll** : Lenis desktop uniquement, coupé sous 768 px et en mouvement réduit, toujours relié à ScrollTrigger (`lenis.on('scroll', ScrollTrigger.update)` + `gsap.ticker`).
5. **Effets lourds** (canvas, 3D, shaders) : garde ≥ 768 px, pointeur fin, pas de mouvement réduit, fallback statique, montage différé après le premier rendu.
6. **Texte découpé** : copie `sr-only` du texte entier plus version découpée `aria-hidden`.
7. **Budget** : JS ajouté et LCP mobile mesurés contre le budget de la phase 2. Dépassement → blocage ou option plus légère proposée.
8. **Accessibilité** : contrastes AA, focus visible, cibles tactiles ≥ 44 px, curseur custom jamais seul indicateur.
9. **Une seule séquence orchestrée par page.**

Chaque garde-fou a une vérification outillée quand c'est possible (lecture du code, captures en mouvement réduit émulé, mesure Playwright), sinon une vérification manuelle guidée.

## 8. Grille de notation (sur 100)

| Critère | Points |
|---|---|
| Hiérarchie et composition | 15 |
| Typographie | 15 |
| Couleur et matière | 10 |
| Rythme et espace | 10 |
| Mouvement et narration au scroll | 15 |
| Immersion (profondeur, 3D, son, sensation) | 10 |
| Micro-interactions et feedback | 10 |
| Performance mobile | 10 |
| Accessibilité et robustesse | 5 |

La note décrit l'écart avec l'ambiance demandée, pas un idéal abstrait. Un site sobre voulu sobre n'est pas pénalisé pour l'absence de 3D.

## 9. Familles de stack

| Famille | Détection | Commande de preview |
|---|---|---|
| HTML pur | `index.html` sans `package.json` ou sans framework | serveur statique Node intégré à `preview.mjs` |
| React / Next.js | `next`, `react`, `vite` + `@vitejs/plugin-react` | script `dev` |
| Vue / Nuxt | `vue`, `nuxt` | script `dev` |
| Svelte / SvelteKit | `svelte`, `@sveltejs/kit` | script `dev` |
| Astro | `astro` | script `dev` |
| Vite seul, Eleventy, Preact | `vite`, `@11ty/eleventy`, `preact` | script `dev` ou `start` |
| Projet Node quelconque | script `dev`, `start` ou `serve` sans framework connu | ce script |
| Hugo, Jekyll | `hugo.toml` ; `_config.yml` + `Gemfile` ou `_layouts/` | `hugo server`, `bundle exec jekyll serve` |
| PHP | fichiers `.php` | `php -S 127.0.0.1:8000` |
| WordPress, serveur existant | `wp-config.php`, `wp-content/` ou choix de la personne | branchement sur l'adresse locale (`preview.mjs start --url`) |
| Autre | aucune des précédentes | demander la commande à l'utilisateur, ou l'adresse où le site tourne déjà |

Pour chaque famille, `references/familles/<famille>.md` précise où vivent les styles globaux, comment charger une dépendance côté client uniquement et comment monter un effet après le premier rendu.

Hors v1 : Webflow, Shopify et tout site sans fichiers locaux (pas de branche Git exploitable). Un monorepo est signalé : Pushup se relance dans le dossier du site.

## 10. Schéma de `.pushup/state.json`

```json
{
  "version": 1,
  "branche_cible": "main",
  "famille": "react",
  "preview": { "commande": "npm run dev", "port": 5173 },
  "outils": { "captures": true, "pencil": false, "figma": false, "mcp_21st": false },
  "phase": "passes",
  "intentions": {
    "ambiance": ["cinematique", "editorial"],
    "reference": null,
    "axes": { "typo-da": "affirme", "scroll-motion": "spectaculaire" },
    "perimetre": ["/"],
    "contraintes": [],
    "budget": { "lcp_mobile_s": 2.5, "js_ajoute_kb": 150 }
  },
  "direction": { "statut": "retenue", "choix": "a" },
  "notes": { "depart": 52, "actuelle": 71 },
  "passes": [
    { "id": "01-direction", "axe": "direction", "statut": "fusionnee", "branche": "pushup/01-direction", "base": "<sha>", "merge": "<sha>", "message": "variante a « Marché du matin »" },
    { "id": "02-typo-da", "axe": "typo-da", "statut": "ouverte", "branche": "pushup/02-typo-da", "base": "<sha>", "boucles": 1 }
  ]
}
```

`scripts/state.mjs` valide le schéma à chaque écriture. Phases : preparation, scan, intentions, direction, passes, controle, recap, termine. Statuts de passe : ouverte, fusionnee, abandonnee, annulee. Un état invalide arrête le wizard, avec un message.

## 11. Critères d'acceptation v1

| # | Critère | Statut au 2026-10-22 |
|---|---|---|
| 1 | `claude plugin validate --strict` passe sur le plugin et la marketplace. | Vérifié. |
| 2 | Installation par la marketplace GitHub sans étape manuelle autre que `/plugin`. | Vérifié sous Windows 11 dans une configuration Claude Code isolée (`marketplace add`, `install`, skills chargés). Suite de tests verte sous Windows 11 et sous Linux (WSL2). La CI la rejoue sous Windows, macOS et Linux. Le hook ne fait rien si Node est absent. |
| 3 | Parcours complet sur plusieurs stacks, avec passe gardée, ajustée, abandonnée et `undo`. | HTML pur : parcours réel complet (direction, 4 passes, correctif, rapport) et parcours automatisé. Next.js 15, Astro 5, SvelteKit 2, Vite seul, React + Vite : vrai serveur de dev, passe, garde-fous, captures, fusion, arrêt sans processus orphelin. Détection testée : Eleventy, Hugo, PHP, WordPress, projet à script, monorepo. |
| 4 | Après une passe abandonnée, `main` est identique à son état d'avant. | Vérifié par test (même commit). |
| 5 | Le hook bloque une écriture sur `main` pendant une passe ouverte. | Vérifié par test (7 cas). |
| 6 | Chaque garde-fou du § 7 a un cas qui le fait échouer puis passer. | Couvert par les tests Node de `check-guardrails.mjs`. Evals `claude plugin eval` (6 cas, avec et sans plugin) : écart moyen +0,83, toutes les notes avec plugin à 1,00 (catalogue réévalué sur 5 passages après correction de la description du skill) ; le hook de garde bloque bien `main` en session réelle (cas `garde-branche`, 1,00 contre 0,00). |
| 7 | Sans Playwright, le parcours reste complet. | Vérifié : `capture.mjs` renvoie le code 2 et le wizard passe en validation à l'œil. |
| 8 | Le rapport HTML s'ouvre hors ligne et crédite les recettes. | Vérifié dans Chromium (58 captures chargées, recettes créditées). |

## 12. Jalons

État au 2026-10-22 : 0.1 à 1.0.5 livrés, evals de modèle exécutées (`tools/run-evals.ps1`). 1.1.0, le 2026-12-27 : recettes originales seules, durcissement des scripts, prise en charge de Codex, CI. Distribution par le dépôt public `pushup-plugin`.

| Version | Contenu |
|---|---|
| 0.1 | Squelette, `plugin.json`, wizard phases 0-1, `detect-stack`, `preview`, `state`, hook de garde. |
| 0.2 | Phase 2, phase 3 (direction à 3 variantes), fusion et abandon, `status`, `undo`. |
| 0.3 | Passes `typo-da` et `scroll-motion`, 20 recettes couche A, `review` et garde-fous. |
| 0.4 | Passes `micro` et `3d-shaders`, 40 recettes couche A, couche B (`catalogue_dir`), agent `design-critic`. |
| 0.5 | Couche C (MCP 21st.dev optionnel), rapport HTML, captures Playwright. |
| 1.0 | Evals complètes, tests sur 3 sites et 2 OS, README, marketplace publique. |

## 13. Hors périmètre v1

- Génération d'images ou de modèles 3D (seulement ce qui est déjà dans le site ou en assets libres déclarés).
- Son et musique.
- Déploiement et publication.
- Refonte de contenu ou de copywriting.
- CMS hébergés sans dépôt Git local.

## 14. Décisions

| # | Question | Proposition |
|---|---|---|
| D1 | Des recettes dérivées de catalogues tiers entrent-elles dans le plugin livré (couche A) ? | Tranché le 2026-12-27 : non. Couche A = recettes originales seulement ; un catalogue tiers se branche en couche B, par la personne qui y a droit (§ 3.1). |
| D2 | Commande d'entrée | Tranché : `/pushup`, ou `/pushup:pushup` (skill dans `skills/pushup/`, cf. § 6.3). |
| D3 | Licence du plugin | Tranché le 2026-10-22 : plugin propriétaire de son auteur (`LICENSE`). Un distributeur autorisé par écrit, par exemple un organisme de formation, peut le remettre gratuitement à ses apprenants. Les autorisations nominatives restent hors du dépôt, pour que le plugin reste neutre. |
| D4 | Langues | Tranché : français uniquement. |
| D5 | Nom du dépôt GitHub | Tranché : `pushup-plugin` pour la distribution publique. |

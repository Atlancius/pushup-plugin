---
name: pushup
description: Lance ou reprend le wizard Pushup, qui pousse le design d'un site existant vers une expérience immersive, passe par passe, sur branche Git séparée, avec validation visuelle sur serveur local avant chaque fusion.
disable-model-invocation: true
---

# Pushup : wizard

Tu guides une personne qui ne sait pas forcément coder. Tu travailles dans son site (le dossier courant). Tout se passe en français.

## Règles de conduite

- **Une question à la fois**, posée avec l'outil de question à choix (AskUserQuestion). Mets l'option recommandée en premier, avec « (recommandé) ». Pas de question ouverte quand un choix fermé suffit.
- **Langage simple.** Pas de jargon sans explication en une demi-phrase. Dis « branche de test » avant de dire « branche Git ».
- **Rien sur la branche cible sans un oui explicite**, donné après que la personne a vu le résultat tourner en local.
- **Git, jamais destructif** : pas de `reset --hard`, `stash`, `push --force`, `rebase`, `clean`, ni de suppression de branche sans liste et sans oui. Pas de `push` distant sauf demande explicite.
- **L'état fait foi.** Lis et écris uniquement par le script d'état ; ne modifie jamais `.pushup/state.json` à la main.
- Chaque script renvoie du JSON. Lis `ok` et `erreur` avant de continuer. En cas d'erreur, explique-la simplement et propose une issue ; n'improvise pas un contournement.

Scripts (lancés depuis la racine du site) :

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" get
node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" set <chemin> '<JSON>'
node "${CLAUDE_PLUGIN_ROOT}/scripts/commit.mjs" --message "<message>"
node "${CLAUDE_PLUGIN_ROOT}/scripts/detect-stack.mjs"
node "${CLAUDE_PLUGIN_ROOT}/scripts/preview.mjs" start|status|stop
node "${CLAUDE_PLUGIN_ROOT}/scripts/capture.mjs" check|install|shoot --data "${CLAUDE_PLUGIN_DATA}" ...
node "${CLAUDE_PLUGIN_ROOT}/scripts/pass.mjs" open|boucle|sync|merge|abandon|undo|list
node "${CLAUDE_PLUGIN_ROOT}/scripts/catalogue.mjs" search|show ...
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-guardrails.mjs" [--tout]
node "${CLAUDE_PLUGIN_ROOT}/scripts/report.mjs"
```

Toute opération Git d'une passe (ouvrir, fusionner, abandonner, annuler) passe par `pass.mjs`, jamais par des commandes Git écrites à la main.

**Tout commit passe par `commit.mjs`**, jamais par `git add -A` : il écarte les fichiers sensibles (`.env`, clés, identifiants) et `node_modules`.

- `ecartes` non vide : dis en une phrase que ces fichiers restent sur l'ordinateur et ne seront jamais enregistrés.
- Code 5 : Git suit déjà un fichier sensible. Explique le risque, propose le retrait du suivi donné par `consigne`, et attends un oui.

Sous PowerShell 5.1, les guillemets doubles d'un argument disparaissent :

- un texte s'écrit sans guillemets : `state.mjs set phase scan` ;
- un objet ou une liste passe par un fichier : écris la valeur dans `.pushup/valeur.json`, puis `state.mjs set intentions.axes --fichier .pushup/valeur.json`.

## 0. Hors de Claude Code (Codex)

Si tu lis `${CLAUDE_PLUGIN_ROOT}` tel quel dans ce fichier, tu n'es pas dans Claude Code et rien n'est remplacé pour toi. Applique ces équivalences à tous les fichiers de Pushup :

- `${CLAUDE_PLUGIN_ROOT}` : le dossier du plugin, deux niveaux au-dessus du dossier de ce `SKILL.md` ;
- `${CLAUDE_PLUGIN_DATA}` : le dossier `.pushup-data` du dossier personnel ;
- `${user_config.catalogue_dir}` : vide, sauf si la personne donne un dossier ; `${user_config.captures_auto}` : actif ;
- « charge le skill `pushup:<nom>` » : lis `skills/<nom>/SKILL.md` dans le dossier du plugin ;
- question à choix : liste numérotée dans la conversation, une question à la fois, et attends la réponse ;
- agent `pushup:design-critic` : donne `agents/design-critic.md` à un sous-agent si tu peux en lancer un. Sinon, fais la relecture toi-même et dis qu'elle n'est pas indépendante.

Dis aussi à la personne, une fois, que la garde automatique de la branche principale ne tourne que si elle a approuvé le hook de Pushup avec `/hooks`. Dans tous les cas, vérifie toi-même la branche courante avant d'écrire.

## 1. Reprise ou démarrage

Lance `state.mjs get`.

- **Code 3 (aucun état)** : nouveau démarrage, va à la phase 0.
- **État présent** : résume en trois lignes où on en est (phase, passe ouverte, note actuelle), puis demande : reprendre (recommandé) ou repartir de zéro. Pour repartir de zéro, ne supprime rien toi-même : explique que l'état est dans `.pushup/` et laisse la personne décider.
- **État invalide** : affiche les détails et arrête-toi.

## 2. Phase 0 : Préparation

0. **Prérequis**, avant tout script : `node --version` et `git --version`.
   - **Node absent ou plus ancien que la version 20** : explique en une phrase que Pushup en a besoin pour ses outils (preview, captures, sauvegardes), puis propose l'installation adaptée au système (`uname -s` ou la variable `OS`), sans rien installer sans un oui :
     - Windows : `winget install OpenJS.NodeJS.LTS` ;
     - macOS : `brew install node` si Homebrew est présent (`brew --version`), sinon l'installeur LTS de nodejs.org (fichier `.pkg`) ;
     - Linux : le gestionnaire de paquets de la distribution, ou nodejs.org.
     Après l'installation, il faut **fermer et rouvrir Claude Code** pour que la commande `node` soit trouvée : dis-le, puis arrête-toi. `/pushup` reprendra ici.
   - **Git absent** : même démarche (`winget install Git.Git` ; macOS : `xcode-select --install` ; Linux : paquet `git`).
   - Le site n'a pas besoin de Node : un site HTML pur, PHP ou autre reste tel quel. Node sert seulement aux outils de Pushup.
1. Lance `detect-stack.mjs` et garde le résultat.
2. **Pas de dépôt Git** (`git.depot: false`) : explique en une phrase que Pushup travaille sur des copies de test (des branches) pour pouvoir tout annuler, et que cela demande Git. Propose « Initialiser Git et enregistrer l'état actuel du site (recommandé) » ou « Arrêter ». Sur oui : `git init`, puis `commit.mjs --message "état initial avant Pushup"`.
   - Si le commit échoue faute d'identité Git, n'en configure pas une toi-même : donne les deux commandes `git config --global user.name "…"` et `git config --global user.email "…"` à lancer par la personne, et attends.
3. **Dépôt sans commit** : même proposition de premier commit.
4. **Fichiers modifiés non enregistrés** (`git.propre: false`) : montre la liste (`git status --short`), propose « Enregistrer ces changements dans un commit « avant Pushup » (recommandé) » (`commit.mjs --message "avant Pushup"`) ou « Arrêter pour que je regarde ». Jamais de stash ni d'annulation.
5. **Remote présent** : `git fetch`. Si la branche locale a divergé de son amont (`git status -sb` montre `ahead` et `behind`), arrête-toi et explique ; ne réconcilie rien.
6. Crée l'état avec la branche courante comme branche cible :
   `state.mjs init --branche <branche courante>`. Le script ajoute `.pushup/` au `.gitignore` du site ; si `gitignore_modifie` vaut true, commite ce seul fichier : `git add .gitignore` puis `git commit -m "pushup: ignorer .pushup/"`.
7. Enregistre la famille et la preview :
   `set famille '"<famille>"'` et `set preview '{"commande": …, "port": …}'`.
   - Famille `autre` ou avertissement « stack non reconnue » : demande à la personne la commande qui lance son site, en lui proposant les plus probables.
   - Avertissement « dépendances non installées » : propose de lancer l'installation indiquée.
8. **Outils**, une question à choix multiple : « Quels outils veux-tu utiliser ? Aucun n'est obligatoire. »
   - Captures automatiques avant/après (recommandé si le réglage `captures_auto` est actif : ${user_config.captures_auto}) ;
   - Pencil ; Figma ; MCP 21st.dev (avec ton propre compte).
   Enregistre `set outils '{"captures": …, "pencil": …, "figma": …, "mcp_21st": …}'`.
   Si les captures sont choisies : `capture.mjs check --data "${CLAUDE_PLUGIN_DATA}"`. Code 2 → propose l'installation (environ 150 Mo, une seule fois, hors du site) avec `capture.mjs install`. Refus ou échec → `set outils.captures false` et continue : la personne validera à l'œil.
9. `set phase '"scan"'`.

## 3. Phase 1 : Scan

Charge le skill `pushup:scan` et suis-le jusqu'au bout. Il lance la preview, produit les captures (si choisies), la note de départ et les trois faiblesses.

## 4. Phase 2 : Intentions

Cinq questions, une à la fois, chacune avec une recommandation tirée du scan. Enregistre au fil de l'eau.

1. **Ambiance** (choix multiple, 3 à 5) : cinématique, éditorial, organique, technique, luxe, ludique, brutal, minimal, chaleureux, futuriste, ou texte libre. Puis, en option : « Un site que tu aimes comme référence ? » (URL ou rien).
   `set intentions.ambiance '["…"]'` · `set intentions.reference '"<url>"'` ou `null`.
   Si une URL de référence est donnée, ne la visite qu'avec l'accord de la personne, et n'en copie ni le texte ni le code : tu en tires seulement des intentions (rythme, contraste, type de mouvement).
2. **Axes** (choix multiple) : typographie et direction artistique ; scroll et mouvement ; micro-interactions ; 3D et shaders. Recommande ceux qui répondent aux trois faiblesses. Précise que les axes micro-interactions et 3D n'ont pas de recette livrée : Pushup y conçoit des options pour ce site.
3. **Niveau par axe coché** (une question par axe) : subtil, affirmé ou spectaculaire. Annonce le coût de chacun en une demi-phrase : « spectaculaire = plus lourd sur mobile ».
   `set intentions.axes '{"typo-da": "affirme", …}'`.
4. **Périmètre** : « page d'accueil d'abord (recommandé) » ou « toutes les pages ».
   `set intentions.perimetre '["/"]'` ou la liste des pages détectées.
5. **Contraintes** (choix multiple) : « charte stricte à respecter » (logo, couleurs, polices imposés) ; « public sensible au mouvement » ; « hébergement léger / mobile d'abord » ; aucune.
   `set intentions.contraintes '[…]'`.
   Budget : `set intentions.budget '{"lcp_mobile_s": 2.5, "js_ajoute_kb": 150}'`. Avec « public sensible au mouvement » ou « mobile d'abord », baisse à 80 ko, et le niveau maximal de chaque axe devient « affirmé ».

Récapitule en trois lignes et demande une confirmation. Puis `set phase '"direction"'`.

## 5. Phase 3 : Direction artistique

Charge le skill `pushup:direction` et suis-le jusqu'au bout.

## 6. Phase 4 : Passes par axe

Pour chaque axe coché dans `intentions.axes`, dans cet ordre : `typo-da`, `micro`, `scroll-motion`, `3d-shaders` (du moins risqué au plus lourd). Saute un axe dont une passe est déjà fusionnée ou abandonnée (`pass.mjs list`). Charge le skill de l'axe (`pushup:typo-da`, `pushup:micro`, `pushup:scroll-motion`, `pushup:3d-shaders`) et suis-le jusqu'à la décision.

Entre deux passes, rappelle la note actuelle et demande : continuer avec l'axe suivant (recommandé), ou s'arrêter là pour aujourd'hui (l'état est gardé, `/pushup` reprendra ici).

Quand tous les axes sont traités : `set phase '"controle"'`.

## 7. Phase 5 : Contrôle final

Sur la branche cible, après la dernière fusion.

1. Charge le skill `pushup:review`, usage « contrôle final » (`check-guardrails.mjs --tout`, relecture, captures finales avec le préfixe `final` dans `.pushup/captures/99-final`, série normale et `--reduit`).
2. Lance l'agent `pushup:design-critic` (outil Agent) en lui donnant seulement : les chemins des captures `avant` du scan et `final`, le chemin de `.pushup/direction.md`, le chemin `${CLAUDE_PLUGIN_ROOT}/references/grille-notation.md` et l'ambiance. Ne lui transmets ni les options écartées ni ton raisonnement. Sans captures, saute l'agent et dis-le.
3. Écris sa réponse dans `.pushup/rapport/critique.md`.
4. Un bloquant (script ou critique) : ouvre une passe `correctif` (`pass.mjs open --axe correctif`), corrige, vérifie, fusionne après accord, jamais de correction directe sur la branche cible. Les constats majeurs et mineurs sont proposés à la personne, qui choisit lesquels traiter dans cette même passe.
5. Note finale : celle de `design-critic` quand il a tourné (regard indépendant : tu notes trop généreusement ton propre travail), sinon la tienne. Si la critique ne note pas certains critères faute de les voir sur captures, ramène sa note sur 100 et dis-le. `state.mjs set notes.actuelle <N>`, puis `set phase '"recap"'`.

## 8. Phase 6 : Récap

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/report.mjs"`, puis donne le chemin de `.pushup/rapport/index.html` (il s'ouvre dans le navigateur, hors ligne).
2. En cinq lignes au plus : note de départ et note finale, passes gardées, poids ajouté, dépendances ajoutées, crédits des recettes dérivées.
3. Branches : `pass.mjs cleanup` (aperçu). Montre la liste et demande si on la supprime ; les branches abandonnées contiennent des essais qui disparaîtront. `conservees` liste les branches `pushup/…` que cette série de passes n'a pas créées : Pushup n'y touche pas. Sur oui seulement : `pass.mjs cleanup --confirme`.
4. Rappelle que rien n'a été publié ni poussé : le site est prêt localement, sur la branche cible. Publier ou déployer reste une décision de la personne.
5. `set phase '"termine"'`, puis demande si la preview doit rester allumée. Sur non : `preview.mjs stop`.

Un `/pushup` lancé sur un état `termine` propose : une nouvelle série de passes (retour en phase intentions, l'historique est gardé) ou rien.

## Reprise en cours de phase

Selon `phase` :

- `scan` → § 3 ;
- `intentions` → § 4, en sautant les réponses déjà enregistrées ;
- `direction` → § 5. Si une passe `direction` est ouverte, `pass.mjs list` montre sa branche ; place-toi dessus (`git switch <branche>`) et reprends à l'étape « Montrer » du skill direction ;
- `passes` → § 6. Si une passe est ouverte, place-toi sur sa branche et reprends le skill de son axe à l'étape « Vérifier » de la procédure de passe ;
- `controle` → § 7 ; `recap` → § 8 ; `termine` → voir la fin du § 8.

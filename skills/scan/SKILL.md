---
name: scan
description: Phase de scan du wizard Pushup. Lance la preview locale du site, prend les captures, note le design sur 100 et nomme les trois faiblesses principales. Chargé par le skill pushup, pas en direct.
user-invocable: false
---

# Pushup : scan

Prérequis : l'état Pushup existe et `phase` vaut `scan`. Sinon, retourne au wizard `/pushup`.

## 1. Preview

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/preview.mjs" start
```

- Si la commande de preview vient de l'état et diffère de la détection, passe-la : `start --commande "<commande>"`.
- Site déjà servi par un autre outil (WordPress avec Local, MAMP, XAMPP, Docker) ou type `url` détecté : demande l'adresse locale et branche-toi dessus avec `start --url <adresse>` ; Pushup ne lance ni n'arrête ce serveur.
- `ok: true` → donne l'URL à la personne : « Ton site tourne ici : <url>. Ouvre-le dans ton navigateur. »
- `ok: false` → montre la fin du journal (`journal_fin`) en deux ou trois lignes utiles, explique la cause probable, propose une correction (installer les dépendances, autre commande). Trois essais au plus, puis arrête-toi et demande.

## 2. Captures

Si `outils.captures` vaut true :

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/capture.mjs" shoot --data "${CLAUDE_PLUGIN_DATA}" --url <url> --out .pushup/captures/00-scan --prefixe avant --pages "<pages>"
```

- Pages : `accueil` et au plus quatre pages principales tirées de la détection, **sans « / » initial** (`--pages "accueil,a-propos/,contact/"`). Sous Windows, Git Bash transforme un argument qui commence par « / » en chemin disque.
- Lis toi-même les captures (outil de lecture d'image) : desktop d'abord, puis mobile.
- Les erreurs console relevées comptent dans la note de robustesse. Un `debordements` non vide dès le scan est une faiblesse à nommer (le site d'origine déborde déjà en mobile).
- Code 2 ou échec : transmets la `consigne` s'il y en a une, puis passe en mode « à l'œil ».

Mode « à l'œil » (sans captures) : demande à la personne de parcourir le site et de choisir, parmi une liste, ce qui la gêne le plus (aspect daté, trop vide, trop chargé, aucun mouvement, typo banale, couleurs fades, mobile cassé, lenteur). Complète par la lecture du code : styles globaux, polices chargées, animations présentes, dépendances.

## 3. Lecture du code

Toujours, même avec captures :

- polices réellement chargées, palette et variables CSS, échelle typographique ;
- animations existantes (CSS, GSAP, Motion, Lenis, Three.js) et leur garde `prefers-reduced-motion` ;
- dépendances lourdes déjà présentes ;
- signaux bloquants à signaler tout de suite : contenu masqué par `opacity: 0` sans garde, `transition: all`, smooth-scroll sur mobile.

## 4. Note et faiblesses

Applique `${CLAUDE_PLUGIN_ROOT}/references/grille-notation.md`. À ce stade, aucune ambiance n'est encore choisie : note par rapport à un site soigné de son secteur.

Écris `.pushup/rapport/00-scan.md` :

```markdown
# Scan Pushup : <date>

- Site : <racine> · famille <famille> · preview <url>
- Note de départ : <N>/100

| Critère | Note | Constat |
|---|---|---|
| … | …/15 | une phrase |

## Trois faiblesses principales
1. …
2. …
3. …

## Signaux techniques
- …

## Captures
- liste des fichiers, ou « validation à l'œil »
```

Puis :

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" set notes '{"depart": <N>, "actuelle": <N>}'
node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" set phase '"intentions"'
```

Présente à la personne la note et les trois faiblesses, en langage simple, sans le tableau complet sauf si elle le demande.

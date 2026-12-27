---
name: direction
description: Phase direction artistique du wizard Pushup. Trois directions réellement différentes appliquées au vrai site derrière ?variant=a|b|c, choix de la personne, nettoyage, validation et fusion, puis écriture de direction.md. Chargé par le skill pushup, pas en direct.
user-invocable: false
---

# Pushup : direction artistique

Prérequis : `phase` vaut `direction` et les intentions sont enregistrées. Lis-les : `state.mjs get intentions`.

Scripts : `node "${CLAUDE_PLUGIN_ROOT}/scripts/<script>.mjs" …` depuis la racine du site.

## 0. Charte stricte : direction dérivée

Si `intentions.contraintes` contient « charte stricte » : pas de variantes.

1. Lis l'existant (variables CSS, polices, couleurs, logos).
2. Écris `.pushup/direction.md` (format au § 6) en décrivant la charte telle qu'elle est.
3. Fais-la valider en une question.
4. Lance `state.mjs set direction '{"statut": "derivee", "choix": null}'` puis `state.mjs set phase '"passes"'`.

Fin de la phase.

## 1. Ouvrir la passe

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/pass.mjs" open --axe direction
node "${CLAUDE_PLUGIN_ROOT}/scripts/state.mjs" set direction '{"statut": "a-choisir", "choix": null}'
```

Tu es maintenant sur `pushup/NN-direction`. Toutes les écritures se font là.

## 2. Concevoir trois directions

Chaque direction est une fiche :

- nom court et trois adjectifs ;
- palette : fond, texte, accent, plus une ou deux nuances, en hexadécimal, avec un contraste AA vérifié pour le texte ;
- paire typographique : titre et texte, polices libres, et l'échelle (taille du H1 en desktop et en mobile) ;
- grille et rythme : largeur de contenu, marges, espacement des sections ;
- un détail signature : grain, filet, capitales espacées, cadre…

Règles :

- **Réellement différentes.** Pas trois nuances d'une même idée. Varie au moins deux axes forts entre chaque fiche : clair ou sombre, serif ou sans, dense ou aéré, sage ou expressif.
- Toutes respectent l'ambiance demandée et les contraintes (couleurs ou logo imposés).
- Pas de texte en dégradé, pas de violet par défaut, pas d'Inter partout : évite les marqueurs du « site fait par IA ».
- Contenu, textes et structure inchangés : seuls l'apparence, la typographie et les espacements bougent.

## 3. Mettre en place `?variant=`

Suis `${CLAUDE_PLUGIN_ROOT}/references/variantes.md` à la lettre : script de tête, trois feuilles préfixées, polices auto-hébergées, marqueurs.

Commit : `commit.mjs --message "pushup: trois variantes de direction"`.

## 4. Montrer

1. `preview.mjs start`, puis donne les quatre URL : sans paramètre (original), `?variant=a`, `?variant=b`, `?variant=c`. Le sélecteur flottant permet de passer de l'une à l'autre.
2. Si `outils.captures` vaut true : une capture par variante, pages sans « / » initial.
   `capture.mjs shoot --data "${CLAUDE_PLUGIN_DATA}" --url <url> --out .pushup/captures/NN-direction --prefixe <x> --pages "?variant=<x>"`.
   Lis les captures desktop et mobile toi-même. `debordements` doit être vide pour chaque variante (sinon : corrige l'élément nommé, souvent le `h1`, voir « Titres longs et mobile » dans `variantes.md`). Corrige aussi ce qui casse à l'œil (texte illisible) avant de montrer.
3. Présente les trois fiches en une ligne chacune.
4. Demande, avec un choix fermé :
   - A, B ou C ;
   - mélanger (la personne précise, par exemple « la typo de B avec les couleurs de A ») ;
   - relancer trois nouvelles directions (une seule fois).

Mélange : crée la variante dans la feuille de la lettre la plus proche, montre-la, et redemande. Chaque ajustement appelle d'abord `pass.mjs boucle`. Si `limite_atteinte` vaut true, propose seulement : garder l'état actuel, ou abandonner la passe.

## 5. Nettoyer, valider, fusionner

1. Applique le « Nettoyage après le choix » de `variantes.md`. Contrôle : `git grep -n "pushup-variant\|pushup:variantes"` ne renvoie rien.
2. Commit : `commit.mjs --message "pushup: direction <x> retenue"`.
3. Relance la preview **sans paramètre**. Prends les captures `apres` si les captures sont actives. Montre-les, comparées aux captures `avant` du scan.
4. Relis `${CLAUDE_PLUGIN_ROOT}/references/garde-fous.md`, points 1, 7 et 8 (contenu visible, budget, accessibilité). Un échec se corrige sur la branche avant de demander.
5. Demande : « Je fusionne cette direction dans <branche cible> ? »
   - **Oui** : `pass.mjs merge --message "variante <x> « <nom court> »"`, puis `state.mjs set direction '{"statut": "retenue", "choix": "<x>"}'`.
   - **Ajuster** : `pass.mjs boucle`, corrige, revient au point 3.
   - **Abandonner** : `pass.mjs abandon --commit-brouillon`. Explique que le site est revenu à l'identique et que la passe est rangée sous `pushup/abandon/…`. Puis propose de relancer une direction ou de passer directement aux axes, en gardant la charte actuelle (direction dérivée, § 0).

## 6. `direction.md`

Écris `.pushup/direction.md` ; toutes les passes suivantes s'y conforment :

```markdown
# Direction retenue : <nom court>

- Adjectifs : …
- Palette : fond #…, texte #…, accent #…, nuances …
- Typographie : titres « … » (graisses), texte « … » ; H1 … px desktop / … px mobile
- Grille : contenu … px max, marges …, sections espacées de …
- Signature : …
- Interdits : … (ce qui trahirait cette direction)
- Fichier : <chemin de pushup-direction.css>
```

Puis `state.mjs set phase '"passes"'`.

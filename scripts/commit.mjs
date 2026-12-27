#!/usr/bin/env node
// Enregistre tous les changements du site dans un commit, sans jamais y mettre un
// fichier sensible (.env, clés, identifiants) ni node_modules.
//
//   node commit.mjs --message "<message>" [--root <site>]
//
// Un `git add -A` seul prendrait un .env que le site n'ignore pas. Ici, un fichier
// sensible non suivi est d'abord écarté dans .git/info/exclude : la règle reste sur
// l'ordinateur, vaut pour toutes les branches et ne modifie aucun fichier du site.
// Un fichier sensible que Git suit déjà arrête tout (code 5) : la personne décide.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs, siteRoot, git, print, fail, estLance } from './lib.mjs';

const EXEMPLE = /\.(example|exemple|sample|template|dist|defaults?)$/i;
const SENSIBLE = [
  /^\.env(\..+)?$/i, /^\.dev\.vars$/i, /\.(pem|key|p12|pfx|jks|keystore|kdbx)$/i, /^id_(rsa|dsa|ecdsa|ed25519)$/i,
  /^(credentials|secrets?|service[-_]?account.*)\.(json|ya?ml|toml)$/i, /^\.(htpasswd|netrc|pgpass)$/i, /^wp-config\.php$/i,
];

export function estSensible(chemin) {
  const nom = chemin.split('/').pop();
  return !EXEMPLE.test(nom) && SENSIBLE.some((re) => re.test(nom));
}

/** Changements en cours, à la racine du dépôt : { etat, chemin }, « ?? » = non suivi. */
function changements(top) {
  const r = git(top, ['status', '--porcelain', '-z', '-uall']);
  if (!r.ok) fail(`statut Git : ${r.err}`);
  const champs = r.brut.split('\0').filter(Boolean);
  const out = [];
  for (let i = 0; i < champs.length; i++) {
    out.push({ etat: champs[i].slice(0, 2), chemin: champs[i].slice(3) });
    if (/[RC]/.test(champs[i].slice(0, 2))) i++; // ancien nom d'un fichier renommé
  }
  return out;
}

/** Ligne de .gitignore qui désigne exactement ce chemin. */
const ligneExacte = (chemin) => '/' + chemin.replace(/[\\*?[\]]/g, '\\$&').replace(/ $/, '\\ ');

/** Prépare tous les changements (git add), fichiers sensibles et node_modules écartés. */
export function ajouterTout(root) {
  const rt = git(root, ['rev-parse', '--show-toplevel']);
  if (!rt.ok) fail('pas un dépôt Git');
  const top = rt.out;
  const lignes = [];
  let liste = changements(top);
  const suivis = liste.filter((c) => c.etat !== '??' && !c.etat.includes('D') && estSensible(c.chemin)).map((c) => c.chemin);
  if (suivis.length) {
    fail(`Git suit déjà un fichier sensible qui a changé : ${suivis.join(', ')}. Rien n'a été enregistré.`, 5, {
      fichiers: suivis,
      consigne: 'expliquer le risque, puis, avec accord, le retirer du suivi sans l\'effacer du disque : git rm --cached -- <fichier>',
    });
  }
  const nonSuivis = liste.filter((c) => c.etat === '??').map((c) => c.chemin);
  if (nonSuivis.some((c) => /(^|\/)node_modules\//.test(c))) lignes.push('node_modules/');
  const ecartes = nonSuivis.filter((c) => !/(^|\/)node_modules\//.test(c) && estSensible(c));
  lignes.push(...ecartes.map(ligneExacte));
  if (lignes.length) {
    const exclude = resolve(top, git(top, ['rev-parse', '--git-path', 'info/exclude']).out);
    mkdirSync(dirname(exclude), { recursive: true });
    const avant = existsSync(exclude) ? readFileSync(exclude, 'utf8') : '';
    appendFileSync(exclude, `${avant && !avant.endsWith('\n') ? '\n' : ''}# Pushup : jamais enregistrés\n${lignes.join('\n')}\n`, 'utf8');
    // Une règle « !.env » du site l'emporterait : on relit avant d'ajouter quoi que ce soit.
    liste = changements(top);
    const restants = liste.filter((c) => c.etat === '??' && (estSensible(c.chemin) || /(^|\/)node_modules\//.test(c.chemin))).map((c) => c.chemin);
    if (restants.length) fail(`impossible d'écarter ${restants.slice(0, 5).join(', ')} : une règle du .gitignore les réintègre. Rien n'a été enregistré.`, 5, { fichiers: restants.slice(0, 20) });
  }
  const r = git(top, ['add', '-A']);
  if (!r.ok) fail(`ajout des fichiers : ${r.err}`);
  return { ecartes: [...(lignes.includes('node_modules/') ? ['node_modules/'] : []), ...ecartes], fichiers: liste.length };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = siteRoot(args);
  if (typeof args.message !== 'string' || !args.message.trim()) fail('--message "<message>" requis');
  const { ecartes, fichiers } = ajouterTout(root);
  if (!fichiers) return print({ ok: true, commit: null, fichiers: 0, ecartes, message: 'rien à enregistrer' });
  const r = git(root, ['commit', '-m', args.message.trim()]);
  if (!r.ok) fail(`commit : ${r.err || r.out}`);
  print({ ok: true, commit: git(root, ['rev-parse', 'HEAD']).out, fichiers, ecartes });
}

if (estLance(import.meta.url)) main();

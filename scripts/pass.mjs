#!/usr/bin/env node
// Cycle de vie Git d'une passe Pushup. Jamais de reset, stash, rebase, clean ni push.
// Une passe abandonnée est renommée, pas effacée. Seul `cleanup --confirme` supprime
// des branches, et seulement celles que l'état attribue à une passe de Pushup.
//
//   node pass.mjs open    --axe <direction|typo-da|scroll-motion|micro|3d-shaders|correctif>
//   node pass.mjs boucle                       incrémente le compteur d'ajustements
//   node pass.mjs sync                         fusionne la branche cible dans la passe
//   node pass.mjs merge   --message "<résumé>" fusionne la passe dans la branche cible
//   node pass.mjs abandon [--commit-brouillon] range la passe sous pushup/abandon/
//   node pass.mjs undo    [--confirme]         annule la dernière passe fusionnée (revert)
//   node pass.mjs cleanup [--confirme]         liste puis supprime les branches pushup/ terminées
//   node pass.mjs list
//
// Toutes les commandes acceptent --root <site>. Sortie JSON.
import { existsSync } from 'node:fs';
import { parseArgs, siteRoot, statePath, readJson, writeJson, git, print, fail } from './lib.mjs';
import { validate, AXES } from './state.mjs';
import { ajouterTout } from './commit.mjs';

const PASS_AXES = ['direction', ...AXES, 'correctif'];
const MAX_BOUCLES = 3;

const args = parseArgs(process.argv.slice(2));
const root = siteRoot(args);
const cmd = args._[0];

function load() {
  const file = statePath(root);
  if (!existsSync(file)) fail('aucun état Pushup dans ce site : lancer /pushup', 3);
  let s;
  try { s = readJson(file); } catch (e) { fail(`state.json illisible : ${e.message}`); }
  const errs = validate(s);
  if (errs.length) fail('état invalide', 1, { details: errs });
  return s;
}

function save(s) {
  const errs = validate(s);
  if (errs.length) fail('état invalide, rien n\'a été écrit', 1, { details: errs });
  writeJson(statePath(root), s);
}

function must(r, what) {
  if (!r.ok) fail(`${what} : ${r.err || r.out}`);
  return r.out;
}

const branch = () => must(git(root, ['rev-parse', '--abbrev-ref', 'HEAD']), 'branche courante');
const dirty = () => must(git(root, ['status', '--porcelain']), 'statut Git');
const head = () => must(git(root, ['rev-parse', 'HEAD']), 'HEAD');
const branchExists = (b) => git(root, ['rev-parse', '--verify', '--quiet', `refs/heads/${b}`]).ok;
const openPass = (s) => s.passes.find((p) => p.statut === 'ouverte');
const conflicts = () => git(root, ['diff', '--name-only', '--diff-filter=U']).out.split('\n').filter(Boolean);
const now = () => new Date().toISOString();

function requireClean(context) {
  const d = dirty();
  if (d) fail(`des fichiers ne sont pas enregistrés (${context}) : les commiter d'abord`, 1, { fichiers: d.split('\n') });
}

function nextId(s, axe) {
  const n = s.passes.reduce((m, p) => Math.max(m, Number(p.id.slice(0, 2)) || 0), 0) + 1;
  if (n > 99) fail('99 passes atteintes');
  return `${String(n).padStart(2, '0')}-${axe}`;
}

const s = load();
const target = s.branche_cible;

switch (cmd) {
  case 'open': {
    const axe = args.axe;
    if (!PASS_AXES.includes(axe)) fail(`--axe parmi ${PASS_AXES.join(', ')}`);
    const cur = openPass(s);
    if (cur) fail(`la passe « ${cur.id} » est déjà ouverte : la fusionner ou l'abandonner d'abord`, 1, { passe: cur });
    if (branch() !== target) fail(`ouvrir une passe depuis la branche cible « ${target} » (git switch ${target})`);
    requireClean('avant d\'ouvrir une passe');
    const id = nextId(s, axe);
    const b = `pushup/${id}`;
    if (branchExists(b)) fail(`la branche ${b} existe déjà`);
    must(git(root, ['switch', '-c', b]), 'création de la branche');
    const p = { id, axe, statut: 'ouverte', branche: b, base: head(), boucles: 0, ouverte_le: now() };
    s.passes.push(p);
    save(s);
    print({ ok: true, passe: p });
    break;
  }

  case 'boucle': {
    const p = openPass(s);
    if (!p) fail('aucune passe ouverte');
    p.boucles = (p.boucles || 0) + 1;
    save(s);
    print({ ok: true, passe: p.id, boucles: p.boucles, max: MAX_BOUCLES, limite_atteinte: p.boucles >= MAX_BOUCLES });
    break;
  }

  case 'sync': {
    const p = openPass(s);
    if (!p) fail('aucune passe ouverte');
    if (branch() !== p.branche) fail(`se placer sur ${p.branche} d'abord`);
    requireClean('avant de synchroniser');
    const r = git(root, ['merge', '--no-ff', '--no-edit', target]);
    if (!r.ok) {
      const files = conflicts();
      if (files.length) {
        print({ ok: false, conflits: files, consigne: 'résoudre chaque conflit selon l\'intention des deux côtés, montrer le résultat, puis git add <fichiers> et git commit --no-edit' });
        process.exit(4);
      }
      fail(`synchronisation : ${r.err}`);
    }
    print({ ok: true, passe: p.id, sortie: r.out.split('\n').slice(-3).join('\n') });
    break;
  }

  case 'merge': {
    const p = openPass(s);
    if (!p) fail('aucune passe ouverte');
    if (typeof args.message !== 'string' || !args.message.trim()) fail('--message "<résumé de ce qui est gardé>" requis');
    if (branch() !== p.branche) fail(`se placer sur ${p.branche} d'abord`);
    requireClean('sur la branche de passe');
    const ahead = Number(must(git(root, ['rev-list', '--count', `${target}..${p.branche}`]), 'comparaison'));
    if (ahead === 0) fail('la passe ne contient aucun commit : rien à fusionner (l\'abandonner plutôt)');
    must(git(root, ['switch', target]), `retour sur ${target}`);
    const r = git(root, ['merge', '--no-ff', '-m', `pushup: ${p.axe}, ${args.message.trim()}`, p.branche]);
    if (!r.ok) {
      git(root, ['merge', '--abort']);
      git(root, ['switch', p.branche]);
      fail('conflit à la fusion : fusion annulée, retour sur la passe. Lancer `pass.mjs sync`, résoudre, refaire une preview, puis fusionner.', 4);
    }
    p.statut = 'fusionnee';
    p.merge = head();
    p.message = args.message.trim();
    p.fermee_le = now();
    save(s);
    print({ ok: true, passe: p.id, merge: p.merge, branche_courante: target });
    break;
  }

  case 'abandon': {
    const p = openPass(s);
    if (!p) fail('aucune passe ouverte');
    const cur = branch();
    if (cur !== p.branche && cur !== target) fail(`se placer sur ${p.branche} ou ${target} d'abord`);
    if (dirty()) {
      if (cur !== p.branche || !args['commit-brouillon']) fail('des fichiers ne sont pas enregistrés : relancer avec --commit-brouillon pour les garder dans la passe abandonnée', 1, { fichiers: dirty().split('\n') });
      // `fichiers` vaut 0 quand il ne restait que des fichiers sensibles, écartés.
      if (ajouterTout(root).fichiers) must(git(root, ['commit', '-m', `pushup: brouillon de ${p.id} (abandonné)`]), 'commit du brouillon');
    }
    if (cur !== target) must(git(root, ['switch', target]), `retour sur ${target}`);
    const archived = `pushup/abandon/${p.id}`;
    if (branchExists(archived)) fail(`${archived} existe déjà`);
    must(git(root, ['branch', '-m', p.branche, archived]), 'archivage de la branche');
    p.statut = 'abandonnee';
    p.branche = archived;
    p.fermee_le = now();
    save(s);
    print({ ok: true, passe: p.id, archivee_sous: archived, branche_courante: target });
    break;
  }

  case 'undo': {
    if (openPass(s)) fail('une passe est ouverte : la fusionner ou l\'abandonner avant d\'annuler');
    if (branch() !== target) fail(`se placer sur ${target} d'abord`);
    requireClean('avant d\'annuler');
    const merged = s.passes.filter((p) => p.statut === 'fusionnee' && p.merge);
    const last = merged.at(-1);
    if (!last) fail('aucune passe fusionnée à annuler');
    if (!git(root, ['merge-base', '--is-ancestor', last.merge, 'HEAD']).ok) fail(`le commit ${last.merge.slice(0, 7)} n'est plus dans ${target}`);
    if (!args.confirme) {
      const files = must(git(root, ['diff', '--name-only', `${last.merge}^1`, last.merge]), 'fichiers de la passe');
      print({ ok: true, apercu: true, passe: last.id, message: last.message, fichiers: files.split('\n').filter(Boolean), consigne: 'demander confirmation, puis relancer avec --confirme' });
      break;
    }
    const r = git(root, ['revert', '-m', '1', '--no-edit', last.merge]);
    if (!r.ok) {
      git(root, ['revert', '--abort']);
      fail('l\'annulation crée un conflit avec des changements plus récents : revert abandonné, rien n\'a changé', 4, { detail: r.err });
    }
    last.statut = 'annulee';
    last.revert = head();
    last.annulee_le = now();
    save(s);
    print({ ok: true, passe: last.id, revert: last.revert });
    break;
  }

  case 'cleanup': {
    if (openPass(s)) fail('une passe est ouverte : la terminer avant de nettoyer');
    if (branch() !== target) fail(`se placer sur ${target} d'abord`);
    const lines = (out) => out.split(/\r?\n/).filter(Boolean);
    const all = lines(must(git(root, ['branch', '--list', 'pushup/*', '--format=%(refname:short)']), 'branches'));
    const merged = new Set(lines(must(git(root, ['branch', '--merged', target, '--list', 'pushup/*', '--format=%(refname:short)']), 'branches fusionnées')));
    // Une branche pushup/… que l'état ne connaît pas vient d'ailleurs : on la signale, on n'y touche pas.
    const connues = new Set(s.passes.map((p) => p.branche));
    const plan = all.filter((b) => connues.has(b)).map((b) => ({ branche: b, fusionnee: merged.has(b) }));
    const conservees = all.filter((b) => !connues.has(b));
    if (!args.confirme) { print({ ok: true, apercu: true, branches: plan, conservees, consigne: 'montrer la liste, demander confirmation, puis relancer avec --confirme' }); break; }
    const done = [];
    for (const { branche: b, fusionnee } of plan) {
      // Fusionnée : suppression sûre (-d). Abandonnée : son contenu n'existe que là (-D), d'où la confirmation.
      const r = git(root, ['branch', fusionnee ? '-d' : '-D', b]);
      done.push({ branche: b, supprimee: r.ok, erreur: r.ok ? undefined : r.err });
    }
    print({ ok: done.every((d) => d.supprimee), branches: done, conservees });
    break;
  }

  case 'list':
    print({ ok: true, branche_cible: target, branche_courante: branch(), passes: s.passes });
    break;

  default:
    fail('commande inconnue : open | boucle | sync | merge | abandon | undo | cleanup | list');
}

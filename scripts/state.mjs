#!/usr/bin/env node
// Lecture, écriture et validation de .pushup/state.json dans le site.
//
//   node state.mjs init --branche main [--root <site>]
//   node state.mjs get [chemin.pointe] [--root <site>]
//   node state.mjs set <chemin.pointe> <valeur JSON ou texte> [--root <site>]
//   node state.mjs set <chemin.pointe> --fichier <valeur.json> [--root <site>]
//   node state.mjs validate [--root <site>]
//
// Toute écriture est validée ; un état invalide n'est jamais enregistré.
// PowerShell 5.1 retire les guillemets doubles des arguments : un texte simple est
// donc accepté sans guillemets, et un objet ou une liste se passe par --fichier.
import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs, siteRoot, statePath, readJson, writeJson, print, fail, estLance, STATE_DIR } from './lib.mjs';

export const PHASES = ['preparation', 'scan', 'intentions', 'direction', 'passes', 'controle', 'recap', 'termine'];
export const AXES = ['typo-da', 'scroll-motion', 'micro', '3d-shaders'];
export const NIVEAUX = ['subtil', 'affirme', 'spectaculaire'];
export const STATUTS = ['ouverte', 'fusionnee', 'abandonnee', 'annulee'];
export const FAMILLES = ['html', 'react', 'vue', 'svelte', 'astro', 'autre'];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function validate(s) {
  const e = [];
  if (!isObj(s)) return ['état : objet attendu'];
  if (s.version !== 1) e.push('version : 1 attendu');
  if (typeof s.branche_cible !== 'string' || !s.branche_cible) e.push('branche_cible : texte non vide attendu');
  if (!PHASES.includes(s.phase)) e.push(`phase : une de ${PHASES.join(', ')}`);
  if (s.famille !== null && s.famille !== undefined && !FAMILLES.includes(s.famille)) e.push(`famille : une de ${FAMILLES.join(', ')}`);
  if (s.preview !== undefined && s.preview !== null) {
    if (!isObj(s.preview)) e.push('preview : objet attendu');
    else if (s.preview.port !== undefined && s.preview.port !== null && !Number.isInteger(s.preview.port)) e.push('preview.port : entier attendu');
  }
  if (!isObj(s.outils)) e.push('outils : objet attendu');
  else for (const [k, v] of Object.entries(s.outils)) if (typeof v !== 'boolean') e.push(`outils.${k} : booléen attendu`);
  if (s.intentions !== undefined && s.intentions !== null) {
    const it = s.intentions;
    if (!isObj(it)) e.push('intentions : objet attendu');
    else {
      if (it.axes !== undefined) {
        if (!isObj(it.axes)) e.push('intentions.axes : objet attendu');
        else for (const [k, v] of Object.entries(it.axes)) {
          if (!AXES.includes(k)) e.push(`intentions.axes.${k} : axe inconnu`);
          if (!NIVEAUX.includes(v)) e.push(`intentions.axes.${k} : niveau parmi ${NIVEAUX.join(', ')}`);
        }
      }
      for (const k of ['ambiance', 'perimetre', 'contraintes']) {
        if (it[k] !== undefined && !(Array.isArray(it[k]) && it[k].every((x) => typeof x === 'string'))) e.push(`intentions.${k} : liste de textes attendue`);
      }
      if (it.reference !== undefined && it.reference !== null && typeof it.reference !== 'string') e.push('intentions.reference : texte ou null');
      if (it.budget !== undefined) {
        if (!isObj(it.budget)) e.push('intentions.budget : objet attendu');
        else for (const [k, v] of Object.entries(it.budget)) if (!(typeof v === 'number' && v > 0)) e.push(`intentions.budget.${k} : nombre positif attendu`);
      }
    }
  }
  if (s.direction !== undefined && s.direction !== null) {
    const d = s.direction;
    if (!isObj(d)) e.push('direction : objet attendu');
    else {
      if (!['a-choisir', 'retenue', 'derivee'].includes(d.statut)) e.push('direction.statut : a-choisir, retenue ou derivee');
      if (d.choix !== undefined && d.choix !== null && typeof d.choix !== 'string') e.push('direction.choix : texte ou null');
    }
  }
  if (!isObj(s.notes)) e.push('notes : objet attendu');
  else for (const k of ['depart', 'actuelle']) {
    const v = s.notes[k];
    if (v !== null && v !== undefined && !(Number.isInteger(v) && v >= 0 && v <= 100)) e.push(`notes.${k} : entier 0-100 ou null`);
  }
  if (!Array.isArray(s.passes)) e.push('passes : tableau attendu');
  else {
    let ouvertes = 0;
    const ids = new Set();
    s.passes.forEach((p, i) => {
      if (!isObj(p)) { e.push(`passes[${i}] : objet attendu`); return; }
      if (!/^\d{2}-[a-z0-9-]+$/.test(p.id || '')) e.push(`passes[${i}].id : format NN-nom`);
      if (ids.has(p.id)) e.push(`passes[${i}].id : doublon`);
      ids.add(p.id);
      if (!STATUTS.includes(p.statut)) e.push(`passes[${i}].statut : un de ${STATUTS.join(', ')}`);
      if (p.statut === 'ouverte') {
        ouvertes++;
        if (typeof p.branche !== 'string' || !p.branche.startsWith('pushup/')) e.push(`passes[${i}].branche : pushup/... attendu`);
      }
    });
    if (ouvertes > 1) e.push('passes : une seule passe ouverte à la fois');
  }
  return e;
}

export function initialState(branche) {
  return {
    version: 1,
    branche_cible: branche,
    phase: 'preparation',
    famille: null,
    preview: null,
    outils: { captures: false, pencil: false, figma: false, mcp_21st: false },
    intentions: null,
    direction: null,
    notes: { depart: null, actuelle: null },
    passes: [],
  };
}

function getPath(obj, path) {
  if (!path) return obj;
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (const k of keys.slice(0, -1)) {
    if (!isObj(o[k])) o[k] = {};
    o = o[k];
  }
  o[keys.at(-1)] = value;
}

/** Ajoute .pushup/ au .gitignore du site s'il n'y est pas. */
function ensureGitignore(root) {
  const gi = join(root, '.gitignore');
  const line = `${STATE_DIR}/`;
  const cur = existsSync(gi) ? readFileSync(gi, 'utf8') : '';
  if (cur.split(/\r?\n/).some((l) => l.trim() === line || l.trim() === STATE_DIR)) return false;
  appendFileSync(gi, `${cur && !cur.endsWith('\n') ? '\n' : ''}# Pushup\n${line}\n`, 'utf8');
  return true;
}

/** Valeur donnée à `set` : JSON, ou texte simple sans guillemets. */
function lireValeur(raw, fichier) {
  if (typeof fichier === 'string') {
    let texte;
    try { texte = readFileSync(fichier, 'utf8').replace(/^\uFEFF/, ''); } catch { fail(`--fichier illisible : ${fichier}`); }
    try { return JSON.parse(texte); } catch { fail(`--fichier : JSON valide attendu dans ${fichier}`); }
  }
  try { return JSON.parse(raw); } catch {}
  if (/^\s*[{["]/.test(raw)) {
    fail('valeur : JSON valide attendu. PowerShell 5.1 retire les guillemets doubles : écrire la valeur dans un fichier, puis relancer avec --fichier <valeur.json>');
  }
  return raw;
}

function save(root, s) {
  const errs = validate(s);
  if (errs.length) fail('état invalide, rien n\'a été écrit', 1, { details: errs });
  writeJson(statePath(root), s);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const [cmd, path, raw] = args._;
  const root = siteRoot(args);
  const file = statePath(root);

  if (cmd === 'init') {
    if (existsSync(file)) fail('un état Pushup existe déjà ; utiliser get pour reprendre', 1, { fichier: file });
    if (typeof args.branche !== 'string') fail('--branche <nom> requis');
    const s = initialState(args.branche);
    save(root, s);
    const gitignore = ensureGitignore(root);
    return print({ ok: true, fichier: file, gitignore_modifie: gitignore, etat: s });
  }

  let s;
  try { s = readJson(file); } catch (err) { fail(`state.json illisible : ${err.message}`); }
  if (s === undefined) fail('aucun état Pushup dans ce site', 3, { fichier: file });

  if (cmd === 'get') return print({ ok: true, valeur: getPath(s, path) });

  if (cmd === 'validate') {
    const errs = validate(s);
    return errs.length ? fail('état invalide', 1, { details: errs }) : print({ ok: true });
  }

  if (cmd === 'set') {
    if (!path || (raw === undefined && typeof args.fichier !== 'string')) fail('usage : set <chemin> <valeur JSON ou texte>, ou set <chemin> --fichier <valeur.json>');
    const value = lireValeur(raw, args.fichier);
    setPath(s, path, value);
    save(root, s);
    return print({ ok: true, chemin: path, valeur: value });
  }

  fail('commande inconnue : init | get | set | validate');
}

if (estLance(import.meta.url)) main();

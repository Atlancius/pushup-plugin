#!/usr/bin/env node
// Catalogue de recettes Pushup : validation, index et recherche.
//
//   node catalogue.mjs build                         valide catalogue/ et écrit catalogue/index.json
//   node catalogue.mjs check                         valide sans écrire (code 1 si erreur)
//   node catalogue.mjs search [--axe a] [--niveau n] [--niveau-max n] [--famille f] [--ambiance x,y]
//                             [--max-kb n] [--mobile faible|moyen|eleve] [--limite n]
//                             [--dir <dossier en plus>]...
//   node catalogue.mjs show <id> [--dir <dossier>]
//
// --dir ajoute un catalogue personnel (couche B). Ses recettes sont validées à la
// volée et marquées couche "B" ; elles ne sont jamais copiées dans le plugin.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname, basename, relative, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, writeJson, print, fail } from './lib.mjs';
import { convertirExterne } from './format-externe.mjs';

const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOGUE = join(PLUGIN_ROOT, 'catalogue');

export const AXES = ['typo-da', 'scroll-motion', 'micro', '3d-shaders'];
export const NIVEAUX = ['subtil', 'affirme', 'spectaculaire'];
export const FAMILLES = ['html', 'react', 'vue', 'svelte', 'astro'];
export const AMBIANCES = ['cinematique', 'editorial', 'organique', 'technique', 'luxe', 'ludique', 'brutal', 'minimal', 'chaleureux', 'futuriste'];
const COUTS = ['faible', 'moyen', 'eleve'];
const SECTIONS = ['## Résultat visé', "## Quand l'utiliser", '## Mise en œuvre', '## Pièges', '## Vérification'];
const REQUIRED = ['id', 'titre', 'axe', 'niveau', 'familles', 'ambiances', 'dependances', 'poids_js_kb', 'cout_mobile', 'reduced_motion', 'sans_js', 'licence', 'source'];

/** Sous-ensemble YAML : cle: valeur, "chaîne", [a, b], null, entier. */
function parseValue(raw) {
  const v = raw.trim();
  if (v === 'null' || v === '') return null;
  if (/^-?\d+$/.test(v)) return Number(v);
  if (v.startsWith('"') && v.endsWith('"')) return JSON.parse(v);
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim();
    return inner ? inner.split(',').map((x) => parseValue(x)) : [];
  }
  return v;
}

export function parseRecipe(text) {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { erreur: 'frontmatter absent ou mal délimité' };
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim()) continue;
    const i = line.indexOf(':');
    if (i < 1) return { erreur: `ligne de frontmatter invalide : ${line}` };
    try { meta[line.slice(0, i).trim()] = parseValue(line.slice(i + 1)); }
    catch { return { erreur: `valeur invalide : ${line}` }; }
  }
  return { meta, body: m[2] };
}

export function validateRecipe(meta, body, file) {
  const e = [];
  for (const k of REQUIRED) if (!(k in meta)) e.push(`champ manquant : ${k}`);
  const base = file.split(/[\\/]/).pop().replace(/\.md$/, '');
  if (meta.id !== base) e.push(`id « ${meta.id} » différent du nom de fichier « ${base} »`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.id || '')) e.push('id : kebab-case attendu');
  if (typeof meta.titre !== 'string' || !meta.titre) e.push('titre : texte attendu');
  if (!AXES.includes(meta.axe)) e.push(`axe : un de ${AXES.join(', ')}`);
  if (!NIVEAUX.includes(meta.niveau)) e.push(`niveau : un de ${NIVEAUX.join(', ')}`);
  if (!Array.isArray(meta.familles) || !meta.familles.length || meta.familles.some((f) => !FAMILLES.includes(f))) e.push(`familles : liste parmi ${FAMILLES.join(', ')}`);
  if (!Array.isArray(meta.ambiances) || meta.ambiances.length < 1 || meta.ambiances.some((a) => !AMBIANCES.includes(a))) e.push(`ambiances : liste parmi ${AMBIANCES.join(', ')}`);
  if (!Array.isArray(meta.dependances) || meta.dependances.some((d) => typeof d !== 'string')) e.push('dependances : liste de noms npm');
  if (!Number.isInteger(meta.poids_js_kb) || meta.poids_js_kb < 0) e.push('poids_js_kb : entier ≥ 0');
  if (!COUTS.includes(meta.cout_mobile)) e.push(`cout_mobile : un de ${COUTS.join(', ')}`);
  for (const k of ['reduced_motion', 'sans_js', 'licence']) if (typeof meta[k] !== 'string' || !meta[k]) e.push(`${k} : texte attendu`);
  let last = -1;
  for (const s of SECTIONS) {
    const i = body.indexOf(`\n${s}`);
    if (i < 0) e.push(`section manquante : ${s}`);
    else if (i < last) e.push(`section hors ordre : ${s}`);
    else last = i;
  }
  return e;
}

function listMd(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...listMd(p));
    else if (name.endsWith('.md') && !name.startsWith('--') && name.toLowerCase() !== 'readme.md') out.push(p);
  }
  return out;
}

function load(dir, couche) {
  const recettes = [];
  const erreurs = [];
  const pris = new Set();
  for (const file of listMd(dir)) {
    const raw = readFileSync(file, 'utf8');
    let parsed = parseRecipe(raw);
    const rel = relative(dir, file).split(sep).join('/');
    // Couche B : une recette au format externe est convertie à la volée. Deux fichiers de même
    // nom dans deux dossiers (« boutons/halo.md », « cartes/halo.md ») prennent le nom du dossier.
    if (couche === 'B' && (parsed.erreur || validateRecipe(parsed.meta, parsed.body, file).length)) {
      const nom = basename(file, '.md');
      const conv = convertirExterne(raw, file, pris.has(nom) ? { id: `${basename(dirname(file))}-${nom}` } : {});
      if (conv) {
        const p2 = parseRecipe(conv.text);
        if (!p2.erreur) { pris.add(p2.meta.id); recettes.push({ ...p2.meta, couche, fichier: file, converti: true }); continue; }
      }
    }
    if (parsed.erreur) { erreurs.push({ fichier: rel, couche, erreurs: [parsed.erreur] }); continue; }
    const errs = validateRecipe(parsed.meta, parsed.body, file);
    if (errs.length) { erreurs.push({ fichier: rel, couche, erreurs: errs }); continue; }
    pris.add(parsed.meta.id);
    recettes.push({ ...parsed.meta, couche, fichier: couche === 'A' ? `catalogue/${rel}` : file });
  }
  const ids = new Map();
  for (const r of recettes) {
    if (ids.has(r.id)) erreurs.push({ fichier: r.fichier, couche, erreurs: [`id en double avec ${ids.get(r.id)}`] });
    ids.set(r.id, r.fichier);
  }
  return { recettes, erreurs };
}

function extraDirs(args) {
  const raw = process.argv.slice(2);
  const dirs = [];
  for (let i = 0; i < raw.length; i++) if (raw[i] === '--dir' && raw[i + 1]) dirs.push(resolve(raw[++i]));
  return dirs.filter((d) => d && d !== resolve(''));
}

function all(args) {
  const a = load(CATALOGUE, 'A');
  const recettes = [...a.recettes];
  const erreurs = [...a.erreurs];
  for (const d of extraDirs(args)) {
    if (!existsSync(d)) { erreurs.push({ fichier: d, couche: 'B', erreurs: ['dossier introuvable'] }); continue; }
    const b = load(d, 'B');
    // Une recette déjà livrée avec Pushup (même id) garde sa version de la couche A.
    const known = new Set(recettes.map((r) => r.id));
    recettes.push(...b.recettes.filter((r) => !known.has(r.id)));
    erreurs.push(...b.erreurs);
  }
  return { recettes, erreurs };
}

const NIV_ORDRE = { subtil: 0, affirme: 1, spectaculaire: 2 };

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (cmd === 'build' || cmd === 'check') {
    const { recettes, erreurs } = load(CATALOGUE, 'A');
    if (erreurs.length) fail(`${erreurs.length} recette(s) invalide(s)`, 1, { erreurs });
    const parAxe = Object.fromEntries(AXES.map((x) => [x, recettes.filter((r) => r.axe === x).length]));
    if (cmd === 'build') {
      const index = recettes
        .map(({ fichier, couche, ...m }) => ({ ...m, fichier }))
        .sort((x, y) => x.axe.localeCompare(y.axe) || NIV_ORDRE[x.niveau] - NIV_ORDRE[y.niveau] || x.id.localeCompare(y.id));
      writeJson(join(CATALOGUE, 'index.json'), { version: 1, total: index.length, par_axe: parAxe, recettes: index });
    }
    return print({ ok: true, total: recettes.length, par_axe: parAxe });
  }

  if (cmd === 'search') {
    const { recettes, erreurs } = all(args);
    const amb = typeof args.ambiance === 'string' ? args.ambiance.split(',').map((x) => x.trim()).filter(Boolean) : [];
    const maxKb = args['max-kb'] !== undefined ? Number(args['max-kb']) : Infinity;
    const mobileMax = typeof args.mobile === 'string' ? COUTS.indexOf(args.mobile) : 2;
    let res = recettes.filter((r) =>
      (!args.axe || r.axe === args.axe)
      && (!args.niveau || r.niveau === args.niveau)
      && (!args['niveau-max'] || NIV_ORDRE[r.niveau] <= NIV_ORDRE[args['niveau-max']])
      && (!args.famille || r.familles.includes(args.famille))
      && r.poids_js_kb <= maxKb
      && COUTS.indexOf(r.cout_mobile) <= mobileMax);
    // Score : ambiances communes, puis couche B (catalogue personnel) en premier à égalité.
    res = res.map((r) => ({ r, score: amb.filter((a) => r.ambiances.includes(a)).length }))
      .sort((x, y) => y.score - x.score || (x.r.couche === 'B' ? -1 : 0) - (y.r.couche === 'B' ? -1 : 0) || x.r.poids_js_kb - y.r.poids_js_kb)
      .map(({ r, score }) => ({ id: r.id, titre: r.titre, axe: r.axe, niveau: r.niveau, ambiances: r.ambiances, score_ambiance: score, poids_js_kb: r.poids_js_kb, cout_mobile: r.cout_mobile, dependances: r.dependances, couche: r.couche, licence: r.licence, source: r.source, fichier: r.fichier }));
    const limite = Number(args.limite) || 10;
    // Un résultat vide se dit : la passe continue sans recette (references/passe.md, § 2).
    const message = res.length ? undefined
      : args.axe && !recettes.some((r) => r.axe === args.axe)
        ? `aucune recette pour l'axe ${args.axe} dans le catalogue : concevoir les options avec la section « Options sans recette » du skill de l'axe, et le dire à la personne`
        : 'aucune recette ne correspond à ces filtres : élargir la recherche, ou concevoir les options sans recette';
    return print({ ok: true, total: res.length, message, resultats: res.slice(0, limite), erreurs_catalogue: erreurs });
  }

  if (cmd === 'show') {
    const id = args._[1];
    if (!id) fail('usage : show <id>');
    const { recettes } = all(args);
    const r = recettes.find((x) => x.id === id);
    if (!r) fail(`recette introuvable : ${id}`, 3);
    const path = r.couche === 'A' ? join(PLUGIN_ROOT, r.fichier) : r.fichier;
    return print({ ok: true, recette: { id: r.id, couche: r.couche, licence: r.licence, source: r.source, chemin: path } });
  }

  fail('commande inconnue : build | check | search | show');
}

main();

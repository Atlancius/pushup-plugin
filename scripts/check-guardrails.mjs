#!/usr/bin/env node
// Contrôle statique des garde-fous Pushup sur les changements d'une passe.
//
//   node check-guardrails.mjs [--base <commit>] [--root <site>] [--tout]
//
// Sans --base : la base de la passe ouverte (state.json), sinon la branche cible.
// --tout : analyse tous les fichiers suivis, pas seulement le diff.
// Sortie JSON { ok, bloquants[], avertissements[] } ; code 1 s'il y a un bloquant.
//
// Ces contrôles attrapent les erreurs les plus fréquentes. Ils ne remplacent pas
// la relecture et les captures (références/garde-fous.md).
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { parseArgs, siteRoot, statePath, readJson, git, print, fail } from './lib.mjs';

const STYLE = new Set(['.css', '.scss', '.sass', '.less', '.pcss']);
const SCRIPT = new Set(['.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx']);
const MARKUP = new Set(['.html', '.htm', '.vue', '.svelte', '.astro']);
const LAYOUT_PROPS = ['width', 'height', 'top', 'left', 'right', 'bottom', 'margin', 'padding', 'margin-top', 'margin-left', 'padding-top', 'padding-left'];

const args = parseArgs(process.argv.slice(2));
const root = siteRoot(args);
const bloquants = [];
const avertissements = [];
const add = (list, regle, fichier, ligne, extrait, conseil) => list.push({ regle, fichier, ligne, extrait: extrait?.trim().slice(0, 160), conseil });

// ---------- périmètre ----------
let base = typeof args.base === 'string' ? args.base : null;
const state = readJson(statePath(root), null);
if (!base && state) {
  const open = (state.passes || []).find((p) => p.statut === 'ouverte');
  base = open?.base || state.branche_cible;
}
if (!git(root, ['rev-parse', '--is-inside-work-tree']).ok) fail('pas un dépôt Git');

// Code tiers copié dans le site (bibliothèques minifiées, dossiers vendor) : hors périmètre,
// il produirait des faux positifs et ce n'est pas du code écrit par la passe.
const VENDOR = /(^|\/)(node_modules|vendor|vendors|lib|libs|third[-_]party)\/|\.min\.(js|mjs|css)$|\.bundle\.js$/i;
const relevant = (f) => [...STYLE, ...SCRIPT, ...MARKUP].includes(extname(f).toLowerCase()) && !f.startsWith('.pushup/') && !VENDOR.test(f);
let files;
const added = new Map(); // fichier -> Set(numéros de lignes ajoutées)
if (args.tout || !base) {
  files = git(root, ['ls-files']).out.split('\n').filter(relevant);
  for (const f of files) added.set(f, null); // null = toutes les lignes
} else {
  const r = git(root, ['diff', '--name-only', '--diff-filter=AM', `${base}`, '--']);
  if (!r.ok) fail(`diff impossible depuis ${base} : ${r.err}`);
  const untracked = git(root, ['ls-files', '--others', '--exclude-standard']).out.split('\n').filter(Boolean);
  files = [...new Set([...r.out.split('\n'), ...untracked])].filter(Boolean).filter(relevant);
  for (const f of files) {
    if (untracked.includes(f)) { added.set(f, null); continue; }
    const d = git(root, ['diff', '-U0', base, '--', f]).out;
    const set = new Set();
    let n = 0;
    for (const line of d.split('\n')) {
      const h = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
      if (h) { n = Number(h[1]); continue; }
      if (line.startsWith('+') && !line.startsWith('+++')) set.add(n++);
      else if (!line.startsWith('-')) n++;
    }
    added.set(f, set);
  }
}

const isAdded = (f, ln) => { const s = added.get(f); return s === null || s?.has(ln); };
const texts = new Map(files.filter((f) => existsSync(join(root, f))).map((f) => [f, readFileSync(join(root, f), 'utf8')]));
const allText = [...texts.values()].join('\n');

// ---------- analyse CSS par imbrication ----------
// Repère chaque déclaration avec la pile de ses blocs englobants.
function cssDeclarations(text) {
  const out = [];
  const stack = [];
  let buf = '';
  let line = 1;
  let startLine = 1;
  let inComment = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!inComment && c === '/' && text[i + 1] === '*') { inComment = true; i++; continue; }
    if (inComment) { if (c === '*' && text[i + 1] === '/') { inComment = false; i++; } else if (c === '\n') line++; continue; }
    if (c === '\n') line++;
    if (c === '{') { stack.push(buf.trim()); buf = ''; startLine = line; continue; }
    if (c === ';' || c === '}') {
      const decl = buf.trim();
      if (decl && decl.includes(':')) out.push({ decl, line: startLine, stack: [...stack] });
      buf = '';
      startLine = line;
      if (c === '}') stack.pop();
      continue;
    }
    if (!buf.trim()) startLine = line;
    buf += c;
  }
  return out;
}

function styleBlocks(f, text) {
  if (STYLE.has(extname(f).toLowerCase())) return [{ text, offset: 0 }];
  const blocks = [];
  const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(text))) blocks.push({ text: m[1], offset: text.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1 });
  return blocks;
}

for (const [f, text] of texts) {
  for (const blk of styleBlocks(f, text)) {
    for (const d of cssDeclarations(blk.text)) {
      const ln = d.line + blk.offset;
      if (!isAdded(f, ln)) continue;
      const [prop, ...rest] = d.decl.split(':');
      const p = prop.trim().toLowerCase();
      const v = rest.join(':').trim().toLowerCase();
      const ctx = d.stack.join(' | ').toLowerCase();
      const inKeyframes = /@(-webkit-)?keyframes/.test(ctx);

      if ((p === 'transition' || p === 'transition-property') && /(^|[\s,])all([\s,]|$)/.test(v)) {
        add(bloquants, 'transition-all', f, ln, d.decl, 'lister les propriétés animées (transform, opacity)');
      }
      if ((p === 'transition' || p === 'transition-property') && LAYOUT_PROPS.some((lp) => new RegExp(`(^|[\\s,])${lp}([\\s,]|$)`).test(v))) {
        add(bloquants, 'propriete-de-mise-en-page-animee', f, ln, d.decl, 'animer transform à la place');
      }
      if (inKeyframes && LAYOUT_PROPS.includes(p)) {
        add(bloquants, 'propriete-de-mise-en-page-animee', f, ln, d.decl, 'animer transform à la place');
      }
      if (p === 'opacity' && /^0(\.0+)?\s*(!important)?$/.test(v) && !inKeyframes) {
        const guarded = /@supports[^|]*animation-timeline/.test(ctx) && /prefers-reduced-motion\s*:\s*no-preference/.test(ctx);
        const jsGated = /(\.js\b|\.is-|\[data-[a-z-]*(ready|anim|js)|html\.)/.test(ctx);
        if (guarded) continue;
        if (jsGated) add(avertissements, 'contenu-cache-conditionnel', f, ln, d.decl, 'vérifier que la classe est posée par JS après montage, et jamais en mouvement réduit');
        else add(bloquants, 'contenu-cache-sans-garde', f, ln, `${d.stack.at(-1) || ''} { ${d.decl} }`, 'masquer seulement sous @supports (animation-timeline: view()) + prefers-reduced-motion: no-preference, ou via une classe posée par JS');
      }
    }
  }
}

// ---------- analyse ligne à ligne (scripts, balisage, styles) ----------
for (const [f, text] of texts) {
  text.split('\n').forEach((line, i) => {
    const ln = i + 1;
    if (!isAdded(f, ln)) return;
    if (/fonts\.(googleapis|gstatic)\.com/.test(line)) add(bloquants, 'google-fonts-cdn', f, ln, line, 'auto-héberger la police en woff2 (RGPD)');
    if (/gsap\.(to|from|fromTo|set)\s*\(/.test(line) && /[{,]\s*(width|height|top|left|right|bottom|margin\w*|padding\w*)\s*:/.test(line)) {
      add(bloquants, 'propriete-de-mise-en-page-animee', f, ln, line, 'utiliser x, y, scale, opacity');
    }
    if (/oklch\(/i.test(line) && /gsap|ScrollTrigger/.test(text)) add(avertissements, 'couleur-oklch-avec-gsap', f, ln, line, 'GSAP interpole mal oklch : utiliser HEX, RGB ou HSL');
    if (/setTimeout\s*\(/.test(line) && /gsap|animation|transition/i.test(line)) add(avertissements, 'animation-minutee-par-settimeout', f, ln, line, 'utiliser la timeline ou les événements');
  });
}

// ---------- règles transverses sur les fichiers modifiés ----------
const addedText = [...texts.entries()].map(([f, t]) => t.split('\n').filter((_, i) => isAdded(f, i + 1)).join('\n')).join('\n');
const addsMotion = /@keyframes|animation\s*:|animation-name|animation-timeline|gsap\.|ScrollTrigger|new Lenis|startViewTransition|@view-transition/.test(addedText);
if (addsMotion && !/prefers-reduced-motion|matchMedia\s*\(\s*['"`]\(prefers-reduced-motion|gsap\.matchMedia/.test(allText)) {
  add(bloquants, 'mouvement-reduit-absent', '(passe)', null, null, 'ajouter un état final statique sous prefers-reduced-motion: reduce, ou gsap.matchMedia()');
}
if (/new Lenis\s*\(/.test(addedText)) {
  if (!/ScrollTrigger\.update/.test(allText)) add(bloquants, 'lenis-sans-pont-scrolltrigger', '(passe)', null, null, "lenis.on('scroll', ScrollTrigger.update) + gsap.ticker");
  if (!/min-width:\s*768|matchMedia\s*\(\s*['"`]\(min-width:\s*768/.test(allText)) add(bloquants, 'lenis-sur-mobile', '(passe)', null, null, 'activer Lenis seulement en (min-width: 768px) et sans mouvement réduit');
}
if (/SplitText|\.split\(\s*['"`]{2}\s*\)/.test(addedText) && !/sr-only|visually-hidden|aria-hidden|aria:\s*['"`]/.test(allText)) {
  add(avertissements, 'texte-decoupe-sans-copie-accessible', '(passe)', null, null, 'copie sr-only du texte entier + version découpée aria-hidden');
}
if (/from\s+['"`](three|@react-three\/fiber)['"`]|import\(\s*['"`](three|@react-three)/.test(addedText) && !/min-width:\s*768|pointer:\s*fine/.test(allText)) {
  add(avertissements, 'effet-lourd-sans-garde', '(passe)', null, null, 'monter la 3D seulement en (min-width: 768px) et (pointer: fine), avec un fallback statique');
}

// Restes du mécanisme de variantes, hors passe de direction ouverte.
const openPass = state ? (state.passes || []).find((p) => p.statut === 'ouverte') : null;
if (!openPass || openPass.axe !== 'direction') {
  const g = git(root, ['grep', '-n', '-I', '-E', 'pushup-variant|pushup:variantes', '--', '.', ':!.pushup']);
  if (g.ok && g.out) for (const l of g.out.split('\n').slice(0, 10)) add(bloquants, 'restes-variantes', l.split(':')[0], Number(l.split(':')[1]) || null, l.split(':').slice(2).join(':'), 'terminer le nettoyage décrit dans references/variantes.md');
}

const result = { ok: bloquants.length === 0, base: base || '(tout)', fichiers_analyses: files.length, bloquants, avertissements };
print(result);
process.exit(bloquants.length ? 1 : 0);

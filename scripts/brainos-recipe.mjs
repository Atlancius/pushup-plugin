#!/usr/bin/env node
// Convertit une recette au format BrainOS (frontmatter title/tldr/tags/source_url,
// sections Résultat visé, Stack, Mécanique…) au format de recette Pushup.
//
//   node brainos-recipe.mjs import --from <dossier _recipes> --selection <selection.json> --out <catalogue>
//   node brainos-recipe.mjs preview <fichier.md>          affiche la conversion sans écrire
//
// selection.json : [{ "fichier": "scrolltide-composants/card-folder.md", "axe": "micro",
//   "niveau": "affirme", "ambiances": ["ludique"], "familles": ["react"] }, …]
// Les champs absents sont déduits des tags et de la section Stack.
// catalogue.mjs utilise aussi convertBrainos() pour lire un catalogue personnel
// BrainOS à la volée (couche B).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, basename, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, print, fail } from './lib.mjs';

// Poids gzip approximatifs, en ko.
const PACKAGES = [
  ['@react-three/postprocessing', 15], ['@react-three/fiber', 45], ['@react-three/drei', 30], ['postprocessing', 20],
  ['three', 160], ['ogl', 25], ['gsap', 27], ['lenis', 5], ['framer-motion', 35], ['motion', 35], ['@use-gesture/react', 10],
  ['@react-spring/web', 20], ['react-spring', 20], ['matter-js', 25], ['@gsap/react', 1],
];
const AXE_TAGS = {
  '3d-shaders': ['webgl', 'webgl2', 'shader', 'three', 'threejs', 'css-3d', 'raymarching', 'particles', 'gpu-simulation', 'r3f'],
  'scroll-motion': ['scroll-driven', 'scroll-reveal', 'scroll-animation', 'parallax', 'sticky', 'page-transition', 'scrolltrigger', 'hero'],
  'typo-da': ['text-effect', 'text-animation', 'typography', 'variable-font', 'splittext'],
};
const DEFAULT_AMB = {
  '3d-shaders': ['cinematique', 'futuriste', 'technique'],
  'scroll-motion': ['cinematique', 'editorial'],
  'typo-da': ['editorial', 'brutal', 'cinematique'],
  micro: ['ludique', 'technique', 'minimal'],
};
const KEEP_IN_IMPL = [
  'Stack', 'Stack et API', 'Assets', 'Architecture', 'Mécanique', 'Le moteur commun', 'Les membres', 'Variantes',
  'Les shaders de la famille', "L'algorithme du fragment shader", 'Interaction et accessibilité', 'États et accessibilité',
  'Invariants à ne pas casser', 'Reconstruire avec un agent',
];
const DROP = ['Connexions', 'Sous-dossiers', 'Pages directes'];

function unquote(v) {
  const t = v.trim();
  if (t.startsWith('"') && t.endsWith('"')) { try { return JSON.parse(t); } catch { return t.slice(1, -1); } }
  return t;
}

export function parseBrainos(text) {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    const k = line.slice(0, i).trim();
    const v = line.slice(i + 1).trim();
    meta[k] = v.startsWith('[') ? v.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean) : unquote(v);
  }
  if (meta.type !== 'recipe') return null;
  // Découpe en sections de niveau 2.
  const sections = [];
  let cur = null;
  for (const line of m[2].split('\n')) {
    const h = line.match(/^## (.+)$/);
    if (h) { cur = { titre: h[1].trim(), lignes: [] }; sections.push(cur); continue; }
    if (/^# /.test(line)) continue;
    if (cur) cur.lignes.push(line);
  }
  return { meta, sections };
}

function cleanText(s) {
  return s
    .replace(/\[([^\]]+)\]\((?!https?:)[^)]*\)/g, '$1') // liens internes BrainOS → texte seul
    .replace(/^### /gm, '#### ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function deps(stackText) {
  const found = [];
  for (const [name, kb] of PACKAGES) {
    const esc = name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const re = name === 'motion' ? /`motion`|motion\/react|\bmotion \d/ : new RegExp(`(^|[\\s\`(,/])${esc}(?![\\w/-])`, 'm');
    if (re.test(stackText) && !found.some((f) => f[0] === name || (name === 'motion' && f[0] === 'framer-motion'))) found.push([name, kb]);
  }
  if (found.some(([n]) => n === 'gsap') && /ScrollTrigger/.test(stackText)) found.push(['(ScrollTrigger)', 17]);
  return { noms: found.map(([n]) => n).filter((n) => !n.startsWith('(')), kb: found.reduce((t, [, k]) => t + k, 0) };
}

export function convertBrainos(text, file, over = {}) {
  const p = parseBrainos(text);
  if (!p) return null;
  const { meta, sections } = p;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  const src = String(meta.source_url || '');
  const famille = /21st\.dev/.test(src) ? '21st' : /scrolltide/.test(src) ? 'st' : 'ext';
  const name = basename(file, '.md');
  const id = over.id || (famille === '21st' ? `21st-${name}` : famille === 'st' ? (/shaders/.test(file) ? `st-shader-${name}` : `st-${name}`) : name);
  const axe = over.axe || Object.entries(AXE_TAGS).find(([, list]) => tags.some((t) => list.includes(t)))?.[0] || 'micro';
  const niveau = over.niveau || (tags.some((t) => ['webgl', 'webgl2', 'shader', 'raymarching', 'gpu-simulation'].includes(t)) ? 'spectaculaire' : tags.includes('css-only') ? 'subtil' : 'affirme');
  const stack = sections.filter((s) => /^Stack/.test(s.titre)).map((s) => s.lignes.join('\n')).join('\n');
  const d = deps(stack);
  // Portable hors React si aucune dépendance propre à React : la mécanique se
  // reproduit en JS natif (three, gsap, ogl ou canvas fonctionnent sans React).
  const reactOnly = d.noms.some((n) => /^@react-three\/|^framer-motion$|^motion$|^@use-gesture\/react$|spring/.test(n));
  const familles = over.familles || (reactOnly ? ['react'] : ['html', 'react', 'vue', 'svelte', 'astro']);
  const cout = over.cout_mobile || (axe === '3d-shaders' ? 'eleve' : d.kb > 0 ? 'moyen' : 'faible');
  const titre = String(meta.title || name).replace(/^Recette\s+(Scrolltide|21st\.dev)\s*—\s*/i, '').replace(/^(composant|template)\s+/i, '').replace(/^(famille\s+(de\s+)?)?shaders?\s+/i, 'Shader ');
  const licence = famille === 'st'
    ? 'Recette dérivée de Scrolltide (catalogue de Jeff Martini) ; usage soumis aux CGU Scrolltide'
    : famille === '21st'
      ? "Recette dérivée d'un composant 21st.dev ; licence de l'auteur, lien vers la source requis"
      : 'Catalogue de Jeff Martini';

  const get = (t) => sections.find((s) => s.titre === t);
  const resultat = get('Résultat visé') ? cleanText(get('Résultat visé').lignes.join('\n')) : `- ${meta.tldr || titre}`;
  const impl = sections
    .filter((s) => KEEP_IN_IMPL.includes(s.titre) || (!DROP.includes(s.titre) && !['Résultat visé', 'Pièges'].includes(s.titre)))
    .map((s) => `### ${s.titre}\n\n${cleanText(s.lignes.join('\n'))}`)
    .join('\n\n');
  const pieges = get('Pièges') ? cleanText(get('Pièges').lignes.join('\n')) : '- Aucun piège documenté : appliquer les garde-fous Pushup.';
  const eviter = {
    '3d-shaders': '- Éviter si le site vise surtout le mobile ou un public sensible au mouvement : prévoir alors le fallback statique seul.',
    'scroll-motion': "- Éviter si la page doit rester très courte ou si l'information principale serait masquée pendant l'animation.",
    'typo-da': '- Éviter sur le texte courant : réserver aux titres et aux accroches.',
    micro: "- Éviter de multiplier les effets : un ou deux composants signature par page.",
  }[axe];

  const front = {
    id, titre, axe, niveau, familles,
    ambiances: over.ambiances || DEFAULT_AMB[axe],
    dependances: over.dependances || d.noms,
    poids_js_kb: over.poids_js_kb ?? (axe === '3d-shaders' && d.kb === 0 ? 4 : d.kb),
    cout_mobile: cout,
    reduced_motion: over.reduced_motion || 'à garantir à l\'implémentation : état final statique sous prefers-reduced-motion (garde-fous Pushup)',
    sans_js: over.sans_js || 'à garantir à l\'implémentation : contenu visible et utilisable sans JS',
    licence,
    source: src || null,
  };
  const yaml = Object.entries(front).map(([k, v]) => {
    if (v === null) return `${k}: null`;
    if (Array.isArray(v)) return `${k}: [${v.map((x) => (/^[a-z0-9-]+$/.test(x) ? x : JSON.stringify(x))).join(', ')}]`;
    if (typeof v === 'number') return `${k}: ${v}`;
    if (/^[a-z0-9-]+$/.test(v) && ['axe', 'niveau', 'cout_mobile', 'id'].includes(k)) return `${k}: ${v}`;
    return `${k}: ${JSON.stringify(v)}`;
  }).join('\n');

  const body = `# ${titre}

> Recette importée du catalogue de Jeff Martini${meta.source_author ? `, d'après ${meta.source_author}` : ''}${src ? ` (${src})` : ''}. ${famille === 'ext' ? '' : 'La source reste à créditer. '}Elle décrit l'effet d'origine ; son implémentation dans un site passe par les garde-fous Pushup ci-dessous.

## Résultat visé

${resultat}

## Quand l'utiliser

- ${meta.tldr || titre}
${eviter}

## Mise en œuvre

${impl}

### Adaptation Pushup (obligatoire)

- Stack d'origine React/Next.js : pour un site sans React, reproduire la mécanique en JS natif ou en CSS, sans importer React.
- Contenu visible sans JS ; aucun état caché écrit dans la feuille de style hors \`@supports\` + \`prefers-reduced-motion: no-preference\`.
- \`prefers-reduced-motion: reduce\` : état final statique.
- Effets lourds (WebGL, canvas, physique) : seulement \`(min-width: 768px) and (pointer: fine)\`, fallback statique rendu d'abord, montage différé.
- N'animer que \`transform\`, \`opacity\`, \`filter\`, \`clip-path\` ; pas de \`transition: all\`.
- Respecter \`.pushup/direction.md\` : palette, polices et interdits remplacent ceux de la source.

## Pièges

${pieges}

## Vérification

- \`check-guardrails.mjs\` : aucun bloquant.
- Capture desktop 1440 : l'effet décrit au « Résultat visé » est présent.
- Capture mobile 390 : contenu lisible, aucun débordement, effet lourd remplacé par son fallback.
- Capture en mouvement réduit : tout le contenu visible, dans son état final.
- Console sans erreur ; crédit de la source noté dans \`.pushup/rapport/passes.md\`.
`;
  return { meta: front, text: `---\n${yaml}\n---\n\n${body}` };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (cmd === 'preview') {
    const f = args._[1];
    if (!f || !existsSync(f)) fail('fichier introuvable');
    const r = convertBrainos(readFileSync(f, 'utf8'), f);
    if (!r) fail('pas une recette BrainOS (type: recipe)');
    process.stdout.write(r.text);
    return;
  }
  if (cmd === 'import') {
    if (typeof args.from !== 'string' || typeof args.selection !== 'string' || typeof args.out !== 'string') fail('--from, --selection et --out requis');
    const sel = JSON.parse(readFileSync(args.selection, 'utf8'));
    const written = [];
    const errors = [];
    for (const s of sel) {
      const f = join(resolve(args.from), s.fichier);
      if (!existsSync(f)) { errors.push({ fichier: s.fichier, erreur: 'introuvable' }); continue; }
      const r = convertBrainos(readFileSync(f, 'utf8'), f, s);
      if (!r) { errors.push({ fichier: s.fichier, erreur: 'conversion impossible' }); continue; }
      const dir = join(resolve(args.out), r.meta.axe);
      mkdirSync(dir, { recursive: true });
      const dest = join(dir, `${r.meta.id}.md`);
      writeFileSync(dest, r.text, 'utf8');
      written.push({ id: r.meta.id, axe: r.meta.axe, niveau: r.meta.niveau, dependances: r.meta.dependances, poids_js_kb: r.meta.poids_js_kb });
    }
    print({ ok: errors.length === 0, ecrites: written.length, recettes: written, erreurs: errors });
    process.exit(errors.length ? 1 : 0);
  }
  fail('commande inconnue : import | preview');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();

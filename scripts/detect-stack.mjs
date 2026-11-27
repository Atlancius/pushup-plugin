#!/usr/bin/env node
// Détecte la famille de stack d'un site, sa commande de preview et ses pages.
//
//   node detect-stack.mjs [--root <site>]
//
// Sortie JSON : { ok, famille, framework, gestionnaire, preview, pages, git, avertissements }
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseArgs, siteRoot, readJson, git, print, fail } from './lib.mjs';

const IGNORE = new Set(['node_modules', '.git', '.pushup', 'dist', 'build', '.next', '.nuxt', '.svelte-kit', '.astro', '.output', '.vercel', 'coverage', '.cache']);

// Ordre important : le premier qui correspond gagne.
const FRAMEWORKS = [
  { dep: 'next', famille: 'react', framework: 'next', port: 3000 },
  { dep: 'nuxt', famille: 'vue', framework: 'nuxt', port: 3000 },
  { dep: '@sveltejs/kit', famille: 'svelte', framework: 'sveltekit', port: 5173 },
  { dep: 'astro', famille: 'astro', framework: 'astro', port: 4321 },
  { dep: '@remix-run/react', famille: 'react', framework: 'remix', port: 5173 },
  { dep: '@tanstack/react-start', famille: 'react', framework: 'tanstack-start', port: 3000 },
  { dep: 'gatsby', famille: 'react', framework: 'gatsby', port: 8000 },
  { dep: 'svelte', famille: 'svelte', framework: 'svelte-vite', port: 5173 },
  { dep: 'vue', famille: 'vue', framework: 'vue-vite', port: 5173 },
  { dep: 'react', famille: 'react', framework: 'react-vite', port: 5173 },
  { dep: 'preact', famille: 'react', framework: 'preact', port: 5173 },
  { dep: '@11ty/eleventy', famille: 'html', framework: 'eleventy', port: 8080 },
  { dep: 'vite', famille: 'html', framework: 'vite', port: 5173 },
];

function walk(dir, root, out, depth = 0) {
  if (depth > 6 || out.length > 400) return;
  let entries;
  try { entries = readdirSync(dir); } catch { return; }
  for (const name of entries) {
    if (IGNORE.has(name) || name.startsWith('.')) continue;
    const p = join(dir, name);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, root, out, depth + 1);
    else out.push(relative(root, p).split(sep).join('/'));
  }
}

function gestionnaire(root) {
  if (existsSync(join(root, 'pnpm-lock.yaml'))) return 'pnpm';
  if (existsSync(join(root, 'yarn.lock'))) return 'yarn';
  if (existsSync(join(root, 'bun.lockb')) || existsSync(join(root, 'bun.lock'))) return 'bun';
  return 'npm';
}

function runCmd(pm, script) {
  return pm === 'npm' ? `npm run ${script}` : pm === 'yarn' ? `yarn ${script}` : `${pm} run ${script}`;
}

function pagesFor(famille, framework, files) {
  const pick = (re, map) => files.filter((f) => re.test(f)).map(map).sort();
  switch (framework) {
    case 'next': {
      const app = pick(/^(src\/)?app\/(.*\/)?page\.(t|j)sx?$/, (f) => '/' + f.replace(/^(src\/)?app\//, '').replace(/(^|\/)page\.(t|j)sx?$/, '').replace(/\([^)]*\)\/?/g, '')).map((p) => p.replace(/\/$/, '') || '/');
      const pages = pick(/^(src\/)?pages\/(?!api\/|_).*\.(t|j)sx?$/, (f) => '/' + f.replace(/^(src\/)?pages\//, '').replace(/\.(t|j)sx?$/, '').replace(/(^|\/)index$/, '')).map((p) => p.replace(/\/$/, '') || '/');
      return [...new Set([...app, ...pages])];
    }
    case 'astro':
      return pick(/^src\/pages\/.*\.(astro|md|mdx)$/, (f) => '/' + f.replace(/^src\/pages\//, '').replace(/\.(astro|mdx?)$/, '').replace(/(^|\/)index$/, '')).map((p) => p.replace(/\/$/, '') || '/');
    case 'nuxt':
      return pick(/^(app\/)?pages\/.*\.vue$/, (f) => '/' + f.replace(/^(app\/)?pages\//, '').replace(/\.vue$/, '').replace(/(^|\/)index$/, '')).map((p) => p.replace(/\/$/, '') || '/');
    case 'sveltekit':
      return pick(/^src\/routes\/(.*\/)?\+page\.svelte$/, (f) => '/' + f.replace(/^src\/routes\//, '').replace(/(^|\/)\+page\.svelte$/, '').replace(/\([^)]*\)\/?/g, '')).map((p) => p.replace(/\/$/, '') || '/');
    default:
      if (famille === 'html') return pick(/\.html?$/, (f) => '/' + f.replace(/(^|\/)index\.html?$/, '$1').replace(/\/$/, '')).map((p) => p || '/');
      return ['/'];
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = siteRoot(args);
  if (!existsSync(root)) fail(`dossier introuvable : ${root}`);

  const files = [];
  walk(root, root, files);
  const avertissements = [];
  const pkg = readJson(join(root, 'package.json'), null);
  const deps = pkg ? { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) } : {};

  let famille = 'autre', framework = null, port = null, commande = null, type = 'inconnu';
  const fw = FRAMEWORKS.find((f) => deps[f.dep]);
  const pm = pkg ? gestionnaire(root) : null;

  if (fw) {
    ({ famille, framework, port } = fw);
    const script = ['dev', 'start', 'serve'].find((s) => pkg.scripts && pkg.scripts[s]);
    if (script) { commande = runCmd(pm, script); type = 'script'; }
    else avertissements.push('aucun script dev, start ou serve dans package.json : demander la commande à l\'utilisateur');
    if (!existsSync(join(root, 'node_modules'))) avertissements.push(`dépendances non installées : lancer « ${pm} install » avant la preview`);
  } else if (pkg && pkg.scripts && ['dev', 'start', 'serve'].some((s) => pkg.scripts[s])) {
    // Projet Node sans framework connu : on fait confiance à son propre script.
    const script = ['dev', 'start', 'serve'].find((s) => pkg.scripts[s]);
    famille = files.some((f) => /\.html?$/.test(f)) ? 'html' : 'autre';
    framework = 'script-du-projet'; type = 'script'; commande = runCmd(pm, script);
    if (!existsSync(join(root, 'node_modules')) && Object.keys(deps).length) avertissements.push(`dépendances non installées : lancer « ${pm} install » avant la preview`);
  } else if (existsSync(join(root, 'wp-config.php')) || existsSync(join(root, 'wp-content'))) {
    famille = 'autre'; framework = 'wordpress'; type = 'url';
    avertissements.push('WordPress : il a besoin de sa base de données. Demander l\'adresse locale où le site tourne déjà (Local, MAMP, XAMPP…) et lancer preview.mjs start --url <adresse>. Les modifications se font dans le thème enfant.');
  } else if (['hugo.toml', 'hugo.yaml', 'hugo.json'].some((f) => existsSync(join(root, f))) || (existsSync(join(root, 'config.toml')) && existsSync(join(root, 'content')))) {
    famille = 'html'; framework = 'hugo'; type = 'script'; commande = 'hugo server --port 1313'; port = 1313;
    avertissements.push('Hugo : la commande hugo doit être installée (hugo version)');
  } else if (existsSync(join(root, '_config.yml')) && (existsSync(join(root, 'Gemfile')) || files.some((f) => f.startsWith('_layouts/')))) {
    famille = 'html'; framework = 'jekyll'; type = 'script'; commande = 'bundle exec jekyll serve --port 4000'; port = 4000;
    avertissements.push('Jekyll : Ruby et Bundler doivent être installés (bundle --version)');
  } else if (files.some((f) => /\.php$/.test(f))) {
    famille = 'autre'; framework = 'php'; type = 'script'; commande = 'php -S 127.0.0.1:8000'; port = 8000;
    avertissements.push('PHP : la commande php doit être installée (php --version). Si le site tourne déjà dans un serveur local, préférer preview.mjs start --url <adresse>.');
  } else if (files.some((f) => /\.html?$/.test(f))) {
    famille = 'html'; framework = 'statique'; type = 'statique'; port = 4173;
    const hasIndex = files.includes('index.html') || files.includes('index.htm');
    if (!hasIndex) avertissements.push('pas d\'index.html à la racine : la page d\'accueil est peut-être dans un sous-dossier');
  } else {
    avertissements.push('stack non reconnue : demander à l\'utilisateur la commande qui lance son site, ou l\'adresse où il tourne déjà');
  }
  if (pkg && (pkg.workspaces || existsSync(join(root, 'pnpm-workspace.yaml')) || existsSync(join(root, 'turbo.json')))) {
    avertissements.push('monorepo : demander quel dossier contient le site et relancer Pushup dans ce dossier');
  }

  const g = git(root, ['rev-parse', '--is-inside-work-tree']);
  let gitInfo = { depot: false };
  if (g.ok && g.out === 'true') {
    const branche = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
    const statut = git(root, ['status', '--porcelain']);
    const remote = git(root, ['remote']);
    const commits = git(root, ['rev-list', '--count', 'HEAD']);
    gitInfo = {
      depot: true,
      branche: branche.ok ? branche.out : null,
      propre: statut.ok && statut.out === '',
      fichiers_modifies: statut.ok && statut.out ? statut.out.split('\n').length : 0,
      remote: remote.ok && remote.out ? remote.out.split('\n') : [],
      a_des_commits: commits.ok && Number(commits.out) > 0,
    };
  }

  print({
    ok: true,
    racine: root,
    famille,
    framework,
    gestionnaire: pm,
    preview: { type, commande, port },
    pages: pagesFor(famille, framework, files).slice(0, 50),
    git: gitInfo,
    avertissements,
  });
}

main();

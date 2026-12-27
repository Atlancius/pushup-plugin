// Tests des scripts Pushup, un par un. Lancement : npm test (ou node --test test/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { site, run, git, write, append, read, commitAll, hookEvent, FIXTURES, ROOT, tempDir, get } from './helpers.mjs';

// ---------- detect-stack ----------
test('detect-stack reconnaît HTML pur, Next.js et Astro', () => {
  const html = run('detect-stack.mjs', ['--root', join(FIXTURES, 'html-pur')]).json;
  assert.equal(html.famille, 'html');
  assert.equal(html.preview.type, 'statique');
  assert.deepEqual(html.pages, ['/', '/a-propos']);
  const next = run('detect-stack.mjs', ['--root', join(FIXTURES, 'next-app')]).json;
  assert.equal(next.framework, 'next');
  assert.equal(next.preview.commande, 'npm run dev');
  assert.deepEqual(next.pages, ['/', '/blog']);
  const astro = run('detect-stack.mjs', ['--root', join(FIXTURES, 'astro-site')]).json;
  assert.equal(astro.famille, 'astro');
  assert.equal(astro.preview.port, 4321);
});

test('detect-stack signale un site sans Git', () => {
  const dir = site('html-pur', { repo: false });
  const r = run('detect-stack.mjs', ['--root', dir]).json;
  assert.equal(r.git.depot, false);
});

// ---------- state ----------
test('state : init, refus d\'un état invalide, double init bloqué, .gitignore', () => {
  const dir = site();
  assert.equal(run('state.mjs', ['init', '--branche', 'main', '--root', dir]).json.ok, true);
  assert.match(read(dir, '.gitignore'), /\.pushup\//);
  assert.equal(run('state.mjs', ['init', '--branche', 'main', '--root', dir]).json.ok, false);
  const bad = run('state.mjs', ['set', 'intentions.axes', '{"typo-da":"enorme"}', '--root', dir]);
  assert.equal(bad.code, 1);
  assert.equal(run('state.mjs', ['get', 'intentions', '--root', dir]).json.valeur, null);
  assert.equal(run('state.mjs', ['set', 'intentions.axes', '{"typo-da":"affirme"}', '--root', dir]).json.ok, true);
  assert.equal(run('state.mjs', ['validate', '--root', dir]).json.ok, true);
  assert.equal(run('state.mjs', ['get', '--root', join(dir, 'absent')]).code, 3);
});

// ---------- pass ----------
function readySite() {
  const dir = site();
  run('state.mjs', ['init', '--branche', 'main', '--root', dir]);
  commitAll(dir, 'pushup: ignorer .pushup/');
  return dir;
}

test('pass : ouvrir, fusionner, abandonner, annuler, nettoyer', () => {
  const dir = readySite();
  const p = (...a) => run('pass.mjs', [...a, '--root', dir]);
  assert.equal(p('open', '--axe', 'direction').json.passe.branche, 'pushup/01-direction');
  assert.equal(p('open', '--axe', 'micro').json.ok, false, 'une seule passe ouverte');
  assert.match(p('merge', '--message', 'x').json.erreur, /aucun commit/);
  append(dir, 'index.html', '<!-- direction -->\n');
  assert.match(p('merge', '--message', 'x').json.erreur, /pas enregistrés/);
  commitAll(dir, 'pushup: direction');
  const m = p('merge', '--message', 'variante b');
  assert.equal(m.json.ok, true);
  assert.equal(git(dir, 'rev-parse', '--abbrev-ref', 'HEAD'), 'main');
  assert.match(read(dir, 'index.html'), /direction/);

  p('open', '--axe', 'typo-da');
  append(dir, 'index.html', '<!-- essai -->\n');
  assert.equal(p('abandon').json.ok, false, 'brouillon non enregistré');
  const ab = p('abandon', '--commit-brouillon').json;
  assert.equal(ab.archivee_sous, 'pushup/abandon/02-typo-da');
  assert.doesNotMatch(read(dir, 'index.html'), /essai/, 'main inchangée après abandon');

  assert.equal(p('undo').json.apercu, true);
  assert.equal(p('undo', '--confirme').json.ok, true);
  assert.doesNotMatch(read(dir, 'index.html'), /direction/);
  assert.match(p('undo').json.erreur, /aucune passe fusionnée/);

  const prev = p('cleanup').json;
  assert.equal(prev.apercu, true);
  assert.equal(prev.branches.length, 2);
  assert.equal(p('cleanup', '--confirme').json.ok, true);
  assert.equal(git(dir, 'branch', '--list', 'pushup/*'), '');
  assert.equal(run('state.mjs', ['validate', '--root', dir]).json.ok, true);
});

test('pass : conflit à la fusion, synchronisation puis fusion', () => {
  const dir = readySite();
  const p = (...a) => run('pass.mjs', [...a, '--root', dir]);
  p('open', '--axe', 'micro');
  write(dir, 'index.html', read(dir, 'index.html').replace('Un site vitrine simple.', 'Version passe.'));
  commitAll(dir, 'passe');
  git(dir, 'switch', '-q', 'main');
  write(dir, 'index.html', read(dir, 'index.html').replace('Un site vitrine simple.', 'Version main.'));
  commitAll(dir, 'main');
  git(dir, 'switch', '-q', 'pushup/01-micro');
  const m = p('merge', '--message', 'x');
  assert.equal(m.code, 4);
  assert.equal(git(dir, 'rev-parse', '--abbrev-ref', 'HEAD'), 'pushup/01-micro');
  const s = p('sync');
  assert.equal(s.code, 4);
  assert.deepEqual(s.json.conflits, ['index.html']);
  write(dir, 'index.html', read(dir, 'index.html').replace(/<<<<<<<[^\n]*\n|=======\n|>>>>>>>[^\n]*\n/g, '').replace('Version main.\n', ''));
  git(dir, 'add', 'index.html');
  git(dir, 'commit', '-q', '--no-edit');
  assert.equal(p('merge', '--message', 'x').json.ok, true);
});

// ---------- hook de garde ----------
test('guard-branch : refuse sur la branche cible pendant une passe ouverte', () => {
  const dir = readySite();
  const hook = (file) => {
    const r = run('guard-branch.mjs', [], { input: hookEvent(dir, file) });
    return r.stdout.includes('"deny"') ? 'refus' : 'ok';
  };
  assert.equal(hook('index.html'), 'ok', 'pas de passe ouverte');
  run('pass.mjs', ['open', '--axe', 'micro', '--root', dir]);
  assert.equal(hook('index.html'), 'ok', 'sur la branche de passe');
  git(dir, 'switch', '-q', 'main');
  assert.equal(hook('index.html'), 'refus');
  assert.equal(hook(join(dir, 'css', 'style.css')), 'refus', 'chemin absolu');
  assert.equal(hook('.pushup/rapport/x.md'), 'ok', 'fichiers de travail Pushup');
  assert.equal(hook(join(tmpdir(), 'ailleurs.txt')), 'ok', 'hors du site');
  write(dir, '.pushup/state.json', '{casse');
  assert.equal(hook('index.html'), 'refus', 'état illisible : fail closed');
});

// ---------- garde-fous ----------
test('check-guardrails : bloque les erreurs classiques, laisse passer le propre', () => {
  const dir = site();
  const base = git(dir, 'rev-parse', 'HEAD');
  append(dir, 'css/style.css', [
    '.a { transition: all .3s; }',
    '.b { opacity: 0; }',
    '@keyframes bad { to { width: 200px } }',
    '.c { animation: fade 1s; }',
    '@keyframes fade { from { transform: translateY(8px) } }',
  ].join('\n') + '\n');
  write(dir, 'app.js', "import Lenis from 'lenis';\nconst l = new Lenis();\ngsap.to('.x', { height: 10 });\n");
  write(dir, 'index.html', read(dir, 'index.html').replace('<head>', '<head><link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">'));
  const r = run('check-guardrails.mjs', ['--base', base, '--root', dir]);
  assert.equal(r.code, 1);
  const regles = new Set(r.json.bloquants.map((b) => b.regle));
  for (const x of ['transition-all', 'contenu-cache-sans-garde', 'propriete-de-mise-en-page-animee', 'google-fonts-cdn', 'mouvement-reduit-absent', 'lenis-sans-pont-scrolltrigger', 'lenis-sur-mobile']) {
    assert.ok(regles.has(x), `règle attendue : ${x}`);
  }

  const clean = site();
  const b2 = git(clean, 'rev-parse', 'HEAD');
  append(clean, 'css/style.css', '@supports (animation-timeline: view()) { @media (prefers-reduced-motion: no-preference) { .c { opacity: 0; animation: up linear both; animation-timeline: view(); } } }\n@keyframes up { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: none } }\n');
  const ok = run('check-guardrails.mjs', ['--base', b2, '--root', clean]);
  assert.equal(ok.code, 0, JSON.stringify(ok.json?.bloquants));
});

test('check-guardrails : restes du mécanisme de variantes', () => {
  const dir = site();
  append(dir, 'index.html', '<div data-pushup-variant="a"></div>\n');
  commitAll(dir, 'x');
  const r = run('check-guardrails.mjs', ['--tout', '--root', dir]);
  assert.ok(r.json.bloquants.some((b) => b.regle === 'restes-variantes'));
});

// ---------- catalogue ----------
test('catalogue : les recettes livrées sont valides, originales et couvrent la typographie et le scroll', () => {
  const r = run('catalogue.mjs', ['check']);
  assert.equal(r.code, 0, JSON.stringify(r.json?.erreurs));
  assert.deepEqual(r.json.par_axe, { 'typo-da': 10, 'scroll-motion': 10, micro: 0, '3d-shaders': 0 });
  const index = JSON.parse(readFileSync(join(ROOT, 'catalogue', 'index.json'), 'utf8'));
  assert.equal(index.total, r.json.total, 'index à jour');
  for (const x of index.recettes) assert.deepEqual([x.licence, x.source], ['Pushup', null], `${x.id} : recette originale`);
  // Chaque axe livré propose au moins deux options à chaque niveau maximal, pour chaque famille de site.
  for (const axe of ['typo-da', 'scroll-motion']) for (const niveau of ['subtil', 'affirme', 'spectaculaire']) for (const famille of ['html', 'react', 'vue', 'svelte', 'astro']) {
    const n = run('catalogue.mjs', ['search', '--axe', axe, '--niveau-max', niveau, '--famille', famille]).json.total;
    assert.ok(n >= 2, `${axe}, ${niveau}, ${famille} : ${n} recette(s)`);
  }
});

test('catalogue : recherche filtrée et classée par ambiance', () => {
  const r = run('catalogue.mjs', ['search', '--axe', 'scroll-motion', '--famille', 'html', '--max-kb', '0', '--ambiance', 'editorial']).json;
  assert.ok(r.total > 0);
  assert.ok(r.resultats.every((x) => x.axe === 'scroll-motion' && x.poids_js_kb === 0));
  assert.ok(r.resultats[0].score_ambiance >= r.resultats.at(-1).score_ambiance);
});

test('catalogue : un catalogue personnel au format externe est converti à la volée (couche B)', () => {
  const dir = tempDir('pushup-cat-');
  mkdirSync(join(dir, 'perso'));
  writeFileSync(join(dir, 'perso', 'halo-bouton.md'), `---
title: "Recette maison : bouton à halo"
tldr: "Bouton dont un halo suit le pointeur."
type: recipe
tags: [recipe, button, micro-interaction]
source_url: "https://example.com/halo"
---

# Bouton à halo

## Résultat visé

- Un halo doux suit le pointeur sur le bouton.

## Stack et API

- CSS et quelques lignes de JS natif.

## Mécanique

- Variables CSS --x et --y mises à jour au pointermove.

## Pièges

- Garder le focus visible.

## Connexions

- [Lien interne](../ailleurs.md)
`, 'utf8');
  const r = run('catalogue.mjs', ['search', '--axe', 'micro', '--dir', dir, '--limite', '500']).json;
  const b = r.resultats.find((x) => x.couche === 'B');
  assert.ok(b, 'recette de la couche B trouvée');
  assert.equal(b.source, 'https://example.com/halo');
  assert.equal(r.erreurs_catalogue.length, 0);
});

// ---------- preview ----------
test('preview : serveur statique, redirection, fichiers cachés, arrêt', async () => {
  const dir = site();
  const s = run('preview.mjs', ['start', '--root', dir]);
  assert.equal(s.json.ok, true, s.stdout);
  const url = s.json.url;
  try {
    assert.equal((await fetch(url)).status, 200);
    const r = await fetch(`${url}a-propos`, { redirect: 'manual' });
    assert.equal(r.status, 301);
    assert.equal((await fetch(`${url}.pushup/state.json`)).status, 404);
    assert.equal((await fetch(`${url}.git/config`)).status, 404);
    assert.equal(run('preview.mjs', ['status', '--root', dir]).json.lance, true);
  } finally {
    assert.equal(run('preview.mjs', ['stop', '--root', dir]).json.arrete, true);
  }
  assert.equal(run('preview.mjs', ['status', '--root', dir]).json.lance, false);
});

test('preview : commande du projet, sortie lue par le superviseur', () => {
  const dir = tempDir('pushup-srv-');
  writeFileSync(join(dir, 'srv.js'), "require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',function(){console.log('  Local: http://localhost:'+this.address().port+'/')});\n");
  const s = run('preview.mjs', ['start', '--root', dir, '--commande', 'node srv.js', '--timeout', '30']);
  try { assert.equal(s.json.ok, true, s.stdout); }
  finally { run('preview.mjs', ['stop', '--root', dir]); }
  const f = run('preview.mjs', ['start', '--root', dir, '--commande', 'node -e "process.exit(3)"', '--timeout', '10']);
  assert.equal(f.json.ok, false);
  assert.match(f.json.erreur, /arrêtée/);
});

// ---------- rapport ----------
test('report : génère un rapport HTML hors ligne', () => {
  const dir = readySite();
  run('state.mjs', ['set', 'notes', '{"depart": 48, "actuelle": 74}', '--root', dir]);
  mkdirSync(join(dir, '.pushup', 'rapport'), { recursive: true });
  write(dir, '.pushup/rapport/passes.md', '| Passe | Recette |\n|---|---|\n| 02-typo-da | echelle-typo-fluide (A) |\n');
  const r = run('report.mjs', ['--root', dir]);
  assert.equal(r.json.ok, true);
  const html = read(dir, '.pushup/rapport/index.html');
  assert.match(html, /\+26/);
  assert.match(html, /echelle-typo-fluide/);
  assert.doesNotMatch(html, /https?:\/\/(?!example)[^"]*\.(css|js)/, 'aucune ressource externe');
});

// ---------- capture (sans Playwright) ----------
test('capture : code 2 quand Playwright est absent', () => {
  const data = tempDir('pushup-data-');
  assert.equal(run('capture.mjs', ['check', '--data', data]).code, 2);
  const r = run('capture.mjs', ['shoot', '--data', data, '--url', 'https://example.com/', '--out', data]);
  assert.equal(r.code, 2);
  assert.ok(existsSync(data));
});

// ---------- régressions trouvées par le parcours réel du 2026-10-22 ----------
test('check-guardrails : ignore les bibliothèques minifiées copiées dans le site', () => {
  const dir = site();
  const base = git(dir, 'rev-parse', 'HEAD');
  mkdirSync(join(dir, 'js'));
  write(dir, 'js/gsap.min.js', 'function a(){setTimeout(function(){gsap.to(".x",{width:10})},1)}\n');
  write(dir, 'js/vendor.css', '.y{transition:all .2s}\n');
  const r = run('check-guardrails.mjs', ['--base', base, '--root', dir]).json;
  assert.ok(!r.bloquants.some((b) => b.fichier === 'js/gsap.min.js'), 'fichier minifié ignoré');
  assert.ok(r.bloquants.some((b) => b.fichier === 'js/vendor.css'), 'une feuille non minifiée reste contrôlée');
});

test('catalogue : --niveau-max écarte les recettes trop fortes', () => {
  const r = run('catalogue.mjs', ['search', '--axe', 'typo-da', '--niveau-max', 'affirme', '--limite', '100']).json;
  assert.ok(r.total > 0);
  assert.ok(r.resultats.every((x) => x.niveau !== 'spectaculaire'));
});

// Captures réelles : seulement si un dossier de données Playwright est fourni
// (PUSHUP_TEST_PLAYWRIGHT_DATA), car l'installation pèse ~150 Mo.
const PW = process.env.PUSHUP_TEST_PLAYWRIGHT_DATA;
test('capture : signale un débordement horizontal en mobile et nomme l\'élément', { skip: !PW && 'PUSHUP_TEST_PLAYWRIGHT_DATA non défini' }, () => {
  const dir = site();
  write(dir, 'index.html', read(dir, 'index.html').replace('<h1>Atelier Test</h1>', '<h1 style="font-size:72px;margin:0">Anticonstitutionnellement</h1>').replace('<head>', '<head><meta name="viewport" content="width=device-width,initial-scale=1">'));
  const s = run('preview.mjs', ['start', '--root', dir]).json;
  try {
    const r = run('capture.mjs', ['shoot', '--data', PW, '--url', s.url, '--out', join(dir, '.pushup', 'c'), '--pages', 'accueil']).json;
    assert.equal(r.ok, false);
    const m = r.debordements.find((d) => d.viewport === 'mobile');
    assert.ok(m, 'débordement mobile détecté');
    assert.ok(m.elements.includes('h1'));
    assert.ok(!r.debordements.some((d) => d.viewport === 'desktop'));
  } finally { run('preview.mjs', ['stop', '--root', dir]); }
});

test('recettes originales : chaque bloc JS est du JavaScript valide, chaque bloc CSS est équilibré', async () => {
  const { readdirSync, readFileSync, statSync, writeFileSync } = await import('node:fs');
  const { spawnSync } = await import('node:child_process');
  const cat = join(FIXTURES, '..', '..', 'catalogue');
  const out = tempDir('pushup-blocs-');
  let blocs = 0;
  for (const axe of readdirSync(cat)) {
    const d = join(cat, axe);
    if (!statSync(d).isDirectory()) continue;
    for (const f of readdirSync(d).filter((x) => x.endsWith('.md'))) {
      const t = readFileSync(join(d, f), 'utf8');
      let m, i = 0;
      const re = /```(\w+)\n([\s\S]*?)```/g;
      while ((m = re.exec(t))) {
        i++;
        const [lang, code] = [m[1].toLowerCase(), m[2]];
        if (['js', 'javascript', 'mjs'].includes(lang)) {
          const p = join(out, `${f}-${i}.mjs`);
          writeFileSync(p, code);
          const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8' });
          assert.equal(r.status, 0, `${axe}/${f} bloc ${i} : ${r.stderr}`);
          blocs++;
        } else if (lang === 'css') {
          const s = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"]*"|'[^']*'/g, '');
          assert.equal((s.match(/\{/g) || []).length, (s.match(/\}/g) || []).length, `${axe}/${f} bloc ${i} : accolades`);
          blocs++;
        }
      }
    }
  }
  assert.ok(blocs >= 25, `blocs vérifiés : ${blocs}`);
});

test('detect-stack : stacks sans framework connu, CMS et générateurs', () => {
  const d = (f) => run('detect-stack.mjs', ['--root', join(FIXTURES, f)]).json;
  const cas = {
    'vite-vanilla': ['html', 'vite', 'script'],
    'eleventy-site': ['html', 'eleventy', 'script'],
    'projet-script': ['html', 'script-du-projet', 'script'],
    'wordpress': ['autre', 'wordpress', 'url'],
    'hugo-site': ['html', 'hugo', 'script'],
    'php-site': ['autre', 'php', 'script'],
  };
  for (const [f, [famille, framework, type]] of Object.entries(cas)) {
    const r = d(f);
    assert.deepEqual([r.famille, r.framework, r.preview.type], [famille, framework, type], f);
  }
  assert.ok(d('monorepo').avertissements.some((a) => a.startsWith('monorepo')));
});

test('preview --url : se branche sur un serveur existant sans le lancer ni l\'arrêter', async () => {
  const dir = tempDir('pushup-url-');
  const ext = site();
  const s = run('preview.mjs', ['start', '--root', ext]).json; // un « serveur existant »
  try {
    const r = run('preview.mjs', ['start', '--root', dir, '--url', s.url]).json;
    assert.equal(r.ok, true);
    assert.equal(r.type, 'url');
    assert.equal(run('preview.mjs', ['status', '--root', dir]).json.lance, true);
    run('preview.mjs', ['stop', '--root', dir]);
    assert.equal((await get(s.url)).status, 200, 'le serveur existant tourne toujours');
    assert.equal(run('preview.mjs', ['start', '--root', dir, '--url', 'https://example.com/']).json.ok, false, 'adresse non locale refusée');
  } finally { run('preview.mjs', ['stop', '--root', ext]); }
});

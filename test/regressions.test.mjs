// Défauts corrigés depuis la version 1.0.5 : chaque test échoue sur la version qui avait le défaut.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync, chmodSync } from 'node:fs';
import { request } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { delimiter, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { site, run, git, hookEvent, write, append, read, commitAll, tempDir, ROOT, SCRIPTS } from './helpers.mjs';

const WIN = process.platform === 'win32';
const FAUTE = '.x { transition: all .3s; }\n';
const regles = (r) => r.json.bloquants.map((b) => `${b.fichier}:${b.ligne}:${b.regle}`);

// ---------- garde-fous : fichiers réellement lus ----------
test('check-guardrails : lit un site placé dans un sous-dossier du dépôt', () => {
  const depot = tempDir();
  const dir = join(depot, 'apps', 'mon site');
  mkdirSync(dir, { recursive: true });
  write(depot, 'index.css', '.racine { color: red; }\n');
  write(dir, 'style.css', '.a { color: red; }\n');
  git(depot, 'init', '-q', '-b', 'main');
  commitAll(depot, 'init');
  const base = git(depot, 'rev-parse', 'HEAD');
  append(dir, 'style.css', FAUTE);
  append(depot, 'index.css', FAUTE);
  const r = run('check-guardrails.mjs', ['--base', base, '--root', dir]);
  assert.equal(r.code, 1, r.stdout);
  assert.deepEqual(regles(r), ['style.css:2:transition-all'], 'chemins comptés depuis le site, rien en dehors');
});

test('check-guardrails : contrôle src/lib, écarte seulement le vrai code tiers et le dit', () => {
  const dir = site();
  const base = git(dir, 'rev-parse', 'HEAD');
  for (const d of ['src/lib', 'lib', 'vendor']) mkdirSync(join(dir, d), { recursive: true });
  write(dir, 'src/lib/Hero.svelte', `<h1>Bonjour</h1>\n<style>\n${FAUTE}</style>\n`);
  write(dir, 'lib/carte.css', `/* Cartes du site */\n${FAUTE}`);
  write(dir, 'lib/tierce.css', `/*! tierce v3.1.0 | MIT License */\n${FAUTE}`);
  write(dir, 'lib/compacte.js', `const a=1;${'a+a;'.repeat(400)}\n`);
  write(dir, 'vendor/x.css', FAUTE);
  commitAll(dir, 'passe');
  const r = run('check-guardrails.mjs', ['--base', base, '--root', dir]);
  assert.deepEqual(regles(r).sort(), ['lib/carte.css:2:transition-all', 'src/lib/Hero.svelte:3:transition-all']);
  assert.deepEqual(r.json.code_tiers_ignore.sort(), ['lib/compacte.js', 'lib/tierce.css', 'vendor/x.css']);
  assert.equal(r.json.fichiers_analyses, 2);
});

test('check-guardrails : noms accentués, avec espace ou crochets, fichier renommé, dernière ligne sans retour', () => {
  const dir = site();
  write(dir, 'ancien.css', '.a { color: red; }\n.b { color: blue; }\n.c { color: green; }\n');
  write(dir, 'fin.css', '.a { color: red; }\n.b { color: blue; }');
  commitAll(dir, 'avant');
  const base = git(dir, 'rev-parse', 'HEAD');
  mkdirSync(join(dir, 'app', '[slug]'), { recursive: true });
  write(dir, 'café.css', FAUTE);
  write(dir, 'ma feuille.css', FAUTE);
  write(dir, 'app/[slug]/page.css', FAUTE);
  git(dir, 'mv', 'ancien.css', 'nouveau.css');
  append(dir, 'nouveau.css', FAUTE);
  write(dir, 'fin.css', `.a { color: red; }\n.b { color: navy; }\n${FAUTE}`);
  commitAll(dir, 'passe');
  const r = run('check-guardrails.mjs', ['--base', base, '--root', dir]);
  assert.deepEqual(regles(r).sort(), ['app/[slug]/page.css:1', 'café.css:1', 'fin.css:3', 'ma feuille.css:1', 'nouveau.css:4'].map((x) => `${x}:transition-all`));
  const tout = run('check-guardrails.mjs', ['--tout', '--root', dir]);
  assert.ok(regles(tout).includes('café.css:1:transition-all'), '--tout lit aussi les noms accentués');
});

// ---------- installation de Playwright ----------
test('capture install : dossier de données avec espace et accent, npm lancé au bon endroit', () => {
  const bin = tempDir();
  const data = join(tempDir(), 'Jean Dupont é');
  const journal = join(bin, 'appel.json');
  // Faux npm : note son dossier et ses arguments, puis pose un faux Playwright.
  writeFileSync(join(bin, 'faux-npm.mjs'), `import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
writeFileSync(${JSON.stringify(journal)}, JSON.stringify({ cwd: process.cwd(), args: process.argv.slice(2), manifeste: existsSync('package.json') }));
mkdirSync('node_modules/playwright', { recursive: true });
writeFileSync('node_modules/playwright/cli.js', '');
`);
  if (WIN) writeFileSync(join(bin, 'npm.cmd'), '@node "%~dp0faux-npm.mjs" %*\r\n');
  else { writeFileSync(join(bin, 'npm'), `#!/bin/sh\nexec "${process.execPath}" "${join(bin, 'faux-npm.mjs')}" "$@"\n`); chmodSync(join(bin, 'npm'), 0o755); }
  const cle = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH');
  const r = run('capture.mjs', ['install', '--data', data], { env: { [cle]: `${bin}${delimiter}${process.env[cle]}` } });
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(r.json.ok, true, 'la sortie ne contient que le JSON');
  const appel = JSON.parse(readFileSync(journal, 'utf8'));
  assert.equal(realpathSync.native(appel.cwd), realpathSync.native(join(data, 'capture')));
  assert.equal(appel.manifeste, true, 'package.json présent : npm ne remonte pas dans les dossiers parents');
  assert.ok(appel.args.every((a) => !/Dupont/.test(a)), 'aucun chemin sur la ligne de commande');
  assert.match(appel.args.at(-1), /^playwright@\d+\.\d+\.\d+$/);
});

test('capture shoot : un navigateur qui ne démarre pas donne une consigne, pas un plantage', () => {
  const data = tempDir();
  const faux = join(data, 'capture', 'node_modules', 'playwright');
  mkdirSync(faux, { recursive: true });
  writeFileSync(join(faux, 'package.json'), '{ "name": "playwright", "version": "9.9.9", "type": "module", "exports": "./index.js" }');
  writeFileSync(join(faux, 'index.js'), "export const chromium = { launch: async () => { throw new Error('libnspr4.so introuvable\\ndétail'); } };");
  assert.equal(run('capture.mjs', ['check', '--data', data]).json.version, '9.9.9', 'version réellement installée');
  const r = run('capture.mjs', ['shoot', '--data', data, '--url', 'http://127.0.0.1:9/', '--out', join(data, 'out')]);
  assert.equal(r.code, 2, r.stderr);
  assert.equal(r.json.ok, false);
  assert.match(r.json.erreur, /ne démarre pas : libnspr4\.so introuvable$/);
  assert.ok(r.json.consigne);
});

// ---------- preview ----------
const vivant = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

test('preview : n\'arrête jamais un programme qui a repris le numéro de l\'ancienne preview', () => {
  const dir = site();
  const autre = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
  try {
    mkdirSync(join(dir, '.pushup'));
    for (const jeton of ['0123456789abcdef01234567', undefined]) {
      write(dir, '.pushup/preview.json', JSON.stringify({ pid: autre.pid, jeton, url: 'http://127.0.0.1:9/', type: 'statique' }));
      const r = run('preview.mjs', ['stop', '--root', dir]).json;
      assert.deepEqual([r.ok, r.arrete], [true, false]);
      assert.equal(vivant(autre.pid), true, 'le programme de la personne tourne toujours');
      assert.equal(existsSync(join(dir, '.pushup', 'preview.json')), false);
    }
    write(dir, '.pushup/preview.json', JSON.stringify({ pid: autre.pid, url: 'http://127.0.0.1:9/', type: 'statique' }));
    assert.equal(run('preview.mjs', ['start', '--root', dir]).json.ok, true);
    assert.equal(vivant(autre.pid), true, 'start non plus');
    assert.equal(run('preview.mjs', ['stop', '--root', dir]).json.arrete, true, 'la vraie preview, elle, s\'arrête');
  } finally { autre.kill(); }
});

const demander = (base, path, headers = {}) => new Promise((ok, ko) => {
  const u = new URL(base);
  request({ host: u.hostname, port: u.port, path, headers }, (res) => { res.resume(); ok(res.statusCode); }).on('error', ko).end();
});

test('preview : fichiers cachés, liens hors du site et hôte étranger refusés', async () => {
  const dir = site();
  const dehors = tempDir();
  write(dehors, 'secret.txt', 'secret');
  write(dir, '.env', 'CLE=x');
  mkdirSync(join(dir, '.well-known'));
  write(dir, '.well-known/security.txt', 'ok');
  mkdirSync(join(dir, 'photos été'));
  write(dir, 'photos été/a.txt', 'ok');
  symlinkSync(dehors, join(dir, 'lien'), 'junction');
  const { url } = run('preview.mjs', ['start', '--root', dir]).json;
  try {
    for (const p of ['/.env', '/%2eenv', '/.git/config', '/.GIT/config', '/.Pushup/preview.json', '/css/../.env', '/lien/secret.txt', '/lien/',
      ...(WIN ? ['/.git::$INDEX_ALLOCATION/config', '/index.html::$DATA', '/GIT~1/config', '/ENV~1'] : [])]) assert.equal(await demander(url, p), 404, p);
    assert.equal(await demander(url, '/..%2f..%2fx'), 403);
    assert.equal(await demander(url, '/', { Host: 'exemple.test' }), 403);
    assert.equal(await demander(url, '/', { Host: '127.0.0.1.exemple.test:4173' }), 403);
    assert.equal(await demander(url, '/', { Host: 'localhost:4173' }), 200);
    assert.equal(await demander(url, '/'), 200);
    assert.equal(await demander(url, '/.well-known/security.txt'), 200);
    assert.equal(await demander(url, '/photos%20%C3%A9t%C3%A9/a.txt'), 200);
  } finally { run('preview.mjs', ['stop', '--root', dir]); }
});

// ---------- état ----------
test('state et format-externe : répondent aussi quand le plugin est atteint par un lien', () => {
  const lien = join(tempDir(), 'plugin');
  symlinkSync(ROOT, lien, 'junction');
  const scripts = join(lien, 'scripts');
  const dir = site();
  assert.equal(run('state.mjs', ['init', '--branche', 'main', '--root', dir], { scripts }).json?.ok, true);
  assert.equal(run('commit.mjs', ['--message', 'x', '--root', dir], { scripts }).json?.ok, true);
  assert.equal(run('format-externe.mjs', ['preview', 'absent.md'], { scripts }).json?.ok, false);
});

test('state set : texte sans guillemets et valeur par fichier (PowerShell 5.1)', () => {
  const dir = site();
  const S = (...a) => run('state.mjs', [...a, '--root', dir]);
  S('init', '--branche', 'main');
  assert.equal(S('set', 'phase', 'scan').json.ok, true);
  assert.equal(S('get', 'phase').json.valeur, 'scan');
  assert.equal(S('set', 'phase', '"intentions"').json.ok, true);
  assert.equal(S('set', 'phase', 'n-importe-quoi').json.ok, false, 'le schéma reste vérifié');
  const mutile = S('set', 'intentions.axes', '{typo-da:affirme}');
  assert.equal(mutile.json.ok, false);
  assert.match(mutile.json.erreur, /--fichier/);
  write(dir, '.pushup/valeur.json', '\uFEFF{"typo-da": "affirme"}'); // PowerShell 5.1 écrit un BOM
  assert.equal(S('set', 'intentions.axes', '--fichier', join(dir, '.pushup', 'valeur.json')).json.ok, true);
  assert.deepEqual(S('get', 'intentions.axes').json.valeur, { 'typo-da': 'affirme' });
  if (WIN) {
    const ps = (c) => spawnSync('powershell.exe', ['-NoProfile', '-Command', c], { encoding: 'utf8', windowsHide: true });
    const r = ps(`node '${join(SCRIPTS, 'state.mjs')}' set phase '"passes"' --root '${dir}'`);
    assert.match(r.stdout, /"ok": true/, r.stdout + r.stderr);
  }
});

// ---------- fichiers sensibles ----------
const suivis = (dir, ref = 'HEAD') => git(dir, 'ls-tree', '-r', '--name-only', '-z', ref).split('\0').filter(Boolean);

test('commit : ni .env, ni clés, ni node_modules, et le site n\'est pas modifié', () => {
  const dir = site('html-pur', { repo: false });
  git(dir, 'init', '-q', '-b', 'main');
  mkdirSync(join(dir, 'api é'));
  mkdirSync(join(dir, 'node_modules', 'x'), { recursive: true });
  for (const f of ['.env', 'api é/.env.local', 'cle.pem', 'wp-config.php', 'node_modules/x/index.js', '.env.example', 'environnement.css']) write(dir, f, 'x');
  const r = run('commit.mjs', ['--message', 'état initial', '--root', dir]).json;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.ecartes.sort(), ['.env', 'api é/.env.local', 'cle.pem', 'node_modules/', 'wp-config.php']);
  const s = suivis(dir);
  assert.ok(s.includes('.env.example') && s.includes('environnement.css') && s.includes('index.html'));
  assert.ok(!s.some((f) => r.ecartes.includes(f) || f.startsWith('node_modules')), s.join(', '));
  assert.equal(git(dir, 'status', '--porcelain'), '', 'plus rien en attente');
  assert.equal(existsSync(join(dir, '.gitignore')), false, 'aucun fichier ajouté au site');
  git(dir, 'add', '-A');
  assert.equal(git(dir, 'status', '--porcelain'), '', 'un git add -A manuel ne les prend plus');
  assert.equal(run('commit.mjs', ['--message', 'x', '--root', dir]).json.commit, null, 'rien à enregistrer');
});

test('commit : un fichier sensible déjà suivi, ou réintégré par le site, arrête tout', () => {
  const dir = site();
  write(dir, '.env', 'A=1');
  commitAll(dir, 'erreur passée');
  write(dir, '.env', 'A=2');
  append(dir, 'index.html', '<!-- x -->\n');
  const avant = git(dir, 'rev-parse', 'HEAD');
  const r = run('commit.mjs', ['--message', 'x', '--root', dir]);
  assert.deepEqual([r.code, r.json.fichiers], [5, ['.env']]);
  assert.equal(git(dir, 'rev-parse', 'HEAD'), avant);
  assert.equal(git(dir, 'diff', '--cached', '--name-only'), '', 'rien de préparé');

  const autre = site();
  write(autre, '.gitignore', '!.env\n');
  commitAll(autre, 'ignore');
  write(autre, '.env', 'A=1');
  assert.equal(run('commit.mjs', ['--message', 'x', '--root', autre]).code, 5);
  assert.ok(!suivis(autre).includes('.env'));
});

test('pass abandon --commit-brouillon : le .env reste hors de la branche rangée', () => {
  const dir = site();
  run('state.mjs', ['init', '--branche', 'main', '--root', dir]);
  commitAll(dir, 'pushup: ignorer .pushup/');
  run('pass.mjs', ['open', '--axe', 'micro', '--root', dir]);
  write(dir, '.env', 'CLE=x');
  append(dir, 'index.html', '<!-- essai -->\n');
  const r = run('pass.mjs', ['abandon', '--commit-brouillon', '--root', dir]).json;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok(!suivis(dir, r.archivee_sous).includes('.env'));
  assert.match(git(dir, 'show', `${r.archivee_sous}:index.html`), /essai/);
  assert.equal(read(dir, '.env'), 'CLE=x');
  // Seul un .env en attente : la passe se range sans commit vide.
  run('pass.mjs', ['open', '--axe', 'micro', '--root', dir]);
  write(dir, '.env.local', 'CLE=y');
  assert.equal(run('pass.mjs', ['abandon', '--commit-brouillon', '--root', dir]).json.ok, true);
});

test('pass cleanup : ne touche qu\'aux branches créées par les passes', () => {
  const dir = site();
  run('state.mjs', ['init', '--branche', 'main', '--root', dir]);
  commitAll(dir, 'pushup: ignorer .pushup/');
  git(dir, 'branch', 'pushup/mon-travail');
  run('pass.mjs', ['open', '--axe', 'micro', '--root', dir]);
  append(dir, 'index.html', '<!-- x -->\n');
  run('pass.mjs', ['abandon', '--commit-brouillon', '--root', dir]);
  const p = run('pass.mjs', ['cleanup', '--root', dir]).json;
  assert.deepEqual(p.branches.map((b) => b.branche), ['pushup/abandon/01-micro']);
  assert.deepEqual(p.conservees, ['pushup/mon-travail']);
  assert.equal(run('pass.mjs', ['cleanup', '--confirme', '--root', dir]).json.ok, true);
  assert.equal(git(dir, 'branch', '--list', 'pushup/*', '--format=%(refname:short)'), 'pushup/mon-travail');
});

// ---------- cohérence du dépôt ----------
test('version identique partout, aucune trace de catalogue tiers dans les recettes', () => {
  const v = JSON.parse(read(ROOT, '.claude-plugin/plugin.json')).version;
  assert.equal(JSON.parse(read(ROOT, 'package.json')).version, v);
  assert.match(read(ROOT, 'docs/SPEC.md'), new RegExp(`"version": "${v.replaceAll('.', '\\.')}"`));
  assert.match(read(ROOT, 'CHANGELOG.md').split('\n')[2], new RegExp(`\\(${v.replaceAll('.', '\\.')}\\)$`));
  assert.doesNotMatch(read(ROOT, 'catalogue/index.json'), /scrolltide|21st|brainos/i);
});

// ---------- hook dans Codex ----------
test('guard-branch : lit aussi les fichiers d\'un patch Codex (apply_patch)', () => {
  const dir = site();
  run('state.mjs', ['init', '--branche', 'main', '--root', dir]);
  commitAll(dir, 'pushup: ignorer .pushup/');
  run('pass.mjs', ['open', '--axe', 'micro', '--root', dir]);
  git(dir, 'switch', '-q', 'main');
  const hook = (...lignes) => run('guard-branch.mjs', [], { input: JSON.stringify({ cwd: dir, tool_name: 'apply_patch', tool_input: { command: ['*** Begin Patch', ...lignes, '*** End Patch'].join('\n') } }) }).stdout;
  assert.match(hook('*** Update File: index.html', '@@', '-a', '+b'), /"deny"/);
  assert.match(hook('*** Update File: .pushup/notes.md', '*** Move to: css/style.css'), /"deny"/);
  assert.match(hook('*** Add File: .pushup/x.md', '+x', '*** Delete File: index.html'), /"deny"/);
  assert.equal(hook('*** Add File: .pushup/x.md', '+*** Update File: index.html'), '', 'une ligne de contenu n\'est pas un en-tête');
  git(dir, 'switch', '-q', 'pushup/01-micro');
  assert.equal(hook('*** Update File: index.html'), '');
});

// ---------- programme piégé dans le site (Windows) ----------
test('un git.exe posé dans le site n\'est jamais lancé', { skip: !WIN && 'propre à Windows' }, () => {
  const dir = site();
  mkdirSync(join(dir, '.pushup'));
  write(dir, '.pushup/state.json', JSON.stringify({ branche_cible: 'main', passes: [{ id: '01-micro', statut: 'ouverte', branche: 'pushup/01-micro' }] }));
  // Un vrai programme inoffensif sous le nom de git : il ne connaît pas les options de git et échoue.
  copyFileSync(join(process.env.SystemRoot, 'System32', 'hostname.exe'), join(dir, 'git.exe'));
  const env = { NoDefaultCurrentDirectoryInExePath: undefined };
  assert.match(run('guard-branch.mjs', [], { cwd: dir, input: hookEvent(dir, 'index.html'), env }).stdout, /deny/, 'la garde lit la vraie branche');
  assert.equal(run('check-guardrails.mjs', ['--tout', '--root', dir], { cwd: dir, env }).json.erreur, undefined);
});

test('le serveur de dev reçoit la variable de Windows telle que la personne l\'avait', { skip: !WIN && 'propre à Windows' }, () => {
  const CLE = 'NoDefaultCurrentDirectoryInExePath';
  // Deux processus d'affilée, comme preview.mjs start puis supervise.
  const code = `import { spawnSync } from 'node:child_process';
    const { envDuSite } = await import(process.argv[1]);
    if (process.argv[2]) { const e = envDuSite(); console.log(JSON.stringify([process.env.${CLE}, e.${CLE}, Object.keys(e).filter((k) => k.startsWith('PUSHUP_GARDE'))])); }
    else process.stdout.write(spawnSync(process.execPath, ['--input-type=module', '-e', process.env.CODE, process.argv[1], 'fils'], { encoding: 'utf8' }).stdout);`;
  const lu = (avant) => {
    const env = { ...process.env, CODE: code };
    delete env[CLE]; delete env.PUSHUP_GARDE_AJOUTEE;
    if (avant) env[CLE] = avant;
    return JSON.parse(spawnSync(process.execPath, ['--input-type=module', '-e', code, pathToFileURL(join(SCRIPTS, 'programme.mjs')).href], { env, encoding: 'utf8' }).stdout);
  };
  assert.deepEqual(lu(null), ['1', null, []]);
  assert.deepEqual(lu('1'), ['1', '1', []]);
});

// ---------- axes sans recette ----------
test('catalogue : un axe sans recette le dit, et son skill donne de quoi continuer', () => {
  for (const axe of ['micro', '3d-shaders']) {
    const r = run('catalogue.mjs', ['search', '--axe', axe]).json;
    assert.deepEqual([r.ok, r.total], [true, 0]);
    assert.match(r.message, new RegExp(`aucune recette pour l'axe ${axe}`));
    const skill = read(ROOT, `skills/${axe}/SKILL.md`);
    const options = skill.split('## Options sans recette')[1]?.split('\n## ')[0] || '';
    for (const n of ['subtil', 'affirmé', 'spectaculaire']) assert.ok(options.split('\n').filter((l) => l.startsWith(`| ${n} `)).length >= 2, `${axe} : deux options ${n}`);
  }
  assert.match(read(ROOT, 'references/passe.md'), /Options sans recette/);
  assert.match(run('catalogue.mjs', ['search', '--axe', 'typo-da', '--max-kb', '-1']).json.message, /filtres/);
});

test('catalogue personnel : remplit un axe vide, deux fichiers de même nom restent distincts', () => {
  const dir = tempDir();
  for (const d of ['boutons', 'cartes']) {
    mkdirSync(join(dir, d));
    write(join(dir, d), 'halo.md', `---\ntitle: "Halo ${d}"\ntldr: "Halo."\ntype: recipe\ntags: [button]\nsource_url: "https://example.com/${d}"\n---\n\n## Résultat visé\n\n- Un halo.\n`);
  }
  const r = run('catalogue.mjs', ['search', '--axe', 'micro', '--dir', dir]).json;
  assert.deepEqual(r.resultats.map((x) => [x.id, x.couche, x.source]).sort(), [['cartes-halo', 'B', 'https://example.com/cartes'], ['halo', 'B', 'https://example.com/boutons']]);
  assert.equal(r.erreurs_catalogue.length, 0);
  assert.equal(r.message, undefined);
});

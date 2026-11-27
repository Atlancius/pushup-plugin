// Parcours complet du wizard au niveau des scripts : préparation, scan, intentions,
// direction par variantes, passes typo et scroll avec recettes réelles, garde-fous,
// passe abandonnée, contrôle final, rapport et nettoyage. Les décisions que le
// wizard demande à la personne sont prises ici de façon fixe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { site, run, git, write, append, read, commitAll, hookEvent, ROOT, get } from './helpers.mjs';

test('parcours complet Pushup sur un site HTML pur', async (t) => {
  const dir = site('html-pur');
  const S = (...a) => run('state.mjs', [...a, '--root', dir]);
  const P = (...a) => run('pass.mjs', [...a, '--root', dir]);

  // Phase 0 — préparation
  const d = run('detect-stack.mjs', ['--root', dir]).json;
  assert.equal(d.git.propre, true);
  assert.equal(S('init', '--branche', d.git.branche).json.ok, true);
  commitAll(dir, 'pushup: ignorer .pushup/');
  S('set', 'famille', JSON.stringify(d.famille));
  S('set', 'preview', JSON.stringify({ commande: null, port: d.preview.port }));
  S('set', 'outils', '{"captures": false, "pencil": false, "figma": false, "mcp_21st": false}');
  S('set', 'phase', '"scan"');

  // Phase 1 — scan (preview réelle)
  const pv = run('preview.mjs', ['start', '--root', dir]).json;
  t.after(() => run('preview.mjs', ['stop', '--root', dir]));
  assert.equal(pv.ok, true);
  assert.equal((await get(pv.url)).status, 200);
  mkdirSync(join(dir, '.pushup', 'rapport'), { recursive: true });
  write(dir, '.pushup/rapport/00-scan.md', '# Scan\n\n- Note de départ : 41/100\n');
  S('set', 'notes', '{"depart": 41, "actuelle": 41}');
  S('set', 'phase', '"intentions"');

  // Phase 2 — intentions
  S('set', 'intentions.ambiance', '["editorial", "minimal"]');
  S('set', 'intentions.axes', '{"typo-da": "affirme", "scroll-motion": "subtil"}');
  S('set', 'intentions.perimetre', '["/"]');
  S('set', 'intentions.contraintes', '[]');
  S('set', 'intentions.budget', '{"lcp_mobile_s": 2.5, "js_ajoute_kb": 150}');
  S('set', 'phase', '"direction"');
  assert.equal(S('validate').json.ok, true);

  // Phase 3 — direction : trois variantes derrière ?variant=, puis nettoyage
  assert.equal(P('open', '--axe', 'direction').json.ok, true);
  S('set', 'direction', '{"statut": "a-choisir", "choix": null}');
  mkdirSync(join(dir, 'pushup-variantes'));
  for (const [v, bg] of [['a', '#f4efe6'], ['b', '#0b0d10'], ['c', '#e9ff3d']]) {
    write(dir, `pushup-variantes/variante-${v}.css`, `/* pushup:variantes:debut */\n:root[data-pushup-variant="${v}"] body { background: ${bg}; }\n/* pushup:variantes:fin */\n`);
  }
  write(dir, 'index.html', read(dir, 'index.html').replace('<head>', '<head>\n<!-- pushup:variantes:debut -->\n<link rel="stylesheet" href="/pushup-variantes/variante-b.css">\n<!-- pushup:variantes:fin -->'));
  commitAll(dir, 'pushup: trois variantes de direction');
  assert.ok((await (await get(`${pv.url}pushup-variantes/variante-b.css`)).text()).includes('#0b0d10'));
  // Choix B : nettoyage décrit dans references/variantes.md
  write(dir, 'css/direction.css', ':root { --fond: #0b0d10; }\nbody { background: var(--fond); color: #e8e6e1; }\n');
  write(dir, 'index.html', read(dir, 'index.html').replace(/\n<!-- pushup:variantes:debut -->[\s\S]*?<!-- pushup:variantes:fin -->/, '\n<link rel="stylesheet" href="css/direction.css">'));
  for (const v of ['a', 'b', 'c']) git(dir, 'rm', '-q', `pushup-variantes/variante-${v}.css`);
  commitAll(dir, 'pushup: direction b retenue');
  // Hors passe de direction, check-guardrails bloque tout reste du mécanisme (règle restes-variantes).
  const g1 = run('check-guardrails.mjs', ['--root', dir]);
  assert.equal(g1.code, 0, JSON.stringify(g1.json.bloquants));
  assert.equal(P('merge', '--message', 'variante b « Nocturne »').json.ok, true);
  S('set', 'direction', '{"statut": "retenue", "choix": "b"}');
  write(dir, '.pushup/direction.md', '# Direction retenue — Nocturne\n\n- Palette : fond #0b0d10, texte #e8e6e1\n');
  S('set', 'phase', '"passes"');

  // Phase 4 — passe typo-da avec une recette réelle du catalogue
  const reco = run('catalogue.mjs', ['search', '--axe', 'typo-da', '--famille', 'html', '--ambiance', 'editorial,minimal', '--max-kb', '150']).json;
  assert.ok(reco.resultats.some((r) => r.id === 'echelle-typo-fluide'));
  assert.equal(P('open', '--axe', 'typo-da').json.ok, true);
  // Le hook protège main pendant la passe.
  git(dir, 'switch', '-q', 'main');
  assert.match(run('guard-branch.mjs', [], { input: hookEvent(dir, 'index.html') }).stdout, /deny/);
  git(dir, 'switch', '-q', 'pushup/02-typo-da');
  assert.doesNotMatch(run('guard-branch.mjs', [], { input: hookEvent(dir, 'index.html') }).stdout, /deny/);
  append(dir, 'css/direction.css', ':root { --step-0: clamp(1rem, 0.95rem + 0.25vw, 1.125rem); --step-4: clamp(2.07rem, 1.6rem + 2.3vw, 3.55rem); }\nh1 { font-size: var(--step-4); line-height: 1.05; }\np { font-size: var(--step-0); max-width: 65ch; }\n');
  commitAll(dir, 'pushup: typo-da — échelle fluide');
  assert.equal(run('check-guardrails.mjs', ['--root', dir]).code, 0);
  assert.equal(P('boucle').json.boucles, 1);
  assert.equal(P('merge', '--message', 'échelle typographique fluide').json.ok, true);

  // Passe scroll-motion : première version fautive, bloquée, corrigée, gardée
  assert.equal(P('open', '--axe', 'scroll-motion').json.ok, true);
  append(dir, 'css/direction.css', '.reveal { opacity: 0; transition: all .4s; }\n');
  commitAll(dir, 'pushup: scroll-motion — apparitions (brouillon)');
  const bad = run('check-guardrails.mjs', ['--root', dir]);
  assert.equal(bad.code, 1);
  write(dir, 'css/direction.css', read(dir, 'css/direction.css').replace('.reveal { opacity: 0; transition: all .4s; }\n',
    '@supports (animation-timeline: view()) {\n  @media (prefers-reduced-motion: no-preference) {\n    .reveal { animation: apparition linear both; animation-timeline: view(); animation-range: entry 0% cover 30%; }\n  }\n}\n@keyframes apparition { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }\n'));
  commitAll(dir, 'pushup: scroll-motion — apparitions gardées');
  const good = run('check-guardrails.mjs', ['--root', dir]);
  assert.equal(good.code, 0, JSON.stringify(good.json.bloquants));
  assert.equal(P('merge', '--message', 'apparitions au scroll en CSS').json.ok, true);

  // Une passe micro abandonnée ne laisse aucune trace sur main
  const avant = git(dir, 'rev-parse', 'main');
  P('open', '--axe', 'micro');
  append(dir, 'index.html', '<!-- essai micro -->\n');
  assert.equal(P('abandon', '--commit-brouillon').json.ok, true);
  assert.equal(git(dir, 'rev-parse', 'main'), avant);
  S('set', 'notes.actuelle', '67');
  S('set', 'phase', '"controle"');

  // Phase 5 — contrôle final sur tout le site
  const fin = run('check-guardrails.mjs', ['--tout', '--root', dir]);
  assert.equal(fin.code, 0, JSON.stringify(fin.json.bloquants));
  S('set', 'phase', '"recap"');

  // Phase 6 — récap, rapport, nettoyage
  write(dir, '.pushup/rapport/passes.md', '| Passe | Recette | Couche |\n|---|---|---|\n| 02-typo-da | echelle-typo-fluide | A |\n| 03-scroll-motion | apparition-au-scroll-css | A |\n');
  const rep = run('report.mjs', ['--root', dir]).json;
  assert.equal(rep.ok, true);
  const html = read(dir, '.pushup/rapport/index.html');
  assert.match(html, /\+26/);
  assert.match(html, /abandonnée/);
  const cl = P('cleanup').json;
  assert.equal(cl.branches.length, 4);
  assert.equal(P('cleanup', '--confirme').json.ok, true);
  S('set', 'phase', '"termine"');
  assert.equal(S('validate').json.ok, true);
  assert.equal(git(dir, 'status', '--porcelain'), '');

  // Preview finale : la direction et les apparitions sont servies
  const css = await (await get(`${pv.url}css/direction.css`)).text();
  assert.match(css, /animation-timeline: view\(\)/);
  assert.equal(run('preview.mjs', ['stop', '--root', dir]).json.arrete, true);
  assert.ok(existsSync(join(ROOT, 'catalogue', 'index.json')));
  assert.ok(readdirSync(join(dir, '.pushup', 'rapport')).includes('index.html'));
});

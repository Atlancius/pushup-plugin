#!/usr/bin/env node
// Rapport HTML hors ligne de la session Pushup : .pushup/rapport/index.html
//
//   node report.mjs [--root <site>]
//
// Rassemble : notes avant/après, passes, direction, journal des passes (recettes,
// crédits, licences) et captures avant/après. Aucune ressource externe.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseArgs, siteRoot, statePath, stateDir, readJson, git, print, fail } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = siteRoot(args);
const s = readJson(statePath(root), null);
if (!s) fail('aucun état Pushup dans ce site', 3);

const dir = stateDir(root);
const out = join(dir, 'rapport');
mkdirSync(out, { recursive: true });

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);

// Markdown minimal : titres, listes, tableaux, gras, code, liens http.
function md(text) {
  if (!text) return '<p class="vide">Rien d\'enregistré.</p>';
  const inline = (t) => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let list = false;
  let table = null;
  const flush = () => {
    if (list) { html.push('</ul>'); list = false; }
    if (table) {
      const rows = table.filter((r) => !/^\|?\s*:?-{2,}/.test(r));
      html.push('<table>' + rows.map((r, i) => '<tr>' + r.replace(/^\||\|$/g, '').split('|').map((c) => (i === 0 ? `<th>${inline(c.trim())}</th>` : `<td>${inline(c.trim())}</td>`)).join('') + '</tr>').join('') + '</table>');
      table = null;
    }
  };
  for (const l of lines) {
    if (/^\|/.test(l.trim())) { if (list) { html.push('</ul>'); list = false; } (table ||= []).push(l.trim()); continue; }
    if (table) flush();
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if (h) { flush(); const n = Math.min(h[1].length + 2, 6); html.push(`<h${n}>${inline(h[2])}</h${n}>`); continue; }
    const li = l.match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/);
    if (li) { if (!list) { html.push('<ul>'); list = true; } html.push(`<li>${inline(li[1])}</li>`); continue; }
    if (!l.trim()) { flush(); continue; }
    flush();
    html.push(`<p>${inline(l)}</p>`);
  }
  flush();
  return html.join('\n');
}

// Captures : regroupées par dossier de passe, avant/après côte à côte quand le nom correspond.
function captures() {
  const base = join(dir, 'captures');
  if (!existsSync(base)) return '<p class="vide">Aucune capture (validation à l\'œil).</p>';
  const blocks = [];
  for (const d of readdirSync(base).sort()) {
    const p = join(base, d);
    if (!statSync(p).isDirectory()) continue;
    const imgs = readdirSync(p).filter((f) => /\.png$/i.test(f)).sort();
    if (!imgs.length) continue;
    const figs = imgs.map((f) => {
      const src = relative(out, join(p, f)).split(sep).join('/');
      return `<figure><a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(f)}"></a><figcaption>${esc(f.replace(/\.png$/, ''))}</figcaption></figure>`;
    }).join('');
    blocks.push(`<h3>${esc(d)}</h3><div class="grille">${figs}</div>`);
  }
  return blocks.join('\n') || '<p class="vide">Aucune capture.</p>';
}

const statutLabel = { fusionnee: 'gardée', abandonnee: 'abandonnée', annulee: 'annulée', ouverte: 'en cours' };
const passes = (s.passes || []).map((p) => `<tr><td>${esc(p.id)}</td><td>${esc(p.axe)}</td><td class="st-${esc(p.statut)}">${esc(statutLabel[p.statut] || p.statut)}</td><td>${esc(p.message || '')}</td><td><code>${esc((p.merge || p.revert || '').slice(0, 7))}</code></td></tr>`).join('');
const depart = s.notes?.depart;
const actuelle = s.notes?.actuelle;
const gain = Number.isInteger(depart) && Number.isInteger(actuelle) ? actuelle - depart : null;
const branche = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']).out;
const amb = (s.intentions?.ambiance || []).join(', ');
const axes = Object.entries(s.intentions?.axes || {}).map(([a, n]) => `${a} (${n})`).join(', ');

const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rapport Pushup</title>
<style>
:root{--bg:#f6f4ef;--fg:#1b1a17;--mute:#6b665d;--line:#d9d4c9;--card:#fff;--ok:#1f7a4d;--ko:#a33a2b;--accent:#1b1a17}
@media (prefers-color-scheme:dark){:root{--bg:#121211;--fg:#ece9e2;--mute:#a29d93;--line:#2c2b28;--card:#1b1a18;--ok:#5fc08f;--ko:#e07a6a;--accent:#ece9e2}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1100px;margin:0 auto;padding:48px 20px 80px}h1{font-size:clamp(2rem,5vw,3.4rem);line-height:1.05;margin:0 0 8px;letter-spacing:-.02em}
h2{margin:56px 0 16px;font-size:1.4rem;border-top:1px solid var(--line);padding-top:24px}h3{margin:28px 0 10px;font-size:1.05rem}
.meta{color:var(--mute)}.notes{display:flex;gap:16px;flex-wrap:wrap;margin:28px 0}.note{background:var(--card);border:1px solid var(--line);padding:18px 22px;min-width:150px}
.note b{display:block;font-size:2.4rem;line-height:1}.note span{color:var(--mute);font-size:.85rem}.gain b{color:var(--ok)}
table{border-collapse:collapse;width:100%;background:var(--card);margin:8px 0;font-size:.93rem}th,td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
.st-fusionnee{color:var(--ok)}.st-abandonnee,.st-annulee{color:var(--ko)}code{font:13px ui-monospace,Consolas,monospace}
.grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}figure{margin:0;background:var(--card);border:1px solid var(--line)}
figure img{display:block;width:100%;height:220px;object-fit:cover;object-position:top}figcaption{padding:6px 8px;font-size:.8rem;color:var(--mute)}
.vide{color:var(--mute)}a{color:inherit}
</style></head><body><main>
<p class="meta">Rapport Pushup · ${esc(new Date().toLocaleString('fr-FR'))} · branche ${esc(branche)}</p>
<h1>Ce qui a changé sur ton site</h1>
<p class="meta">Ambiance : ${esc(amb || 'non précisée')} · Axes : ${esc(axes || 'aucun')}</p>
<div class="notes">
<div class="note"><span>Note de départ</span><b>${esc(depart ?? '?')}</b></div>
<div class="note"><span>Note actuelle</span><b>${esc(actuelle ?? '?')}</b></div>
${gain !== null ? `<div class="note gain"><span>Progression</span><b>${gain >= 0 ? '+' : ''}${gain}</b></div>` : ''}
</div>
<h2>Passes</h2>
${passes ? `<table><tr><th>Passe</th><th>Axe</th><th>Décision</th><th>Résumé</th><th>Commit</th></tr>${passes}</table>` : '<p class="vide">Aucune passe.</p>'}
<h2>Direction retenue</h2>
${md(read(join(dir, 'direction.md')))}
<h2>Recettes utilisées, crédits et licences</h2>
${md(read(join(out, 'passes.md')))}
<h2>Scan de départ</h2>
${md(read(join(out, '00-scan.md')))}
${read(join(out, 'critique.md')) ? `<h2>Relecture indépendante</h2>${md(read(join(out, 'critique.md')))}` : ''}
<h2>Captures</h2>
${captures()}
</main></body></html>
`;

writeFileSync(join(out, 'index.html'), html, 'utf8');
print({ ok: true, fichier: join(out, 'index.html'), passes: (s.passes || []).length, note_depart: depart ?? null, note_actuelle: actuelle ?? null });

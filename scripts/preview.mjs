#!/usr/bin/env node
// Serveur de preview local du site.
//
//   node preview.mjs start  [--root <site>] [--commande "<cmd>"] [--port <n>] [--timeout <s>]
//   node preview.mjs start  --url <adresse locale>   (site déjà servi ailleurs : on s'y branche)
//   node preview.mjs status [--root <site>]
//   node preview.mjs stop   [--root <site>]
//   node preview.mjs serve  --root <site> --port <n>     (interne : serveur statique)
//
// Sans --commande, la stack est détectée. Un site HTML pur est servi par un
// serveur statique Node intégré, lié à 127.0.0.1 uniquement. Il ne sert jamais un
// fichier caché (.env, .git…) ni un fichier hors du site, et n'accepte que l'hôte local.
import { createServer } from 'node:http';
import { createReadStream, createWriteStream, existsSync, statSync, openSync, readFileSync, mkdirSync, unlinkSync, realpathSync } from 'node:fs';
import { join, resolve, relative, isAbsolute, extname, normalize, sep } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import { parseArgs, siteRoot, stateDir, readJson, writeJson, print, fail } from './lib.mjs';
import { envDuSite, lancer } from './programme.mjs';

const SELF = fileURLToPath(import.meta.url);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.hdr': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.wasm': 'application/wasm',
};

const infoPath = (root) => join(stateDir(root), 'preview.json');
const logPath = (root) => join(stateDir(root), 'preview.log');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function portFree(port) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(port, '127.0.0.1');
  });
}

async function freePort(start) {
  for (let p = start; p < start + 50; p++) if (await portFree(p)) return p;
  throw new Error(`aucun port libre entre ${start} et ${start + 49}`);
}

async function responds(url, timeoutMs = 2000) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const r = await fetch(url, { signal: ctrl.signal, redirect: 'manual' });
    clearTimeout(t);
    return r.status > 0 && r.status < 500;
  } catch { return false; }
}

function alive(pid) {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

/** Ligne de commande d'un processus, ou null si le système ne la donne pas. */
function ligneDeCommande(pid) {
  const lire = (cmd, a) => { const r = lancer(cmd, a, { encoding: 'utf8', windowsHide: true, timeout: 20000 }); return r.status === 0 && r.stdout.trim() ? r.stdout.trim() : null; };
  if (process.platform === 'win32') {
    return lire('powershell', ['-NoProfile', '-NonInteractive', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${Number(pid)}').CommandLine`]);
  }
  try { return readFileSync(`/proc/${Number(pid)}/cmdline`, 'utf8').replace(/\0/g, ' ').trim() || null; } catch {}
  return lire('ps', ['-ww', '-o', 'command=', '-p', String(Number(pid))]);
}

/**
 * Le processus noté dans preview.json est-il encore la preview de Pushup ? Le système
 * réattribue les numéros : sans ce contrôle, on arrêterait un programme de la personne.
 * Renvoie 'oui', 'non' (arrêté, ou numéro repris par un autre) ou 'inconnu'.
 */
function identite(info) {
  if (!info?.pid || !alive(info.pid)) return 'non';
  const ligne = ligneDeCommande(info.pid);
  if (!ligne) return alive(info.pid) ? 'inconnu' : 'non';
  // Une preview lancée avant la version 1.1.0 n'a pas de jeton : on reconnaît alors le script.
  if (info.jeton) return ligne.includes(info.jeton) ? 'oui' : 'non';
  return /preview\.mjs"?\s+(serve|supervise)\b/.test(ligne) ? 'oui' : 'non';
}

function killTree(pid) {
  if (!alive(pid)) return;
  if (process.platform === 'win32') lancer('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
  else { try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch {} } }
}

// ---------- serveur statique ----------
const HOTES = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Un nom caché, ou sous Windows un flux NTFS (« .git::$INDEX_ALLOCATION ») ; `.well-known` est public. */
const segmentInterdit = (s) => (s.startsWith('.') && s !== '.well-known') || (process.platform === 'win32' && s.includes(':'));

/**
 * Vérifie le chemin réel : il suit les liens symboliques et rétablit la casse et les
 * noms courts de Windows (« GIT~1 » vaut « .git »).
 */
function servable(baseReelle, file) {
  const rel = relative(baseReelle, realpathSync.native(file));
  if (isAbsolute(rel) || rel.split(sep)[0] === '..') return false;
  return !rel.split(sep).some(segmentInterdit);
}

function serve(root, port) {
  const base = resolve(root);
  const baseReelle = realpathSync.native(base);
  const server = createServer((req, res) => {
    // Une page web ouverte ailleurs pourrait viser ce serveur par un nom de domaine à elle.
    if (!HOTES.has(String(req.headers.host || '').toLowerCase().replace(/:\d+$/, ''))) { res.writeHead(403).end('Interdit'); return; }
    let urlPath;
    try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    let file = normalize(join(base, urlPath));
    if (file !== base && !file.startsWith(base + sep)) { res.writeHead(403).end('Interdit'); return; }
    if (relative(base, file).split(sep).some(segmentInterdit)) { res.writeHead(404).end(); return; }
    try {
      if (existsSync(file) && statSync(file).isDirectory()) {
        // Sans barre finale, les liens relatifs de la page casseraient : on redirige.
        if (!urlPath.endsWith('/')) { res.writeHead(301, { Location: urlPath + '/' }).end(); return; }
        file = join(file, 'index.html');
      }
      else if (!existsSync(file) && !extname(file) && existsSync(file + '.html')) file += '.html';
      if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Page introuvable'); return; }
      if (!servable(baseReelle, file)) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      createReadStream(file).pipe(res);
    } catch { res.writeHead(500).end(); }
  });
  // Le port demandé peut être pris entre la vérification et l'écoute : on essaie
  // les suivants, puis on annonce le port réel dans le journal.
  let tries = 0;
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE' && tries++ < 50) server.listen(++port, '127.0.0.1');
    else { console.error(`[pushup] serveur statique : ${e.message}`); process.exit(1); }
  });
  server.on('listening', () => console.log(`PUSHUP_STATIC http://127.0.0.1:${server.address().port}/`));
  server.listen(port, '127.0.0.1');
}

// ---------- superviseur ----------
function supervise(root, commande, port) {
  const env = { ...envDuSite(), BROWSER: 'none', FORCE_COLOR: '0', NO_COLOR: '1' };
  if (port) env.PORT = String(port);
  const log = createWriteStream(logPath(root), { flags: 'a' });
  const child = spawn(commande, { cwd: root, shell: true, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  child.on('exit', (code) => { log.write(`
[pushup] processus terminé, code ${code}
`); log.end(() => process.exit(code ?? 1)); });
  const quit = () => { killTree(child.pid); process.exit(0); };
  process.on('SIGTERM', quit);
  process.on('SIGINT', quit);
}

// ---------- démarrage ----------
function detect(root) {
  const r = spawnSync(process.execPath, [join(SELF, '..', 'detect-stack.mjs'), '--root', root], { encoding: 'utf8', windowsHide: true });
  try { return JSON.parse(r.stdout); } catch { return null; }
}

async function start(root, args) {
  const prev = readJson(infoPath(root), null);
  const id = prev ? identite(prev) : 'non';
  if (prev && (prev.type === 'url' || id === 'oui') && (await responds(prev.url)) && typeof args.url !== 'string') return print({ ok: true, deja_lance: true, ...prev });
  if (id === 'oui') killTree(prev.pid);

  // Site déjà servi par un autre outil (WordPress local, MAMP, Docker…) : on s'y branche sans rien lancer.
  if (typeof args.url === 'string') {
    let u;
    try { u = new URL(args.url); } catch { fail('--url : adresse invalide'); }
    if (!['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) && !u.hostname.endsWith('.local') && !u.hostname.endsWith('.test')) fail('--url : seulement une adresse locale (localhost, 127.0.0.1, *.local, *.test)');
    if (!(await responds(u.href))) fail(`rien ne répond sur ${u.href} : lancer d'abord le serveur du site`);
    mkdirSync(stateDir(root), { recursive: true });
    const info = { pid: null, url: u.href, type: 'url', commande: 'serveur existant', port: Number(u.port) || (u.protocol === 'https:' ? 443 : 80), demarre: new Date().toISOString(), log: null };
    writeJson(infoPath(root), info);
    return print({ ok: true, ...info });
  }

  let commande = typeof args.commande === 'string' ? args.commande : null;
  let port = args.port ? Number(args.port) : null;
  let type = commande ? 'script' : null;
  if (!commande) {
    const d = detect(root);
    if (!d || !d.ok) fail('détection de la stack impossible');
    type = d.preview.type;
    if (type === 'script') { commande = d.preview.commande; port = port || d.preview.port; }
    else if (type === 'statique') port = port || d.preview.port;
    else if (type === 'url') fail('ce site tourne dans son propre serveur : relancer avec --url <adresse locale du site>', 2, { avertissements: d.avertissements });
    else fail('stack non reconnue : relancer avec --commande "<commande qui lance le site>" ou --url <adresse où il tourne déjà>', 2, { avertissements: d.avertissements });
  }

  mkdirSync(stateDir(root), { recursive: true });
  const out = openSync(logPath(root), 'w');
  const jeton = randomBytes(12).toString('hex');
  let child;
  if (type === 'statique') {
    port = await freePort(port || 4173);
    child = spawn(process.execPath, [SELF, 'serve', '--root', root, '--port', String(port), '--jeton', jeton], { cwd: root, detached: true, stdio: ['ignore', out, out], windowsHide: true });
  } else {
    // Un superviseur Node détaché lance la commande et recopie sa sortie dans le
    // journal : sous Windows, un processus détaché perd la sortie héritée.
    const sup = [SELF, 'supervise', '--root', root, '--commande', commande, '--jeton', jeton];
    if (port) sup.push('--port', String(port));
    child = spawn(process.execPath, sup, { cwd: root, detached: true, stdio: ['ignore', out, out], windowsHide: true });
  }
  child.unref();

  const timeout = (Number(args.timeout) || 90) * 1000;
  const t0 = Date.now();
  let url = null;
  while (Date.now() - t0 < timeout) {
    await sleep(700);
    if (!alive(child.pid)) break;
    // L'URL vient toujours du journal du processus lancé, jamais d'un port supposé
    // qui pourrait appartenir à un autre serveur déjà allumé.
    const log = readFileSync(logPath(root), 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
    if (type === 'statique') {
      const m = log.match(/PUSHUP_STATIC (http:\/\/127\.0\.0\.1:\d+\/)/);
      if (m) url = m[1];
    } else {
      const m = log.match(/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0):\d+\/?/);
      if (m) url = m[0].replace('0.0.0.0', 'localhost');
    }
    if (url && (await responds(url))) {
      const info = { pid: child.pid, jeton, url, type, commande: commande || 'serveur statique Pushup', port: Number(new URL(url).port), demarre: new Date().toISOString(), log: logPath(root) };
      writeJson(infoPath(root), info);
      return print({ ok: true, ...info });
    }
  }
  const tail = existsSync(logPath(root)) ? readFileSync(logPath(root), 'utf8').split('\n').slice(-25).join('\n') : '';
  const stopped = !alive(child.pid);
  killTree(child.pid);
  fail(stopped ? 'la commande de preview s\'est arrêtée' : 'la preview n\'a pas répondu à temps', 1, { commande, journal_fin: tail });
}

async function status(root) {
  const info = readJson(infoPath(root), null);
  if (!info) return print({ ok: true, lance: false });
  const up = (info.type === 'url' || identite(info) !== 'non') && (await responds(info.url));
  return print({ ok: true, lance: up, ...info });
}

function stop(root) {
  const info = readJson(infoPath(root), null);
  if (!info) return print({ ok: true, arrete: false, raison: 'aucune preview connue' });
  // Un serveur existant (--url) n'a pas de pid : Pushup ne l'arrête jamais.
  const id = identite(info);
  if (id === 'inconnu') fail(`impossible de vérifier que le processus ${info.pid} est bien la preview : il n'a pas été arrêté. L'arrêter à la main si besoin.`, 1, { arrete: false, pid: info.pid });
  if (id === 'oui') killTree(info.pid);
  try { unlinkSync(infoPath(root)); } catch {}
  if (info.pid && id === 'non') return print({ ok: true, arrete: false, pid: info.pid, raison: 'la preview était déjà arrêtée' });
  return print({ ok: true, arrete: true, pid: info.pid });
}

const args = parseArgs(process.argv.slice(2));
const root = siteRoot(args);
const cmd = args._[0];
if (cmd === 'serve') serve(root, Number(args.port) || 4173);
else if (cmd === 'supervise') supervise(root, String(args.commande), args.port ? Number(args.port) : null);
else if (cmd === 'start') await start(root, args);
else if (cmd === 'status') await status(root);
else if (cmd === 'stop') stop(root);
else fail('commande inconnue : start | status | stop');

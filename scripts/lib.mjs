// Fonctions partagées des scripts Pushup. Node >= 20, aucune dépendance.
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, realpathSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Windows cherche un programme d'abord dans le dossier de travail : un `git.exe` ou un `npm.cmd` posé dans le
// site serait lancé à la place du vrai. Cette variable l'interdit, pour ce processus et ceux qu'il lance.
if (process.platform === 'win32') process.env.NoDefaultCurrentDirectoryInExePath = '1';

export const STATE_DIR = '.pushup';
export const STATE_FILE = 'state.json';

/** Lit `--cle valeur` et `--drapeau` ; le reste va dans `_`. */
export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}

export function siteRoot(args = {}) {
  return resolve(typeof args.root === 'string' ? args.root : process.cwd());
}

export function stateDir(root) { return join(root, STATE_DIR); }
export function statePath(root) { return join(root, STATE_DIR, STATE_FILE); }

export function readJson(path, fallback = undefined) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** Écriture atomique : fichier temporaire puis renommage. */
export function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  renameSync(tmp, path);
}

/** Vrai si le module est le script lancé, même à travers un lien symbolique ou une jonction. */
export function estLance(metaUrl) {
  if (!process.argv[1]) return false;
  try { return realpathSync.native(fileURLToPath(metaUrl)) === realpathSync.native(process.argv[1]); }
  catch { return false; }
}

/**
 * Lance git. `core.quotepath=false` : les noms accentués sortent tels quels, pas en
 * « "caf\303\251.css" ». Le tampon par défaut de Node (1 Mo) tronquerait la liste
 * des fichiers d'un gros dépôt.
 */
export function git(root, args) {
  const r = spawnSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), brut: r.stdout || '', err: (r.stderr || r.error?.message || '').trim() };
}

export function print(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
}

export function fail(message, code = 1, extra = {}) {
  process.stdout.write(JSON.stringify({ ok: false, erreur: message, ...extra }, null, 2) + '\n');
  process.exit(code);
}

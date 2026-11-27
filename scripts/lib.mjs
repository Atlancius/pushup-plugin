// Fonctions partagées des scripts Pushup. Node >= 20, aucune dépendance.
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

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

export function git(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}

export function print(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
}

export function fail(message, code = 1, extra = {}) {
  process.stdout.write(JSON.stringify({ ok: false, erreur: message, ...extra }, null, 2) + '\n');
  process.exit(code);
}

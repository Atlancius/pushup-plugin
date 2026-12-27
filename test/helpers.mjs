// Outils communs aux tests : sites temporaires, appels de scripts, Git isolé.
import { mkdtempSync, cpSync, writeFileSync, readFileSync, appendFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SCRIPTS = join(ROOT, 'scripts');
export const FIXTURES = join(ROOT, 'test', 'fixtures');

// Identité Git locale aux tests : passée par variables d'environnement, jamais écrite en config.
const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 'pushup-test', GIT_AUTHOR_EMAIL: 'test@example.invalid',
  GIT_COMMITTER_NAME: 'pushup-test', GIT_COMMITTER_EMAIL: 'test@example.invalid',
  GIT_CONFIG_NOSYSTEM: '1',
};

export function git(cwd, ...args) {
  const r = spawnSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8', env: GIT_ENV, windowsHide: true });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} : ${r.stderr}`);
  return r.stdout.trim();
}

// Dossiers temporaires créés par les tests : supprimés à la fin du processus de test.
// Garde : seulement des dossiers créés ici, sous <tmp>/pushup-*.
const CREATED = new Set();
const TMP_PREFIX = resolve(tmpdir()) + sep + 'pushup-';
process.on('exit', () => {
  for (const d of CREATED) if (resolve(d).startsWith(TMP_PREFIX)) { try { rmSync(d, { recursive: true, force: true, maxRetries: 3 }); } catch {} }
});

/** Dossier temporaire supprimé à la fin des tests. */
export function tempDir(prefix = 'pushup-') {
  const d = mkdtempSync(join(tmpdir(), prefix));
  CREATED.add(d);
  return d;
}

/** Copie une fixture dans un dossier temporaire et en fait un dépôt Git avec un commit initial. */
export function site(fixture = 'html-pur', { repo = true } = {}) {
  const dir = tempDir('pushup-');
  cpSync(join(FIXTURES, fixture), dir, { recursive: true });
  if (repo) {
    git(dir, 'init', '-q', '-b', 'main');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'init');
  }
  return dir;
}

/** Lance un script Pushup ; renvoie { code, json, stdout, stderr }. */
export function run(script, args = [], { cwd, input, env, scripts = SCRIPTS } = {}) {
  const r = spawnSync(process.execPath, [join(scripts, script), ...args], { cwd, encoding: 'utf8', input, env: { ...GIT_ENV, ...env }, windowsHide: true });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch {}
  return { code: r.status, json, stdout: r.stdout, stderr: r.stderr };
}

export function write(dir, rel, content) { writeFileSync(join(dir, rel), content, 'utf8'); }
export function append(dir, rel, content) { appendFileSync(join(dir, rel), content, 'utf8'); }
export function read(dir, rel) { return readFileSync(join(dir, rel), 'utf8'); }
export function commitAll(dir, msg) { git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', msg); }

export function hookEvent(cwd, filePath) {
  return JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Write', cwd, tool_input: { file_path: filePath } });
}

/** fetch avec une nouvelle tentative : Node réutilise parfois une connexion que le serveur a fermée. */
export async function get(url, init) {
  try { return await fetch(url, init); }
  catch { return fetch(url, init); }
}

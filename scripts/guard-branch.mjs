#!/usr/bin/env node
// Hook PreToolUse (Write|Edit|MultiEdit) : refuse toute écriture dans le site
// sur la branche cible pendant qu'une passe Pushup est ouverte.
//
// Claude Code donne le fichier dans `tool_input.file_path`. Codex passe par apply_patch :
// les fichiers sont dans le texte du patch, `tool_input.command`.
//
// Hors session Pushup (pas de .pushup/state.json), le hook ne fait rien.
// Si l'état existe mais est illisible, il refuse (fail closed) : la garde ne
// doit pas disparaître silencieusement.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname, join, relative, isAbsolute, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

// Windows lancerait sinon un `git.exe` posé dans le site à la place du vrai (même protection que lib.mjs).
if (process.platform === 'win32') process.env.NoDefaultCurrentDirectoryInExePath = '1';

function deny(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  }));
  process.exit(0);
}

function findSiteRoot(start) {
  let dir = start;
  for (let i = 0; i < 40; i++) {
    if (existsSync(join(dir, '.pushup', 'state.json'))) return dir;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
  return null;
}

let brut = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (brut += c));
process.stdin.on('end', () => {
  let ev;
  try { ev = JSON.parse(brut || '{}'); } catch { process.exit(0); }
  const input = ev?.tool_input;
  const cibles = typeof input?.file_path === 'string' ? [input.file_path]
    : typeof input?.command === 'string' ? [...input.command.matchAll(/^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+?)\s*$/gm)].map((m) => m[1])
      : [];
  for (const cible of cibles) if (cible) controler(cible, ev.cwd || process.cwd());
  process.exit(0);
});

function controler(target, cwd) {
  const file = isAbsolute(target) ? resolve(target) : resolve(cwd, target);
  const root = findSiteRoot(dirname(file));
  if (!root) return;

  // Les fichiers de travail de Pushup restent toujours modifiables.
  const rel = relative(root, file);
  if (rel === '' || rel.split(sep)[0] === '.pushup') return;

  let state;
  try { state = JSON.parse(readFileSync(join(root, '.pushup', 'state.json'), 'utf8')); }
  catch { deny('Pushup : .pushup/state.json est illisible, écriture refusée par sécurité. Lance /pushup:status pour diagnostiquer.'); }

  const open = Array.isArray(state.passes) ? state.passes.find((p) => p && p.statut === 'ouverte') : null;
  if (!open) return;

  const r = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true });
  const branch = r.status === 0 ? r.stdout.trim() : null;
  if (branch && branch === state.branche_cible) {
    deny(`Pushup : la passe « ${open.id} » est ouverte, mais tu es sur la branche cible « ${branch} ». Bascule sur « ${open.branche} » (git switch ${open.branche}) avant de modifier le site. Rien ne s'écrit sur ${branch} sans validation.`);
  }
}

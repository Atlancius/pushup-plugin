// Lancer un programme sans jamais prendre celui du dossier courant (Windows).
//
// Windows cherche un programme d'abord dans le dossier de travail : un `git.exe` posé dans le site serait lancé
// à la place du vrai. Deux protections, car aucune ne suffit seule :
// - le programme est cherché ici, dans le PATH, et lancé par son chemin complet : Node 20 ignore la variable ;
// - la variable fait suivre la même règle à ceux qu'il lance à son tour, et à cmd.exe pour `npm`.
import { statSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { isAbsolute, join, resolve } from 'node:path';

const WIN = process.platform === 'win32';
const GARDE = 'NoDefaultCurrentDirectoryInExePath';
const AJOUTEE = 'PUSHUP_GARDE_AJOUTEE';
if (WIN && process.env[GARDE] === undefined) { process.env[GARDE] = '1'; process.env[AJOUTEE] = '1'; }

const vrai = (d) => { try { return realpathSync.native(d).toLowerCase(); } catch { return resolve(d).toLowerCase(); } };
const estFichier = (f) => { try { return statSync(f).isFile(); } catch { return false; } };

/** spawnSync d'un programme du PATH. Absent : même forme de réponse qu'un échec de spawnSync. */
export function lancer(nom, args, options = {}) {
  if (!WIN) return spawnSync(nom, args, options);
  const exclus = [process.cwd(), options.cwd || '.'].map(vrai);
  const fichier = (process.env.PATH || '').split(';').map((d) => d.replaceAll('"', ''))
    .filter((d) => isAbsolute(d) && !exclus.includes(vrai(d)))
    .map((d) => join(d, `${nom}.exe`)).find(estFichier);
  return fichier ? spawnSync(fichier, args, options) : { status: null, stdout: '', stderr: '', error: new Error(`${nom} introuvable dans le PATH`) };
}

/** Environnement du serveur de dev : sans la variable ajoutée ici, un `hugo.exe` rangé dans le site marche comme avant. */
export function envDuSite() {
  const env = { ...process.env };
  if (env[AJOUTEE]) { delete env[AJOUTEE]; delete env[GARDE]; }
  return env;
}

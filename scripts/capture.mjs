#!/usr/bin/env node
// Captures d'écran du site en preview, avec Playwright installé dans le dossier
// de données du plugin (jamais dans le site de l'utilisateur).
//
//   node capture.mjs check   --data <dossier>
//   node capture.mjs install --data <dossier>
//   node capture.mjs shoot   --data <dossier> --url <url> --out <dossier>
//                            [--pages "accueil,contact/"] [--prefixe avant] [--reduit]
//
// Code de sortie 2 : Playwright absent, ou navigateur qui ne démarre pas (le wizard passe alors en validation à l'œil).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parseArgs, print, fail } from './lib.mjs';

const PLAYWRIGHT_VERSION = '1.66.1';
const VIEWPORTS = [
  { nom: 'desktop', width: 1440, height: 900 },
  { nom: 'tablette', width: 768, height: 1024 },
  { nom: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
if (typeof args.data !== 'string') fail('--data <dossier de données du plugin> requis');
const prefix = join(resolve(args.data), 'capture');

const pkg = join(prefix, 'node_modules', 'playwright', 'package.json');

async function loadPlaywright() {
  if (!existsSync(pkg)) return null;
  const req = createRequire(pkg);
  const mod = await import(pathToFileURL(req.resolve('playwright')).href);
  return mod.chromium ? mod : mod.default;
}

// stdout de l'enfant va sur stderr : notre stdout ne contient que le JSON du résultat.
const STDIO = ['ignore', 2, 2];

/**
 * npm est un fichier .cmd sous Windows, et Node ne le lance que par un shell. Le shell
 * coupe un argument à chaque espace (« C:\Users\Jean Dupont ») : le dossier passe donc
 * par `cwd`, et la ligne de commande ne contient que des mots fixes.
 */
function npmInstall(dossier, paquet) {
  // Sans package.json ici, npm remonterait dans les dossiers parents et installerait ailleurs.
  const manifeste = join(dossier, 'package.json');
  if (!existsSync(manifeste)) writeFileSync(manifeste, '{ "private": true }\n', 'utf8');
  const a = ['install', '--no-save', '--no-audit', '--no-fund', paquet];
  const o = { cwd: dossier, stdio: STDIO, windowsHide: true };
  const r = process.platform === 'win32' ? spawnSync(`npm ${a.join(' ')}`, { ...o, shell: true }) : spawnSync('npm', a, o);
  return r.status === 0;
}

if (cmd === 'check') {
  const pw = await loadPlaywright();
  if (!pw) { print({ ok: true, installe: false }); process.exit(2); }
  print({ ok: true, installe: true, version: JSON.parse(readFileSync(pkg, 'utf8')).version });
} else if (cmd === 'install') {
  mkdirSync(prefix, { recursive: true });
  if (!npmInstall(prefix, `playwright@${PLAYWRIGHT_VERSION}`)) fail('installation de Playwright échouée');
  const cli = join(prefix, 'node_modules', 'playwright', 'cli.js');
  if (spawnSync(process.execPath, [cli, 'install', 'chromium'], { stdio: STDIO, windowsHide: true }).status !== 0) fail('téléchargement de Chromium échoué');
  print({ ok: true, installe: true, version: PLAYWRIGHT_VERSION, dossier: prefix });
} else if (cmd === 'shoot') {
  const pw = await loadPlaywright();
  if (!pw) { print({ ok: false, installe: false, erreur: 'Playwright absent' }); process.exit(2); }
  if (typeof args.url !== 'string' || typeof args.out !== 'string') fail('--url et --out requis');
  const base = new URL(args.url);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) && !base.hostname.endsWith('.local') && !base.hostname.endsWith('.test')) fail('captures limitées à une preview locale');
  // Pages données sans « / » initial (« accueil », « a-propos/ ») : Git Bash sous
  // Windows convertit tout argument qui commence par « / » en chemin disque.
  const pages = (typeof args.pages === 'string' ? args.pages.split(',') : ['accueil'])
    .map((p) => p.trim()).filter(Boolean)
    .map((p) => (p === 'accueil' || p === '.' ? '/' : p.startsWith('/') ? p : `/${p}`));
  const out = resolve(args.out);
  mkdirSync(out, { recursive: true });
  const tag = typeof args.prefixe === 'string' ? `${args.prefixe}-` : '';
  let browser;
  try { browser = await pw.chromium.launch(); } catch (e) {
    // Cas courant sous Linux : des bibliothèques système manquent à Chromium.
    const consigne = process.platform === 'linux' ? `Si des bibliothèques système manquent, lance dans un terminal : sudo "${process.execPath}" "${join(prefix, 'node_modules', 'playwright', 'cli.js')}" install-deps chromium` : 'Relance `capture.mjs install`.';
    print({ ok: false, installe: true, erreur: `le navigateur de capture ne démarre pas : ${String(e.message || e).split('\n')[0]}`, consigne });
    process.exit(2);
  }
  const fichiers = [];
  const erreurs = [];
  const debordements = [];
  let figees = 0;
  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch,
        deviceScaleFactor: vp.deviceScaleFactor || 1, reducedMotion: args.reduit ? 'reduce' : 'no-preference',
      });
      const page = await ctx.newPage();
      const consoleErr = [];
      page.on('pageerror', (e) => consoleErr.push(String(e.message || e)));
      page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text()); });
      for (const p of pages) {
        // Chaque page reste sur l'origine de la preview : jamais de file:// ni d'autre hôte.
        let target;
        try { target = new URL(p, base); } catch { target = null; }
        if (!p.startsWith('/') || !target || target.origin !== base.origin) {
          erreurs.push({ page: p, viewport: vp.nom, erreur: 'chemin de page refusé : il doit commencer par / et rester sur la preview' });
          continue;
        }
        const url = target.href;
        try {
          await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
          // Fait défiler la page pour déclencher les animations au scroll, puis revient en haut.
          await page.evaluate(async () => {
            const h = document.documentElement.scrollHeight;
            for (let y = 0; y < h; y += Math.round(innerHeight * 0.8)) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
            scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400));
          });
          const slug = p === '/' ? 'accueil' : p.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
          const file = join(out, `${tag}${slug}-${vp.nom}${args.reduit ? '-reduit' : ''}.png`);
          // Débordement horizontal : la page est plus large que l'écran (défilement de côté).
          const over = await page.evaluate(() => {
            const w = document.documentElement.clientWidth;
            const sw = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
            if (sw <= w + 1) return null;
            const fautifs = [...document.querySelectorAll('body *')]
              // Un bloc qui sort de l'écran, ou dont le contenu (un mot trop long) sort du bloc.
              .filter((el) => getComputedStyle(el).position !== 'fixed'
                && (el.getBoundingClientRect().right > w + 1 || el.scrollWidth > el.clientWidth + 1))
              .filter((el, _, all) => !all.some((o) => o !== el && el.contains(o)))
              .slice(0, 5)
              .map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''));
            return { largeur_ecran: w, largeur_page: sw, elements: fautifs };
          });
          if (over) debordements.push({ page: p, viewport: vp.nom, ...over });
          // Une capture pleine page est prise tout en haut : les animations pilotées par le
          // scroll (animation-timeline) y montreraient leur état de départ, contenu caché compris.
          // On les fige dans leur état final, celui que voit le visiteur une fois arrivé dessus.
          figees += await page.evaluate(() => {
            let n = 0;
            for (const el of document.querySelectorAll('*')) {
              const t = getComputedStyle(el).animationTimeline;
              if (t && t !== 'auto' && t !== 'none') {
                el.style.setProperty('animation-timeline', 'auto', 'important');
                el.style.setProperty('animation-duration', '0s', 'important');
                el.style.setProperty('animation-delay', '0s', 'important');
                el.style.setProperty('animation-fill-mode', 'both', 'important');
                n++;
              }
            }
            return n;
          });
          await page.waitForTimeout(50);
          await page.screenshot({ path: file, fullPage: true });
          fichiers.push(file);
        } catch (e) { erreurs.push({ page: p, viewport: vp.nom, erreur: String(e.message || e).split('\n')[0] }); }
      }
      if (consoleErr.length) erreurs.push({ viewport: vp.nom, console: [...new Set(consoleErr)].slice(0, 10) });
      await ctx.close();
    }
  } finally { await browser.close(); }
  // Un débordement horizontal est une casse à corriger avant de montrer le résultat.
  print({ ok: erreurs.every((e) => !e.erreur) && debordements.length === 0, fichiers, erreurs, debordements, animations_scroll_figees: figees });
} else fail('commande inconnue : check | install | shoot');

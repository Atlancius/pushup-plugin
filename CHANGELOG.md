# Changelog

## 2026-12-27 (1.1.1)

- FIX: On Windows with Node 20, a `git.exe` placed in the site folder was still run instead of the real one: that Node version ignores the protection added in 1.1.0. Programs are now looked up in the PATH and started by full path (`scripts/programme.mjs`).
- FIX: The dev server gets the Windows search setting exactly as you had it, so a tool stored in the site folder (`hugo.exe`) still starts.
- CHORE: Add one regression test (42 in total).

## 2026-12-27 (1.1.0)

- CHANGE: Remove the 36 recipes derived from third-party catalogues. The plugin ships its 20 original recipes only: 10 for typography, 10 for scroll. The micro-interaction and 3D passes stay complete: Pushup says it has no ready-made recipe for the axis and designs options from the techniques listed in the axis skill.
- CHANGE: Rename the personal catalogue converter to `format-externe.mjs`. Reading your own catalogue still works, for every axis. Converted recipes keep their file name as id, prefixed by their folder when two files share a name.
- FEATURE: Add `commit.mjs`. Every Pushup commit now keeps `.env` files, keys, credentials and `node_modules` out of Git, and stops when Git already tracks a sensitive file that changed.
- FEATURE: Support Codex: invocation policies, path equivalences in the wizard, and a branch guard that reads `apply_patch` and runs in PowerShell. Limits are listed in the README.
- FIX: `check-guardrails.mjs` reads the site when it lives in a subfolder of the repository. It answered `ok` without reading the files.
- FIX: `check-guardrails.mjs` checks `lib/` folders (SvelteKit `src/lib`, Next.js `lib`). Only files with a library banner or minified code are skipped, and they are listed in `code_tiers_ignore`.
- FIX: `check-guardrails.mjs` handles accented file names, renamed files, and a last line without a newline.
- FIX: `capture.mjs install` works when the data folder path contains a space, for example a Windows account named « Jean Dupont ».
- FIX: `capture.mjs shoot` explains what to do when the browser cannot start (missing Linux libraries) instead of crashing; the wizard goes on without screenshots.
- FIX: `npm test` works on Node 20.
- CHORE: Update Playwright from 1.63.0 to 1.66.1.
- FIX: `preview.mjs` checks that a process is really the Pushup preview before stopping it.
- FIX: On Windows, a `git.exe` or `npm.cmd` placed in the site folder is never run instead of the real one.
- FIX: The static preview never serves hidden files or files outside the site, and refuses foreign `Host` headers.
- FIX: `state.mjs` and the converter answer when the plugin is reached through a symbolic link or a junction.
- FIX: `state.mjs set` accepts plain text without quotes, and `--fichier` for objects and lists, because PowerShell 5.1 strips double quotes.
- FIX: `pass.mjs cleanup` only lists and deletes branches created by Pushup passes; other `pushup/…` branches are reported and kept.
- CHORE: Add 18 regression tests (40 in total) and a CI on Windows, macOS and Linux with a secret scan.

## 2026-10-22 (1.0.5)

- FEATURE: Check Node 20+ and Git at the start of the wizard, with install guidance for Windows, macOS and Linux.
- FIX: The branch-guard hook does nothing when Node is missing, instead of erroring on every file edit in every project.
- FEATURE: Detect Vite alone, Eleventy, Preact, any project with a `dev`/`start`/`serve` script, Hugo, Jekyll, PHP, WordPress and monorepos.
- FEATURE: `preview.mjs start --url` attaches to a site already served locally (WordPress with Local, MAMP, Docker) without starting or stopping it.
- CHORE: Real dev-server runs on Next.js 15, Astro 5, SvelteKit 2 and Vite; test suite green on Linux (WSL2, Node 22); 22 tests.

## 2026-10-22 (1.0.4)

- FIX: Move the entry skill to `skills/pushup/`: plugin skills take their folder name, so `skills/start/` registered `/pushup:start`; `/pushup` and `/pushup:pushup` are now verified by evals.
- FEATURE: Add `tools/run-evals.ps1`, which puts Git's Bash ahead of WSL's so case scaffolds run on Windows.
- CHANGE: Rewrite eval graders so they separate plugin from no-plugin answers (mean delta +0.83 over 6 cases, every case at 1.00 with the plugin); add `entree-courte` and `entree-complete` cases.
- CHANGE: Sharpen the catalogue skill description so it triggers on plain questions about effects and animations.

## 2026-10-22 (1.0.3)

- FIX: Eval cases no longer request `Bash`, which `claude plugin eval` refuses on native Windows (no sandbox backend); the hook case needs only `--allow-tools Edit Write`.
- FEATURE: Read-only fallbacks in `/pushup:status`, `/pushup:undo` and `/pushup:catalogue` when Bash is unavailable.

## 2026-10-22 (1.0.2)

- FEATURE: Add per-stack references (`references/familles/` for HTML, React, Vue, Svelte, Astro) and load them in the pass procedure.
- CHORE: Add a test that syntax-checks every JS and CSS block of the original recipes (20 tests).
- CHORE: Align the spec with the shipped plugin (tree, recipe format, axis order, state schema, acceptance criteria status).

## 2026-10-22 (1.0.1)

- FIX: Freeze scroll-driven animations in their final state before full-page captures, so content below the fold no longer looks hidden.
- FEATURE: Report horizontal overflow per viewport in `capture.mjs` (`debordements`, with the offending element); a non-empty list fails the capture.
- FIX: Skip minified and vendored third-party files in `check-guardrails.mjs` (false positives on copied GSAP builds).
- FEATURE: Add `--niveau-max` to catalogue search and use it in the pass procedure.
- CHORE: Document long headlines on mobile (mobile-only hyphenation, balanced wrap) and moving the kept variant's fonts out of `pushup-variantes/`.
- CHORE: Add three regression tests from the real end-to-end run (19 tests).
- CHANGE: Final score comes from the independent `design-critic` review when available (self-scoring was too generous in the real run).

## 2026-10-22 (1.0.0)

- FEATURE: Add micro-interaction and 3D/shader passes, completing the four axes.
- FEATURE: Add 36 recipes derived from third-party catalogues (removed in 1.1.0); catalogue now 56 recipes.
- FEATURE: Add a converter so that the personal catalogue can read a second recipe format on the fly (layer B).
- FEATURE: Add final control (guardrails on the whole site, independent `design-critic` agent, correction pass) and recap phases.
- FEATURE: Add offline HTML report (`report.mjs`) and `pass.mjs cleanup`.
- FEATURE: Add optional 21st.dev MCP search in passes.
- FIX: Read the static preview port from the server itself, so two previews never share a port or show another server.
- CHORE: Add Node test suite (16 tests incl. end-to-end flow) and four `claude plugin eval` cases.

## 2026-10-22 (0.3.0)

- FEATURE: Add typography/art direction and scroll/motion passes with a shared pass procedure.
- FEATURE: Add 20 original recipes (10 typo-da, 10 scroll-motion) and `catalogue.mjs` (validate, index, search, show).
- FEATURE: Add `check-guardrails.mjs` static checks on a pass diff.
- FEATURE: Add review skill (guardrails, captures, score) and user-facing `/pushup:catalogue`.

## 2026-10-22 (0.2.0)

- FEATURE: Add intentions phase (mood, axes, level per axis, scope, constraints, budget) to `/pushup`.
- FEATURE: Add art direction phase: three real variants behind `?variant=a|b|c` with a floating switcher, cleanup, validation and merge.
- FEATURE: Add `pass.mjs` for the Git pass lifecycle: open, loop count, sync, merge `--no-ff`, archive on abandon, revert-based undo.
- FEATURE: Add `/pushup:undo` with preview and confirmation.
- FEATURE: Validate intentions and direction in the state schema.

## 2026-10-22 (0.1.0)

- FEATURE: Add v0.1.0: `/pushup` wizard with preparation and scan phases, resumable from state.
- FEATURE: Add read-only `/pushup:status`.
- FEATURE: Add dependency-free Node scripts: validated state, stack detection, local preview, optional Playwright captures.
- FEATURE: Add PreToolUse guard blocking writes to the target branch while a pass is open.
- CHORE: Add scoring grid and guardrail references.

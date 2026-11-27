# Changelog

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
- FEATURE: Add 36 recipes from Jeff Martini's catalogue (Scrolltide and 21st.dev derived, source and licence kept per recipe); catalogue now 56 recipes.
- FEATURE: Add `brainos-recipe.mjs` converter; personal catalogue reads BrainOS recipes on the fly (layer B).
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

- FEATURE: Add v0.1.0 — `/pushup` wizard with preparation and scan phases, resumable from state.
- FEATURE: Add read-only `/pushup:status`.
- FEATURE: Add dependency-free Node scripts: validated state, stack detection, local preview, optional Playwright captures.
- FEATURE: Add PreToolUse guard blocking writes to the target branch while a pass is open.
- CHORE: Add scoring grid and guardrail references.

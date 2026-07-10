# obsidian-agent-skill

npm CLI that gives AI coding agents persistent, human-readable memory in
Obsidian. `npx obsidian-agent-skill init` in any project links a per-project
folder inside the user's Obsidian vault into the project as `./obsidian-brain`,
and injects a shared instruction block into `CLAUDE.md`, `AGENTS.md`, and
`.cursorrules` telling any agent to read/write notes there.

**Status:** `obsidian-agent-skill@0.2.0` published on npm (still has the
vault-path and Turkish-subfolder bugs); `0.2.1` fixes both, committed but
**not yet published**. Repo pushed to `github.com/mefepat/obsidian-agent-skill`,
`main` branch.

## Architecture

- `bin/cli.js` → `src/index.js` (commander, registers `init` + `config`).
- `src/lib/globalConfig.js` — read/write `~/.obsidian-agent-skill/config.json`
  (`{ vaultPath }`, always stored absolute).
- `src/lib/link.js` — `createLink(target, linkPath)`: junction on Windows,
  symlink on macOS/Linux. No-ops if link exists.
- `src/lib/injectBlock.js` — marker-delimited (`<!-- obsidian-agent-skill:start
  -->` / `:end`) insert/replace/append into a text file. Idempotent.
- `src/commands/init.js` — composes the three libs: prompts for vault path
  once, creates `<vault>/<project-name>/{Notlar,Kararlar,Log}`, links
  `./obsidian-brain`, injects the block into all three agent-config files.
- `src/commands/config.js` — get/set the vault path (`--vault <path>`).
- `test/smoke.test.js` — the only test; end-to-end (temp project + temp
  vault, bypasses the interactive prompt, runs `init` twice to check
  idempotency), wired as `npm test`.

## Notable decisions

- Vault subfolders are `Notes`/`Decisions`/`Log` — English, not Turkish.
  Reversed from an earlier decision to keep them as `Notlar`/`Kararlar`/`Log`
  for author-layout compatibility: this is a public, universal tool, and
  Turkish folder names inside it confuse every non-Turkish user. `init`
  migrates (renames, doesn't recreate) any pre-existing `Notlar`/`Kararlar`
  folder into `Notes`/`Decisions` on next run, so existing installs keep
  their content.
- `commander@^13.1.0` pinned deliberately — v14 needs Node ≥20, v15 needs
  Node ≥22.12, both violate this package's `engines.node: ">=18"`.
- Package was renamed mid-build from the working title `obsidian-agent-brain`
  to `obsidian-agent-skill` — if you see the old name anywhere outside git
  history or the brainstorm doc, it's a bug.
- Vault paths are always `path.resolve()`d before being persisted (fixed
  post-launch: relative paths broke `init` runs from a different cwd later).

## Where to look for more

- `README.md` — user-facing docs (install, commands, uninstall).
- `docs/superpowers/plans/2026-07-10-obsidian-agent-skill.md` — the full
  build plan (exact original spec, task breakdown, global constraints).
- `imdi-benim-bir-skill-squishy-star.md` — original brainstorm/spec doc
  that seeded the plan (has the abandoned `obsidian-agent-brain` naming).

## Local scope note

This repo's own development was never linked to an Obsidian vault via its
own `init` command — it doesn't eat its own dog food (yet).


<!-- obsidian-agent-skill:start -->
## Memory (obsidian-agent-skill)

This project uses `./obsidian-brain/` (linked to your Obsidian vault) as
persistent, human-observable memory. You read it automatically at the start
of a session, but keeping it updated during the session is your
responsibility. Follow these rules:

- Before starting a new task, scan `./obsidian-brain/Decisions/` and
  `./obsidian-brain/Notes/` for `.md` files relevant to it and read them.
- When you make an important architectural or technical decision, write a
  short, clearly-titled `.md` file under `./obsidian-brain/Decisions/`
  explaining what was decided and why.
- When you fix a bug or learn something that could recur, add a note under
  `./obsidian-brain/Notes/`.
- At the end of a significant session, leave a file under
  `./obsidian-brain/Log/` with the date and a short summary.
- Keep these files short and technical — no filler.
<!-- obsidian-agent-skill:end -->




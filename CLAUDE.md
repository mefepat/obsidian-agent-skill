# obsidian-agent-skill

npm CLI that gives AI coding agents persistent, human-readable memory in
Obsidian. `npx obsidian-agent-skill init` in any project links a per-project
folder inside the user's Obsidian vault into the project as `./obsidian-brain`,
and injects a shared instruction block into `CLAUDE.md`, `AGENTS.md`,
`.cursorrules`, `GEMINI.md`, and `.windsurfrules` telling any agent to
read/write notes there.

**Status:** `obsidian-agent-skill@0.2.0` published on npm (still has the
vault-path and Turkish-subfolder bugs). `0.2.1` (vault-path + Turkish-subfolder
fixes) and `0.3.0` (stale/broken-link handling in `link.js`, corrupted-config
recovery and atomic writes in `globalConfig.js`, `.gitignore` auto-add, extra
target files, configurable subfolder names) are both committed but **not yet
published** — `0.3.0` is the current `package.json` version pending publish.
Repo pushed to `github.com/mefepat/obsidian-agent-skill`, `main` branch.

## Architecture

- `bin/cli.js` → `src/index.js` (commander, registers `init` + `config`).
- `src/lib/globalConfig.js` — read/write `~/.obsidian-agent-skill/config.json`
  (`{ vaultPath, subfolders? }`, vaultPath always stored absolute). Reads
  tolerate a corrupted config file (backs it up, treats as empty rather than
  throwing); writes are atomic (`.tmp-<pid>` + rename).
- `src/lib/link.js` — `createLink(target, linkPath)`: junction on Windows,
  symlink on macOS/Linux. If `linkPath` already exists: no-ops when it's a
  real (non-link) file/dir (warns instead of clobbering user data), no-ops
  when the link already points at `target`, and relinks (removing only the
  stale link itself, never its old target's contents — non-recursive
  `rmdir`/`unlink` per platform) when it points somewhere else. This last
  case is what makes `config --vault <new>` + `init` actually repoint
  `obsidian-brain` instead of silently leaving it stale.
- `src/lib/injectBlock.js` — marker-delimited (`<!-- obsidian-agent-skill:start
  -->` / `:end`) insert/replace/append into a text file. Idempotent. If only
  one of the two markers survives (hand-edited file), strips the orphan and
  re-inserts a fresh block instead of duplicating.
- `src/lib/gitignore.js` — `ensureGitignoreEntry(dir, entry)`: appends `entry`
  to an existing `.gitignore` if not already present; never creates one.
- `src/commands/init.js` — composes the libs above: prompts for vault path
  once, creates `<vault>/<project-name>/{Notes,Decisions,Log}` (or custom
  names from `cfg.subfolders`), links `./obsidian-brain`, injects the block
  (with subfolder names substituted) into all five agent-config files, adds
  `obsidian-brain` to `.gitignore` if one exists.
- `src/commands/config.js` — get/set the vault path (`--vault <path>`);
  merges into existing config rather than overwriting it, so it doesn't wipe
  `subfolders`.
- `test/smoke.test.js` — end-to-end (temp project + temp vault, bypasses the
  interactive prompt, runs `init` twice to check idempotency, plus a custom-
  subfolders case), wired as `npm test`.
- `test/unit.test.js` — targeted tests for the lib-level edge cases above
  (broken-link relink, stale-target relink safety, non-symlink collision,
  orphan marker, gitignore idempotency, config corruption/atomicity), chained
  after the smoke test in `npm test`.

## Notable decisions

- Vault subfolders are `Notes`/`Decisions`/`Log` by default — English, not
  Turkish. Reversed from an earlier decision to keep them as
  `Notlar`/`Kararlar`/`Log` for author-layout compatibility: this is a
  public, universal tool, and Turkish folder names inside it confuse every
  non-Turkish user. `init` migrates (renames, doesn't recreate) any
  pre-existing `Notlar`/`Kararlar` folder into `Notes`/`Decisions` on next
  run, so existing installs keep their content. The names are overridable
  per-machine via `subfolders: [...]` (exactly 3 entries) in
  `~/.obsidian-agent-skill/config.json`; migration is keyed off the
  *default* English names internally (not whatever the user renamed them
  to), so it still fires correctly even with custom names configured.
- `commander@^13.1.0` pinned deliberately — v14 needs Node ≥20, v15 needs
  Node ≥22.12, both violate this package's `engines.node: ">=18"`.
- Package was renamed mid-build from the working title `obsidian-agent-brain`
  to `obsidian-agent-skill` — if you see the old name anywhere outside git
  history or the brainstorm doc, it's a bug.
- Vault paths are always `path.resolve()`d before being persisted (fixed
  post-launch: relative paths broke `init` runs from a different cwd later).
- Removing a stale/broken link in `link.js` uses `fs.rmdirSync` (Windows) /
  `fs.unlinkSync` (POSIX), matching the two creation branches and the
  uninstall instructions already in the README. Empirically verified (see
  chat history / commit) that both this and `fs.rmSync(path, {recursive:
  true})` correctly remove only the junction/symlink itself on this Node
  version — Node's `rm` implementation lstat-checks and doesn't descend into
  a reparse point/symlink — so there was no actual data-loss risk here, just
  picked the narrower platform-matched call for clarity.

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





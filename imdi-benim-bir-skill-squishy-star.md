# obsidian-agent-brain — npm CLI + Skill Package

## Context

User manually runs a PowerShell snippet in each project to turn an Obsidian
vault into an "observable brain" for AI coding agents: it creates a mirrored
folder in the vault (`Notlar`/`Kararlar`/`Log`), symlinks it into the project
as `./obsidian-beyin`, and writes a `CLAUDE.md` instructing the agent to read
before tasks and write decisions/learnings/session logs there — so notes are
both agent-writable and human-browsable in Obsidian.

Goal: turn this manual, Windows-only, Claude-Code-only script into a
cross-platform, agent-agnostic npm CLI package (`obsidian-agent-brain`),
published to npm and GitHub, so anyone can `npx obsidian-agent-brain init`
in any project and any AI coding tool (Claude Code, Cursor, etc.) picks up
the same memory convention.

This plan is meant to be executed start-to-finish in a fresh session with no
prior context — it specifies exact file contents, structure, and commands.

## Decisions (from brainstorming)

- **Platform**: agent-agnostic. Writes to `CLAUDE.md`, `AGENTS.md`, and
  `.cursorrules` simultaneously (all three, each gets the same marked block).
- **Distribution**: npm CLI, `npx obsidian-agent-brain init`.
- **Package name**: `obsidian-agent-brain` (verified available on npm
  registry as of 2026-07-10). Bin alias: `oab` (short form) plus full name
  `obsidian-agent-brain`.
- **Vault location**: asked once on first `init`, saved to
  `~/.obsidian-agent-brain/config.json`. Never asked again unless user runs
  `config --vault <path>`.
- **Existing CLAUDE.md/AGENTS.md/.cursorrules**: never overwritten wholesale.
  A clearly delimited block
  (`<!-- obsidian-agent-brain:start -->...<!-- obsidian-agent-brain:end -->`)
  is inserted (appended if file exists and block absent) or the whole file is
  created with just that block if it doesn't exist yet. Re-running `init`
  replaces only the content between the markers (idempotent).
- **Vault folder structure**: fixed, not configurable — `Notlar`, `Kararlar`,
  `Log` under `<vault>/<project-folder-name>/`.

  NOTE: keep the Turkish folder names (`Notlar`, `Kararlar`, `Log`) exactly
  as in the user's original working script — do not translate these to
  English, since they are literal folder names Obsidian will display, and
  changing them would break compatibility with the user's existing vault
  layout for other projects. Only the *instructional text* (SKILL.md, the
  injected block, README) is in English.
- **Symlink strategy**: Windows uses a directory **junction**
  (`fs.symlinkSync(target, path, 'junction')` or `mklink /J` fallback via
  `cmd`) — junctions do not require admin rights, unlike symlinks. macOS/Linux
  use a normal symlink (`fs.symlinkSync(target, path, 'dir')`).
- **Tech stack**: plain Node.js (no TypeScript, no build step), single
  runtime dependency: `commander` (CLI arg parsing/help). Minimum supported
  Node: 18+ (uses `fs.symlinkSync`, nothing exotic).
- **CLI commands**: `init` and `config` only (no `update` — YAGNI; re-running
  `init` is idempotent and covers refreshing the block/SKILL.md).
- **Language**: everything user-facing (README, CLI output, SKILL.md,
  injected block, error messages) is in English, since this is now a public
  package for a general audience. Code comments: none unless non-obvious.

## Package Structure

```
obsidian-agent-brain/
├── package.json
├── README.md
├── LICENSE                  (MIT)
├── .gitignore
├── bin/
│   └── cli.js                (shebang entry, requires src/index.js)
├── src/
│   ├── index.js               (commander setup, registers init/config)
│   ├── commands/
│   │   ├── init.js            (the init command logic)
│   │   └── config.js          (the config command logic)
│   ├── lib/
│   │   ├── globalConfig.js    (read/write ~/.obsidian-agent-brain/config.json)
│   │   ├── link.js             (cross-platform symlink/junction creation)
│   │   └── injectBlock.js      (marked-block insert/replace into a file)
│   └── templates/
│       ├── SKILL.md            (copied verbatim into project, see below)
│       └── block.md            (the marker-delimited instructional block,
│                                 templated with {{PROJECT_NAME}})
└── test/
    └── smoke.test.js           (basic script, see Testing section)
```

## File Contents

### package.json

```json
{
  "name": "obsidian-agent-brain",
  "version": "0.1.0",
  "description": "Turn an Obsidian vault into observable, cross-platform memory for AI coding agents (Claude Code, Cursor, etc.)",
  "license": "MIT",
  "type": "commonjs",
  "bin": {
    "obsidian-agent-brain": "bin/cli.js",
    "oab": "bin/cli.js"
  },
  "files": ["bin", "src", "README.md", "LICENSE"],
  "engines": { "node": ">=18" },
  "keywords": ["obsidian", "ai-agent", "claude-code", "cursor", "memory", "cli"],
  "repository": { "type": "git", "url": "git+https://github.com/<GH_USER>/obsidian-agent-brain.git" },
  "dependencies": {
    "commander": "^12.0.0"
  },
  "scripts": {
    "test": "node test/smoke.test.js"
  }
}
```

Fill `<GH_USER>` with the user's actual GitHub username at implementation
time (ask if unknown).

### bin/cli.js

```js
#!/usr/bin/env node
require('../src/index.js');
```

### src/index.js

- Creates a `commander` `Command` instance, name `obsidian-agent-brain`.
- Registers two subcommands:
  - `init` → calls `commands/init.js`'s exported `run()`.
  - `config` → supports `--vault <path>` to set, no-arg to print current
    vault path from global config.
- `.parse(process.argv)`.

### src/lib/globalConfig.js

- `CONFIG_DIR = path.join(os.homedir(), '.obsidian-agent-brain')`
- `CONFIG_FILE = path.join(CONFIG_DIR, 'config.json')`
- `readConfig()` → returns `{}` if file missing, else parsed JSON.
- `writeConfig(obj)` → `mkdirSync(CONFIG_DIR, {recursive:true})`, writes
  pretty JSON.
- Config shape: `{ "vaultPath": "C:\\Users\\...\\Vault" }`

### src/lib/link.js

- `createLink(target, linkPath)`:
  - `if (fs.existsSync(linkPath))` → skip, log "already linked".
  - On `process.platform === 'win32'`: try
    `fs.symlinkSync(target, linkPath, 'junction')`. Junctions require an
    **absolute** target path (relative targets silently break) — resolve
    `target` with `path.resolve` first.
  - Else (`darwin`/`linux`): `fs.symlinkSync(target, linkPath, 'dir')`.
  - Wrap in try/catch; on failure print the target/link paths and the error,
    exit code 1 (do not attempt UAC elevation — junctions should not need it;
    if they fail, surface the real error rather than silently escalating
    privileges).

### src/lib/injectBlock.js

- `injectBlock(filePath, blockContent)`:
  - Markers: `<!-- obsidian-agent-brain:start -->` /
    `<!-- obsidian-agent-brain:end -->`.
  - If file doesn't exist: write a new file containing just the block.
  - If file exists and contains both markers: replace everything between
    them (regex or indexOf-based slice) with the new block content.
  - If file exists and markers absent: append `\n\n` + block to end of file.
  - Preserve original file content and encoding (UTF-8) otherwise.

### src/templates/block.md (template, `{{PROJECT_NAME}}` substituted)

```md
<!-- obsidian-agent-brain:start -->
## Memory (obsidian-agent-brain)

This project uses `./obsidian-beyin/` (linked to your Obsidian vault) as
persistent, human-observable memory. You read it automatically at the start
of a session, but keeping it updated during the session is your
responsibility. Follow these rules:

- Before starting a new task, scan `./obsidian-beyin/Kararlar/` and
  `./obsidian-beyin/Notlar/` for `.md` files relevant to it and read them.
- When you make an important architectural or technical decision, write a
  short, clearly-titled `.md` file under `./obsidian-beyin/Kararlar/`
  explaining what was decided and why.
- When you fix a bug or learn something that could recur, add a note under
  `./obsidian-beyin/Notlar/`.
- At the end of a significant session, leave a file under
  `./obsidian-beyin/Log/` with the date and a short summary.
- Keep these files short and technical — no filler.
<!-- obsidian-agent-brain:end -->
```

This exact block (after substitution — note it currently has no
`{{PROJECT_NAME}}` placeholder since the instructions don't need the project
name; keep it out unless a future need arises) is injected into `CLAUDE.md`,
`AGENTS.md`, and `.cursorrules` in the project root.

### src/templates/SKILL.md

Copied as-is into `./obsidian-beyin-skill/SKILL.md` — wait, re-examine: the
original design has no separate skill-install step beyond the CLAUDE.md/
AGENTS.md/.cursorrules block, which already contains the full instructions.
**Decision: do not create a redundant separate SKILL.md file in the target
project** — the injected block *is* the instruction set and is
self-sufficient for any agent that reads CLAUDE.md/AGENTS.md/.cursorrules.
Drop `src/templates/SKILL.md` and the `SKILL.md` copy step from the package
structure above (remove that file from the tree). This avoids duplicated,
driftable instruction copies.

(This supersedes the "SKILL.md" bullet component from the earlier brainstorm
summary — the block.md content fully replaces it.)

### src/commands/init.js — logic

1. `projectName = path.basename(process.cwd())`
2. `cfg = readConfig()`
3. If `!cfg.vaultPath`:
   - Prompt via `readline` (or `node:readline/promises`): "Enter the path to
     your Obsidian vault: "
   - Validate the path exists (`fs.existsSync`); if not, ask again or offer
     to create it.
   - `writeConfig({ vaultPath: answer })`
4. `projectVaultDir = path.join(cfg.vaultPath, projectName)`
5. Create `projectVaultDir` and its three subfolders `Notlar`, `Kararlar`,
   `Log` (`fs.mkdirSync(..., {recursive:true})` for each).
6. `createLink(projectVaultDir, path.join(process.cwd(), 'obsidian-beyin'))`
7. Read `templates/block.md`, call `injectBlock` for `CLAUDE.md`,
   `AGENTS.md`, `.cursorrules` in `process.cwd()`.
8. Print a summary: vault path used, project vault dir, which files were
   created/updated, and a reminder that `./obsidian-beyin` is a
   junction/symlink (git users should `.gitignore` it — see README).

### src/commands/config.js — logic

- No args: print current `vaultPath` from config (or "not set, run `init`").
- `--vault <path>`: validate path exists, `writeConfig({vaultPath: path})`,
  confirm.

## Testing

Since this is a filesystem-side-effect CLI, use a lightweight smoke test
(no framework dependency) in `test/smoke.test.js`:

1. Create a temp directory as a fake project (`os.tmpdir()`).
2. Create a temp directory as a fake vault.
3. Programmatically set global config to point at the fake vault (write
   directly via `globalConfig.writeConfig`, bypassing the prompt).
4. Run `init` logic (call `commands/init.js`'s function directly, not via
   subprocess, to keep it fast) inside the fake project dir.
5. Assert: `Notlar`/`Kararlar`/`Log` exist under `<fake-vault>/<project-name>`;
   `obsidian-beyin` link exists and resolves to the vault dir; `CLAUDE.md`,
   `AGENTS.md`, `.cursorrules` all contain the marker block.
6. Run `init` a second time (idempotency check): assert no duplicate
   markers/blocks, no crash on existing link.
7. Exit non-zero on any assertion failure (plain `assert` module is enough).

Manual verification (do this after automated smoke test passes):
- Run `npm link` locally, `cd` into a scratch folder, run
  `obsidian-agent-brain init`, answer the vault prompt, inspect the created
  files/links by hand, open the vault folder to confirm Obsidian would show
  the notes structure.
- Test on Windows specifically (junction behavior) since that's the primary
  dev environment — confirm no UAC prompt appears.

## README.md — required sections (write in English)

1. **Title + one-line pitch**: "obsidian-agent-brain — give your AI coding
   agent a persistent, human-readable memory in Obsidian."
2. **Why**: 2-3 sentences — agents forget between sessions; storing
   decisions/notes as markdown in an Obsidian vault makes agent memory both
   durable and human-browsable/graph-linkable.
3. **Install & Quick start**:
   ```
   npx obsidian-agent-brain init
   ```
   run inside any project folder; first run asks for your vault path once.
4. **What it does** (bullet list mirroring the `init` steps above).
5. **Supported agents**: note it writes to `CLAUDE.md`, `AGENTS.md`, and
   `.cursorrules` — works with Claude Code, Cursor, and any tool that reads
   one of those.
6. **Commands reference**: `init`, `config [--vault <path>]`.
7. **How the vault folder maps**: explain `<vault>/<project-name>/{Notlar,
   Kararlar, Log}` and that `./obsidian-beyin` in the project is a
   symlink/junction to it — mention adding `obsidian-beyin` to `.gitignore`
   since it's a machine-local link, not something to commit.
8. **Platform notes**: Windows uses junctions (no admin needed); macOS/Linux
   use symlinks.
9. **Uninstall / removing the link**: how to safely remove `obsidian-beyin`
   (`rm`/`del` the link only, not `-r` through it, since deleting a junction
   target through the link on Windows can be surprising — clarify: deleting
   the junction itself is safe with `rmdir obsidian-beyin` on Windows or
   `rm obsidian-beyin` on Unix, the vault contents are untouched either way).
10. **Contributing**: standard — issues/PRs welcome, link to LICENSE.
11. **License**: MIT.

## LICENSE

Standard MIT license text, copyright holder = user's name/GitHub username
(ask at implementation time if not already known), year 2026.

## .gitignore (for the package repo itself)

```
node_modules/
*.log
```

## Publishing Steps (for the implementing session to run, with user confirmation before each irreversible step)

1. `git init`, initial commit.
2. Create GitHub repo (ask user for confirmation + desired visibility
   public/private before creating; use `gh repo create`).
3. `git push` to GitHub.
4. `npm login` (if not already), then confirm with user before `npm publish`
   (irreversible-ish: npm allows unpublish only within 72h and with
   restrictions) — **always ask explicit confirmation before running
   `npm publish`**.
5. After publish, verify with `npx obsidian-agent-brain@latest --help` in a
   scratch directory.

## Open items to resolve at implementation start (ask user)

- GitHub username/org to publish under (needed for `package.json`
  `repository` field and `gh repo create`).
- Repo visibility: public (implied by "npm'e yükleyeceğiz... herkes
  kullanabilecek") — confirm public is fine.
- License holder name for LICENSE file.

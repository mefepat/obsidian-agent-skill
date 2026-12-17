# obsidian-agent-skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `obsidian-agent-skill`, a cross-platform, agent-agnostic npm CLI that turns an Obsidian vault into observable, persistent memory for AI coding agents by linking a per-project vault subfolder into the repo and injecting shared instructions into `CLAUDE.md`, `AGENTS.md`, and `.cursorrules`.

**Architecture:** A `commander`-based CLI (`bin/cli.js` → `src/index.js`) with two subcommands, `init` and `config`. Three small library modules (`globalConfig`, `link`, `injectBlock`) are each independently reusable and independently testable. `init` composes all three to create the vault folder structure, create a junction/symlink named `obsidian-beyin` in the project, and inject a marker-delimited instruction block into the three agent-config files.

**Tech Stack:** Plain Node.js (CommonJS, no TypeScript, no build step), single runtime dependency `commander@^13.1.0` (latest major that still supports Node 18 — v14+ requires Node ≥20, v15 requires Node ≥22.12, which would violate the Node 18 floor below). Minimum supported Node: 18+.

## Global Constraints

- Package name (npm, bin, config dir, injected-block markers): **`obsidian-agent-skill`** everywhere — this supersedes the working title `obsidian-agent-brain` used during brainstorming. GitHub repo: `https://github.com/mefepat/obsidian-agent-skill.git`. License holder: `mefepat`. Year: 2026.
- Bin entries: full name `obsidian-agent-skill` plus short alias `oas` (initials of the full name — mirrors the `oab`/`obsidian-agent-brain` pattern from the original brainstorm, updated for the rename).
- Global config file: `~/.obsidian-agent-skill/config.json`, shape `{ "vaultPath": "<absolute path>" }`.
- Vault folder structure is fixed, not configurable: `<vault>/<project-folder-name>/{Notlar,Kararlar,Log}`. **Keep these three Turkish folder names exactly as-is** — do not translate — they are literal folder names the user's existing Obsidian vault layout depends on. Only instructional/user-facing text is in English.
- Project-side link folder name is fixed: `./obsidian-beyin` (also Turkish, also not translated, also fixed by earlier decision).
- Injected block markers: `<!-- obsidian-agent-skill:start -->` / `<!-- obsidian-agent-skill:end -->`, injected verbatim (see Task 4) into `CLAUDE.md`, `AGENTS.md`, `.cursorrules` in the target project's root. Existing files are never overwritten wholesale — only the content between markers is replaced (idempotent re-run), or the block is appended if the file exists without markers, or the file is created containing just the block if it doesn't exist.
- Windows uses a directory **junction** (`fs.symlinkSync(target, linkPath, 'junction')`) — junctions need no admin rights, unlike symlinks, and need an **absolute** target path. macOS/Linux use a normal symlink (`fs.symlinkSync(target, linkPath, 'dir')`).
- No TypeScript, no build step, no code comments unless something is genuinely non-obvious.
- This session's scope stops at: working code, passing tests, `git init` + first commit, all **local**. Do **not** create the GitHub repo, `git push`, run `npm login`, or run `npm publish` — those require separate explicit confirmation outside this plan.

---

### Task 1: Scaffolding + global config + `config` command

**Files:**
- Create: `package.json`
- Create: `LICENSE`
- Create: `.gitignore`
- Create: `bin/cli.js`
- Create: `src/index.js`
- Create: `src/lib/globalConfig.js`
- Create: `src/commands/config.js`

**Interfaces:**
- Produces: `src/lib/globalConfig.js` exports `{ CONFIG_DIR, CONFIG_FILE, readConfig(), writeConfig(obj) }`. `readConfig()` returns `{}` if `CONFIG_FILE` doesn't exist, else the parsed JSON object. `writeConfig(obj)` creates `CONFIG_DIR` if missing and writes `obj` as pretty JSON (2-space indent) to `CONFIG_FILE`, overwriting any previous content.
- Produces: `src/commands/config.js` exports `{ run(options) }` where `options` is `{ vault?: string }` (matches commander's parsed `--vault` flag). Later tasks (Task 4) only read from `globalConfig`, they don't call this module.
- Consumes: nothing from other tasks (first task).

- [ ] **Step 1: Initialize git**

This project has no git repo yet. Run: `git init`
Expected: `Initialized empty Git repository in ...`. This is a local-only,
reversible operation (no remote, no push) — safe to run without further
confirmation per this plan's approved scope.

- [ ] **Step 2: Write `package.json`**

```json
{
  "name": "obsidian-agent-skill",
  "version": "0.1.0",
  "description": "Turn an Obsidian vault into observable, cross-platform memory for AI coding agents (Claude Code, Cursor, etc.)",
  "license": "MIT",
  "type": "commonjs",
  "bin": {
    "obsidian-agent-skill": "bin/cli.js",
    "oas": "bin/cli.js"
  },
  "files": ["bin", "src", "README.md", "LICENSE"],
  "engines": { "node": ">=18" },
  "keywords": ["obsidian", "ai-agent", "claude-code", "cursor", "memory", "cli"],
  "repository": { "type": "git", "url": "git+https://github.com/mefepat/obsidian-agent-skill.git" },
  "dependencies": {
    "commander": "^13.1.0"
  },
  "scripts": {
    "test": "node test/smoke.test.js"
  }
}
```

- [ ] **Step 3: Write `LICENSE`**

```
MIT License

Copyright (c) 2026 mefepat

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 4: Write `.gitignore`**

```
node_modules/
*.log
```

- [ ] **Step 5: Write `src/lib/globalConfig.js`**

```js
const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_DIR = path.join(os.homedir(), '.obsidian-agent-skill');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function writeConfig(obj) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

module.exports = { CONFIG_DIR, CONFIG_FILE, readConfig, writeConfig };
```

- [ ] **Step 6: Write `src/commands/config.js`**

```js
const fs = require('fs');
const { readConfig, writeConfig } = require('../lib/globalConfig');

function run(options) {
  if (options && options.vault) {
    if (!fs.existsSync(options.vault)) {
      console.error(`Path does not exist: ${options.vault}`);
      process.exit(1);
    }
    writeConfig({ vaultPath: options.vault });
    console.log(`Vault path set to: ${options.vault}`);
    return;
  }
  const cfg = readConfig();
  if (cfg.vaultPath) {
    console.log(cfg.vaultPath);
  } else {
    console.log('Vault path not set. Run: obsidian-agent-skill init');
  }
}

module.exports = { run };
```

- [ ] **Step 7: Write `src/index.js`**

```js
const { Command } = require('commander');
const configCommand = require('./commands/config');

const program = new Command();

program
  .name('obsidian-agent-skill')
  .description('Give your AI coding agent a persistent, human-readable memory in Obsidian.');

program
  .command('config')
  .description('View or set the Obsidian vault path')
  .option('--vault <path>', 'set the Obsidian vault path')
  .action((options) => {
    configCommand.run(options);
  });

program.parse(process.argv);

module.exports = program;
```

- [ ] **Step 8: Write `bin/cli.js`**

```js
#!/usr/bin/env node
require('../src/index.js');
```

- [ ] **Step 9: Install dependencies**

Run: `npm install`
Expected: `node_modules/commander` created, `package-lock.json` written, no errors.

- [ ] **Step 10: Verify the `config` command end-to-end**

Back up any existing real config first so the dev machine's actual vault setting isn't disturbed:

Run (PowerShell):
```
$backup = "$env:USERPROFILE\.obsidian-agent-skill\config.json.bak"
if (Test-Path "$env:USERPROFILE\.obsidian-agent-skill\config.json") {
  Copy-Item "$env:USERPROFILE\.obsidian-agent-skill\config.json" $backup -Force
}
node bin/cli.js config
node bin/cli.js config --vault "$env:TEMP"
node bin/cli.js config
```
Expected: first call prints `Vault path not set. Run: obsidian-agent-skill init`; second prints `Vault path set to: <temp path>`; third prints the temp path back.

Then restore the backup:
```
if (Test-Path $backup) {
  Copy-Item $backup "$env:USERPROFILE\.obsidian-agent-skill\config.json" -Force
  Remove-Item $backup
} else {
  Remove-Item "$env:USERPROFILE\.obsidian-agent-skill\config.json" -Force -ErrorAction SilentlyContinue
}
```

- [ ] **Step 11: Commit**

```bash
git add package.json package-lock.json LICENSE .gitignore bin/cli.js src/index.js src/lib/globalConfig.js src/commands/config.js
git commit -m "feat: scaffold CLI with config command"
```

---

### Task 2: Cross-platform link library

**Files:**
- Create: `src/lib/link.js`

**Interfaces:**
- Produces: `src/lib/link.js` exports `{ createLink(target, linkPath) }`. Resolves `target` to an absolute path, creates a junction at `linkPath` on `win32`, a `dir` symlink elsewhere. No-ops with a log line if `linkPath` already exists. On failure, logs target/link paths and the error message, then `process.exit(1)`.
- Consumes: nothing from Task 1.

- [ ] **Step 1: Write `src/lib/link.js`**

```js
const fs = require('fs');
const path = require('path');

function createLink(target, linkPath) {
  if (fs.existsSync(linkPath)) {
    console.log(`Already linked: ${linkPath}`);
    return;
  }
  const absoluteTarget = path.resolve(target);
  try {
    if (process.platform === 'win32') {
      fs.symlinkSync(absoluteTarget, linkPath, 'junction');
    } else {
      fs.symlinkSync(absoluteTarget, linkPath, 'dir');
    }
    console.log(`Linked ${linkPath} -> ${absoluteTarget}`);
  } catch (err) {
    console.error(`Failed to link ${linkPath} -> ${absoluteTarget}`);
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { createLink };
```

- [ ] **Step 2: Verify with a throwaway script (not committed)**

Write `test/_tmp-link-check.js`:

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { createLink } = require('../src/lib/link');

const targetDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-target-'));
fs.writeFileSync(path.join(targetDir, 'marker.txt'), 'hello');
const parentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-parent-'));
const linkPath = path.join(parentDir, 'obsidian-beyin');

createLink(targetDir, linkPath);
assert.ok(fs.existsSync(linkPath), 'link should exist');
assert.strictEqual(
  fs.readFileSync(path.join(linkPath, 'marker.txt'), 'utf8'),
  'hello',
  'link should resolve to target contents'
);

// second call should no-op, not throw
createLink(targetDir, linkPath);

console.log('link.js: OK');
```

Run: `node test/_tmp-link-check.js`
Expected: prints `Linked ...`, then `Already linked: ...`, then `link.js: OK`, exit code 0.

Delete the throwaway script afterward — the permanent regression test for this logic is `test/smoke.test.js`, added in Task 5:

Run: `rm test/_tmp-link-check.js`

- [ ] **Step 3: Commit**

```bash
git add src/lib/link.js
git commit -m "feat: add cross-platform link library"
```

---

### Task 3: Marker-block injection library

**Files:**
- Create: `src/lib/injectBlock.js`

**Interfaces:**
- Produces: `src/lib/injectBlock.js` exports `{ injectBlock(filePath, blockContent), START_MARKER, END_MARKER }`. `START_MARKER = '<!-- obsidian-agent-skill:start -->'`, `END_MARKER = '<!-- obsidian-agent-skill:end -->'`. If `filePath` doesn't exist, writes a new file containing just `blockContent`. If it exists and contains both markers, replaces everything from `START_MARKER` through `END_MARKER` (inclusive) with `blockContent`. If it exists without both markers, appends `\n\n` + `blockContent` to the end. UTF-8 throughout.
- Consumes: nothing from Task 1/2.

- [ ] **Step 1: Write `src/lib/injectBlock.js`**

```js
const fs = require('fs');

const START_MARKER = '<!-- obsidian-agent-skill:start -->';
const END_MARKER = '<!-- obsidian-agent-skill:end -->';

function injectBlock(filePath, blockContent) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, blockContent, 'utf8');
    return;
  }
  const original = fs.readFileSync(filePath, 'utf8');
  const startIdx = original.indexOf(START_MARKER);
  const endIdx = original.indexOf(END_MARKER);
  if (startIdx !== -1 && endIdx !== -1) {
    const before = original.slice(0, startIdx);
    const after = original.slice(endIdx + END_MARKER.length);
    fs.writeFileSync(filePath, before + blockContent + after, 'utf8');
    return;
  }
  fs.writeFileSync(filePath, original + '\n\n' + blockContent, 'utf8');
}

module.exports = { injectBlock, START_MARKER, END_MARKER };
```

- [ ] **Step 2: Verify with a throwaway script (not committed)**

Write `test/_tmp-inject-check.js`:

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { injectBlock, START_MARKER, END_MARKER } = require('../src/lib/injectBlock');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-inject-'));
const block = `${START_MARKER}\nhello v1\n${END_MARKER}`;
const blockV2 = `${START_MARKER}\nhello v2\n${END_MARKER}`;

// 1. file doesn't exist
const f1 = path.join(dir, 'NEW.md');
injectBlock(f1, block);
assert.strictEqual(fs.readFileSync(f1, 'utf8'), block);

// 2. file exists, no markers -> append
const f2 = path.join(dir, 'EXISTING.md');
fs.writeFileSync(f2, 'existing content');
injectBlock(f2, block);
assert.strictEqual(fs.readFileSync(f2, 'utf8'), `existing content\n\n${block}`);

// 3. file exists, has markers -> idempotent replace
injectBlock(f2, blockV2);
const after = fs.readFileSync(f2, 'utf8');
assert.strictEqual(after, `existing content\n\n${blockV2}`);
assert.strictEqual((after.match(/obsidian-agent-skill:start/g) || []).length, 1);

console.log('injectBlock.js: OK');
```

Run: `node test/_tmp-inject-check.js`
Expected: prints `injectBlock.js: OK`, exit code 0, no assertion errors.

Delete the throwaway script afterward:

Run: `rm test/_tmp-inject-check.js`

- [ ] **Step 3: Commit**

```bash
git add src/lib/injectBlock.js
git commit -m "feat: add marker-block injection library"
```

---

### Task 4: `init` command + instruction block template

**Files:**
- Create: `src/templates/block.md`
- Create: `src/commands/init.js`
- Modify: `src/index.js` (register the `init` subcommand)

**Interfaces:**
- Consumes: `readConfig`, `writeConfig` from `src/lib/globalConfig.js` (Task 1); `createLink` from `src/lib/link.js` (Task 2); `injectBlock` from `src/lib/injectBlock.js` (Task 3).
- Produces: `src/commands/init.js` exports `{ run() }`, an `async` function. Later tasks (Task 5 smoke test) call this directly (not through the CLI subprocess) to keep tests fast.

- [ ] **Step 1: Write `src/templates/block.md`**

```md
<!-- obsidian-agent-skill:start -->
## Memory (obsidian-agent-skill)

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
<!-- obsidian-agent-skill:end -->
```

- [ ] **Step 2: Write `src/commands/init.js`**

```js
const fs = require('fs');
const path = require('path');
const readline = require('node:readline/promises');
const { readConfig, writeConfig } = require('../lib/globalConfig');
const { createLink } = require('../lib/link');
const { injectBlock } = require('../lib/injectBlock');

const SUBFOLDERS = ['Notlar', 'Kararlar', 'Log'];
const TARGET_FILES = ['CLAUDE.md', 'AGENTS.md', '.cursorrules'];

async function promptForVaultPath() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question('Enter the path to your Obsidian vault: ');
    return answer.trim();
  } finally {
    rl.close();
  }
}

async function run() {
  const projectName = path.basename(process.cwd());
  let cfg = readConfig();

  if (!cfg.vaultPath) {
    let vaultPath = await promptForVaultPath();
    while (!fs.existsSync(vaultPath)) {
      console.log(`Path does not exist: ${vaultPath}`);
      vaultPath = await promptForVaultPath();
    }
    writeConfig({ vaultPath });
    cfg = { vaultPath };
  }

  const projectVaultDir = path.join(cfg.vaultPath, projectName);
  for (const sub of SUBFOLDERS) {
    fs.mkdirSync(path.join(projectVaultDir, sub), { recursive: true });
  }

  const linkPath = path.join(process.cwd(), 'obsidian-beyin');
  createLink(projectVaultDir, linkPath);

  const blockTemplate = fs.readFileSync(
    path.join(__dirname, '..', 'templates', 'block.md'),
    'utf8'
  );
  for (const file of TARGET_FILES) {
    injectBlock(path.join(process.cwd(), file), blockTemplate);
  }

  console.log('');
  console.log(`Vault path: ${cfg.vaultPath}`);
  console.log(`Project vault dir: ${projectVaultDir}`);
  console.log(`Linked: ./obsidian-beyin -> ${projectVaultDir}`);
  console.log(`Updated: ${TARGET_FILES.join(', ')}`);
  console.log('Note: ./obsidian-beyin is a junction/symlink — add it to .gitignore.');
}

module.exports = { run };
```

- [ ] **Step 3: Register `init` in `src/index.js`**

Replace the full file with:

```js
const { Command } = require('commander');
const initCommand = require('./commands/init');
const configCommand = require('./commands/config');

const program = new Command();

program
  .name('obsidian-agent-skill')
  .description('Give your AI coding agent a persistent, human-readable memory in Obsidian.');

program
  .command('init')
  .description('Link this project to your Obsidian vault and wire up agent instructions')
  .action(async () => {
    await initCommand.run();
  });

program
  .command('config')
  .description('View or set the Obsidian vault path')
  .option('--vault <path>', 'set the Obsidian vault path')
  .action((options) => {
    configCommand.run(options);
  });

program.parse(process.argv);

module.exports = program;
```

- [ ] **Step 4: Verify with a throwaway scratch run (not committed)**

Run (PowerShell), from the package root:

```
$scratchProject = New-Item -ItemType Directory -Path "$env:TEMP\oas-scratch-project-$(Get-Random)"
$scratchVault = New-Item -ItemType Directory -Path "$env:TEMP\oas-scratch-vault-$(Get-Random)"
node -e "require('./src/lib/globalConfig').writeConfig({vaultPath: process.argv[1]})" "$scratchVault"
Push-Location $scratchProject
node "$PWD\..\..\..\<package-root>\bin\cli.js" init
```

(Simplify by copying `bin/cli.js`'s absolute path from `(Resolve-Path bin\cli.js)` before `Push-Location`.)

Expected output ends with `Updated: CLAUDE.md, AGENTS.md, .cursorrules`; `Get-ChildItem $scratchProject` shows `obsidian-beyin`, `CLAUDE.md`, `AGENTS.md`, `.cursorrules`; `Get-ChildItem "$scratchVault\<project-folder-name>"` shows `Notlar`, `Kararlar`, `Log`.

Then `Pop-Location` and delete both scratch dirs, and restore the real global config exactly as done in Task 1 Step 9 (backup/restore pattern) since this step overwrote it via the `node -e` call above.

- [ ] **Step 5: Commit**

```bash
git add src/templates/block.md src/commands/init.js src/index.js
git commit -m "feat: add init command"
```

---

### Task 5: Automated smoke test (`test/smoke.test.js`)

**Files:**
- Create: `test/smoke.test.js`

**Interfaces:**
- Consumes: `writeConfig` from `src/lib/globalConfig.js` (Task 1, to bypass the interactive prompt); `run()` from `src/commands/init.js` (Task 4).
- Produces: nothing further consumes this — it's the terminal deliverable `npm test` runs.

- [ ] **Step 1: Write `test/smoke.test.js`**

```js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const { writeConfig, CONFIG_FILE } = require('../src/lib/globalConfig');
const initCommand = require('../src/commands/init');

async function main() {
  const realConfigBackup = fs.existsSync(CONFIG_FILE)
    ? fs.readFileSync(CONFIG_FILE, 'utf8')
    : null;

  const fakeProjectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-project-'));
  const fakeVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-vault-'));
  const projectName = path.basename(fakeProjectDir);
  const originalCwd = process.cwd();

  try {
    writeConfig({ vaultPath: fakeVaultDir });
    process.chdir(fakeProjectDir);

    await initCommand.run();

    const projectVaultDir = path.join(fakeVaultDir, projectName);
    for (const sub of ['Notlar', 'Kararlar', 'Log']) {
      assert.ok(
        fs.existsSync(path.join(projectVaultDir, sub)),
        `expected vault subfolder to exist: ${sub}`
      );
    }

    const linkPath = path.join(fakeProjectDir, 'obsidian-beyin');
    assert.ok(fs.existsSync(linkPath), 'expected obsidian-beyin link to exist');
    const linkStat = fs.lstatSync(linkPath);
    assert.ok(
      linkStat.isSymbolicLink() || linkStat.isDirectory(),
      'expected obsidian-beyin to be a link or junction'
    );

    for (const file of ['CLAUDE.md', 'AGENTS.md', '.cursorrules']) {
      const filePath = path.join(fakeProjectDir, file);
      assert.ok(fs.existsSync(filePath), `expected ${file} to exist`);
      const content = fs.readFileSync(filePath, 'utf8');
      assert.ok(
        content.includes('<!-- obsidian-agent-skill:start -->'),
        `expected ${file} to contain the start marker`
      );
      assert.ok(
        content.includes('<!-- obsidian-agent-skill:end -->'),
        `expected ${file} to contain the end marker`
      );
    }

    // idempotency: run init again, should not throw or duplicate markers
    await initCommand.run();
    const claudeContent = fs.readFileSync(path.join(fakeProjectDir, 'CLAUDE.md'), 'utf8');
    const markerCount = (claudeContent.match(/obsidian-agent-skill:start/g) || []).length;
    assert.strictEqual(markerCount, 1, 'expected no duplicate markers after second init run');

    console.log('smoke test: OK');
  } finally {
    process.chdir(originalCwd);
    fs.rmSync(fakeProjectDir, { recursive: true, force: true });
    fs.rmSync(fakeVaultDir, { recursive: true, force: true });
    if (realConfigBackup !== null) {
      fs.writeFileSync(CONFIG_FILE, realConfigBackup, 'utf8');
    } else if (fs.existsSync(CONFIG_FILE)) {
      fs.rmSync(CONFIG_FILE);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 2: Run it**

Run: `npm test`
Expected: prints `smoke test: OK`, exit code 0. (Note: `fs.rmSync` on a Windows junction removes only the junction point, not the target's contents — this is the same safe behavior documented for end users in the README's Uninstall section, so cleanup here does not touch `fakeVaultDir`'s contents before its own separate `rmSync` call.)

- [ ] **Step 3: Commit**

```bash
git add test/smoke.test.js
git commit -m "test: add end-to-end smoke test for init"
```

---

### Task 6: README + final verification + local git history

**Files:**
- Create: `README.md`
- Verify only: `package.json`, `test/smoke.test.js` (no changes expected)

**Interfaces:**
- Consumes: nothing (documentation only).

- [ ] **Step 1: Write `README.md`**

```md
# obsidian-agent-skill

Give your AI coding agent a persistent, human-readable memory in Obsidian.

## Why

AI coding agents forget everything between sessions. Storing their
decisions, notes, and session logs as plain markdown inside an Obsidian
vault makes that memory durable, human-browsable, and graph-linkable — you
get to see what your agent has been thinking, and it gets to read its own
history back.

## Install & Quick start

```
npx obsidian-agent-skill init
```

Run this inside any project folder. The first run asks for your Obsidian
vault path once; every run after that reuses the saved path.

## What it does

- Creates `<vault>/<project-name>/{Notlar,Kararlar,Log}` inside your vault.
- Links that folder into your project as `./obsidian-beyin` (a junction on
  Windows, a symlink on macOS/Linux — no admin rights required).
- Injects a shared instruction block into `CLAUDE.md`, `AGENTS.md`, and
  `.cursorrules` in your project root, telling any agent that reads one of
  those files to read `./obsidian-beyin` before starting work and write
  decisions/notes/session logs there as it goes.

## Supported agents

Any AI coding tool that reads `CLAUDE.md`, `AGENTS.md`, or `.cursorrules` —
including Claude Code and Cursor — picks up the same memory convention
automatically, with no per-tool setup.

## Commands reference

- `obsidian-agent-skill init` (alias: `oas init`) — link the current
  project to your vault and update the agent-config files.
- `obsidian-agent-skill config` — print the currently configured vault
  path.
- `obsidian-agent-skill config --vault <path>` — set the vault path.

## How the vault folder maps

Each project gets its own folder under your vault, named after the
project's folder name: `<vault>/<project-name>/{Notlar,Kararlar,Log}`.
`./obsidian-beyin` in your project is a symlink/junction pointing at that
folder — it isn't real content living inside your repo, so add it to your
project's `.gitignore`:

```
obsidian-beyin
```

## Platform notes

- **Windows**: uses a directory junction. No admin rights or Developer Mode
  needed, unlike a true symlink.
- **macOS/Linux**: uses a regular directory symlink.

## Uninstall / removing the link

Deleting the junction/symlink itself is always safe and never touches your
vault contents:

- Windows: `rmdir obsidian-beyin`
- macOS/Linux: `rm obsidian-beyin`

Do **not** delete it with a recursive flag (e.g. `rm -rf obsidian-beyin` or
`Remove-Item obsidian-beyin -Recurse`) — on some platforms/tools that can
follow the link and delete the vault contents behind it instead of just the
link itself. Plain `rm`/`rmdir` removes only the link.

## Contributing

Issues and PRs welcome. See [LICENSE](./LICENSE).

## License

MIT
```

- [ ] **Step 2: Run the full test suite once more**

Run: `npm test`
Expected: `smoke test: OK`, exit code 0 — confirms README changes didn't touch any code path.

- [ ] **Step 3: Commit README and confirm full local history**

`git init` already happened in Task 1 Step 1, and each task since has
committed its own files. This step only adds the README and does a final
sanity check on the accumulated history.

```bash
git add README.md
git status
```

Review `git status` output: only `README.md` should be staged (everything
else was already committed by Tasks 1–5). If `.superpowers/` scratch files
from this plan's own execution tooling show up as untracked, add
`.superpowers/` to `.gitignore` before committing — it's local execution
scratch, not part of the package. No `node_modules/` entries should appear
(already excluded by `.gitignore`).

```bash
git commit -m "docs: add README"
git log --oneline
```

Expected: `git log --oneline` shows one commit per task (config command,
link library, injectBlock library, init command, smoke test, README) on
top of the initial `git init`.

**Stop here.** Do not create the GitHub repo, push, `npm login`, or
`npm publish` in this task — those steps require separate explicit
confirmation from the user (see Global Constraints).

- [ ] **Step 4: Report completion**

Summarize for the user: what was built, that `npm test` passes, that
`git log` shows the full commit history locally, and that GitHub repo
creation + push + npm publish are ready whenever they give the go-ahead
(referencing the original spec's Publishing Steps section).

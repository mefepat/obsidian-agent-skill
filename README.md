# obsidian-agent-skill

Give your AI coding agent a persistent, human-readable memory — stored as
plain markdown inside your own Obsidian vault.

[![npm version](https://img.shields.io/npm/v/obsidian-agent-skill.svg)](https://www.npmjs.com/package/obsidian-agent-skill)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why

AI coding agents forget everything between sessions. `obsidian-agent-skill`
fixes that by giving the agent a real place to write things down: its
decisions, its notes, its session logs — all as plain `.md` files inside an
Obsidian vault you already own. That memory is durable, human-browsable, and
graph-linkable — you get to see what your agent has been thinking, and it
gets to read its own history back the next time it starts.

It works with **any** agent that reads a `CLAUDE.md`, `AGENTS.md`,
`.cursorrules`, `GEMINI.md`, or `.windsurfrules` file — no per-tool plugin,
no proprietary format.

## Install & Quick start

Run once per project, no install needed:

```bash
npx obsidian-agent-skill init
```

Or install it globally if you'll use it across many projects:

```bash
npm install -g obsidian-agent-skill
oas init
```

The first run asks for your Obsidian vault path once (saved globally); every
run after that, in any project, reuses the saved path automatically.

## What it does

Running `init` inside a project does three things:

1. **Creates a vault folder** for the project: `<vault>/<project-name>/{Notes,Decisions,Log}`.
2. **Links that folder into your project** as `./obsidian-brain` — a
   directory junction on Windows, a symlink on macOS/Linux. No admin rights
   required, and nothing is copied: it's a live pointer into your vault.
3. **Injects a shared instruction block** into `CLAUDE.md`, `AGENTS.md`,
   `.cursorrules`, `GEMINI.md`, and `.windsurfrules` in your project root,
   telling any agent that reads one of those files to check
   `./obsidian-brain` before starting work, and to keep writing decisions,
   notes, and session logs there as it goes.
4. **Adds `obsidian-brain` to `.gitignore`** automatically if a `.gitignore`
   already exists in the project.

Run it again any time — it's idempotent and safe to re-run. Re-running also
detects if you've since changed your vault path (`config --vault`) and
relinks `./obsidian-brain` to the new location.

## Supported agents

Any AI coding tool that reads `CLAUDE.md`, `AGENTS.md`, `.cursorrules`,
`GEMINI.md`, or `.windsurfrules` — including Claude Code, Cursor, Gemini CLI,
and Windsurf — picks up the same memory convention automatically, with no
per-tool setup.

## Commands reference

| Command | Alias | What it does |
|---|---|---|
| `obsidian-agent-skill init` | `oas init` | Link the current project to your vault and update the agent-config files. |
| `obsidian-agent-skill config` | `oas config` | Print the currently configured vault path. |
| `obsidian-agent-skill config --vault <path>` | `oas config --vault <path>` | Set (or change) the vault path. |

## How the vault folder maps

Each project gets its own folder under your vault, named after the
project's folder name:

```
<vault>/<project-name>/
├── Notes/      # notes — bugs fixed, things learned
├── Decisions/  # decisions — what was decided and why
└── Log/        # session logs — dated summaries
```

`./obsidian-brain` in your project is a symlink/junction pointing at that
folder — it isn't real content living inside your repo. `init` adds it to
your project's `.gitignore` automatically if one exists; otherwise add it
yourself:

```
obsidian-brain
```

The three subfolder names can be customized by adding a `subfolders` array
(exactly 3 entries, in the same order) to
`~/.obsidian-agent-skill/config.json`:

```json
{
  "vaultPath": "/path/to/vault",
  "subfolders": ["Notes", "Decisions", "Log"]
}
```

## Platform notes

- **Windows**: uses a directory junction. No admin rights or Developer Mode
  needed, unlike a true symlink.
- **macOS/Linux**: uses a regular directory symlink.

## Uninstall / removing the link

Deleting the junction/symlink itself is always safe and never touches your
vault contents:

- Windows: `rmdir obsidian-brain`
- macOS/Linux: `rm obsidian-brain`

Do **not** delete it with a recursive flag (e.g. `rm -rf obsidian-brain` or
`Remove-Item obsidian-brain -Recurse`) — on some platforms/tools that can
follow the link and delete the vault contents behind it instead of just the
link itself. Plain `rm`/`rmdir` removes only the link.

## Contributing

Issues and PRs welcome — see [LICENSE](./LICENSE) for terms.

## Contact

Built by [Patch Automation](https://www.patchtr.com).

- Website: [www.patchtr.com](https://www.patchtr.com)
- Email: [info@patchtr.com](mailto:info@patchtr.com)

## License

MIT

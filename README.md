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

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





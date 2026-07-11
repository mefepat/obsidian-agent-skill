const fs = require('fs');
const path = require('path');

function ensureGitignoreEntry(projectDir, entry) {
  const gitignorePath = path.join(projectDir, '.gitignore');
  if (!fs.existsSync(gitignorePath)) return false;

  const content = fs.readFileSync(gitignorePath, 'utf8');
  const alreadyPresent = content
    .split(/\r?\n/)
    .some((line) => line.trim() === entry);
  if (alreadyPresent) return false;

  const needsLeadingNewline = content.length > 0 && !content.endsWith('\n');
  fs.appendFileSync(
    gitignorePath,
    `${needsLeadingNewline ? '\n' : ''}\n# obsidian-agent-skill\n${entry}\n`,
    'utf8'
  );
  return true;
}

module.exports = { ensureGitignoreEntry };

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
  if (startIdx !== -1 || endIdx !== -1) {
    console.warn(
      `Warning: found orphan obsidian-agent-skill marker in ${filePath} (missing its pair). Removing it and re-inserting a fresh block.`
    );
    const orphanMarker = startIdx !== -1 ? START_MARKER : END_MARKER;
    const stripped = original.split(orphanMarker).join('');
    fs.writeFileSync(filePath, stripped + '\n\n' + blockContent, 'utf8');
    return;
  }
  fs.writeFileSync(filePath, original + '\n\n' + blockContent, 'utf8');
}

module.exports = { injectBlock, START_MARKER, END_MARKER };

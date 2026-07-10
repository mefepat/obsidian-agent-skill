const fs = require('fs');
const path = require('path');

function isObsidianVault(vaultPath) {
  return fs.existsSync(vaultPath) && fs.existsSync(path.join(vaultPath, '.obsidian'));
}

module.exports = { isObsidianVault };

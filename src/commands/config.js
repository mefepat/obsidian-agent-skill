const fs = require('fs');
const path = require('path');
const { readConfig, writeConfig } = require('../lib/globalConfig');

function run(options) {
  if (options && options.vault) {
    if (!fs.existsSync(options.vault)) {
      console.error(`Path does not exist: ${options.vault}`);
      process.exit(1);
    }
    writeConfig({ vaultPath: path.resolve(options.vault) });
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

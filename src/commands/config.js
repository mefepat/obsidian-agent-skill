const fs = require('fs');
const path = require('path');
const { readConfig, writeConfig } = require('../lib/globalConfig');
const { printBrand, animateStep } = require('../lib/brand');

async function run(options) {
  if (options && options.vault) {
    await printBrand();

    if (!fs.existsSync(options.vault)) {
      console.error(`Path does not exist: ${options.vault}`);
      process.exit(1);
    }

    const absolutePath = path.resolve(options.vault);

    await animateStep('Saving Obsidian vault configuration path', async () => {
      writeConfig({ vaultPath: absolutePath });
    });

    console.log(`\n  Vault path successfully set to: \x1b[36m${absolutePath}\x1b[0m\n`);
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

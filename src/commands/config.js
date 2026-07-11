const path = require('path');
const { readConfig, writeConfig } = require('../lib/globalConfig');
const { printBrand, printSuccessBrand, animateStep } = require('../lib/brand');
const { isObsidianVault } = require('../lib/vault');

async function run(options) {
  if (options && options.vault) {
    await printBrand();

    const absolutePath = path.resolve(options.vault);

    if (!isObsidianVault(absolutePath)) {
      console.error(`Not an Obsidian vault (missing .obsidian folder): ${absolutePath}`);
      process.exit(1);
    }

    await animateStep('Saving Obsidian vault configuration path', async () => {
      writeConfig({ ...readConfig(), vaultPath: absolutePath });
    });

    console.log(`\n  Vault path successfully set to: \x1b[36m${absolutePath}\x1b[0m\n`);
    await printSuccessBrand();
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

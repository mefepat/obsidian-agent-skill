const fs = require('fs');
const path = require('path');
const readline = require('node:readline/promises');
const { readConfig, writeConfig } = require('../lib/globalConfig');
const { createLink } = require('../lib/link');
const { injectBlock } = require('../lib/injectBlock');
const { ensureGitignoreEntry } = require('../lib/gitignore');
const { printBrand, printSuccessBrand, animateStep } = require('../lib/brand');
const { isObsidianVault } = require('../lib/vault');

const DEFAULT_SUBFOLDERS = ['Notes', 'Decisions', 'Log'];
const LEGACY_SUBFOLDER_NAMES = { Notes: 'Notlar', Decisions: 'Kararlar' };
const TARGET_FILES = ['CLAUDE.md', 'AGENTS.md', '.cursorrules', 'GEMINI.md', '.windsurfrules'];

function resolveSubfolders(cfg) {
  if (Array.isArray(cfg.subfolders) && cfg.subfolders.length === 3) {
    return cfg.subfolders;
  }
  return DEFAULT_SUBFOLDERS;
}

async function promptForVaultPath() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question('Enter the path to your Obsidian vault: ');
    return answer.trim();
  } finally {
    rl.close();
  }
}

async function run(options) {
  await printBrand();

  const projectName = path.basename(process.cwd());
  let cfg = readConfig();

  if (options && options.vault) {
    const vaultPath = path.resolve(options.vault);
    if (!isObsidianVault(vaultPath)) {
      console.error(`Not an Obsidian vault (missing .obsidian folder): ${vaultPath}`);
      process.exit(1);
    }
    cfg = { ...cfg, vaultPath };
    writeConfig(cfg);
  } else if (!isObsidianVault(cfg.vaultPath || '')) {
    let vaultPath = await promptForVaultPath();
    while (!isObsidianVault(vaultPath)) {
      console.log(`Not an Obsidian vault (missing .obsidian folder): ${vaultPath}`);
      vaultPath = await promptForVaultPath();
    }
    vaultPath = path.resolve(vaultPath);
    cfg = { ...cfg, vaultPath };
    writeConfig(cfg);
  }

  const projectVaultDir = path.join(cfg.vaultPath, projectName);
  const subfolders = resolveSubfolders(cfg);

  await animateStep('Creating vault directory structure in Obsidian', async () => {
    for (let i = 0; i < DEFAULT_SUBFOLDERS.length; i++) {
      const sub = subfolders[i];
      const target = path.join(projectVaultDir, sub);
      const legacyName = LEGACY_SUBFOLDER_NAMES[DEFAULT_SUBFOLDERS[i]];
      const legacy = legacyName ? path.join(projectVaultDir, legacyName) : null;
      if (!fs.existsSync(target) && legacy && fs.existsSync(legacy)) {
        fs.renameSync(legacy, target);
      } else {
        fs.mkdirSync(target, { recursive: true });
      }
    }
  });

  const linkPath = path.join(process.cwd(), 'obsidian-brain');

  await animateStep('Linking ./obsidian-brain to vault directory', async () => {
    createLink(projectVaultDir, linkPath);
  });

  let gitignoreUpdated = false;
  const hasGitignore = fs.existsSync(path.join(process.cwd(), '.gitignore'));

  await animateStep('Injecting instructions into agent configuration files', async () => {
    let blockTemplate = fs.readFileSync(
      path.join(__dirname, '..', 'templates', 'block.md'),
      'utf8'
    );
    DEFAULT_SUBFOLDERS.forEach((defaultName, i) => {
      blockTemplate = blockTemplate.replace(
        new RegExp(`\\b${defaultName}\\b`, 'g'),
        subfolders[i]
      );
    });
    for (const file of TARGET_FILES) {
      injectBlock(path.join(process.cwd(), file), blockTemplate);
    }
    gitignoreUpdated = ensureGitignoreEntry(process.cwd(), 'obsidian-brain');
  });

  console.log('');
  console.log(`  Vault Path:        \x1b[36m${cfg.vaultPath}\x1b[0m`);
  console.log(`  Project Vault Dir: \x1b[36m${projectVaultDir}\x1b[0m`);
  console.log(`  Local Link:        \x1b[36m./obsidian-brain\x1b[0m`);
  console.log(`  Updated Files:     \x1b[36m${TARGET_FILES.join(', ')}\x1b[0m`);
  console.log('');
  if (gitignoreUpdated) {
    console.log('  \x1b[90mNote: added ./obsidian-brain to your .gitignore.\x1b[0m');
  } else if (!hasGitignore) {
    console.log('  \x1b[90mNote: ./obsidian-brain is a junction/symlink — add it to your .gitignore.\x1b[0m');
  }
  console.log('');
  await printSuccessBrand();
}

module.exports = { run };

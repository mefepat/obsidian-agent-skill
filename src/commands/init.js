const fs = require('fs');
const path = require('path');
const readline = require('node:readline/promises');
const { readConfig, writeConfig } = require('../lib/globalConfig');
const { createLink } = require('../lib/link');
const { injectBlock } = require('../lib/injectBlock');
const { printBrand, animateStep } = require('../lib/brand');

const SUBFOLDERS = ['Notlar', 'Kararlar', 'Log'];
const TARGET_FILES = ['CLAUDE.md', 'AGENTS.md', '.cursorrules'];

async function promptForVaultPath() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question('Enter the path to your Obsidian vault: ');
    return answer.trim();
  } finally {
    rl.close();
  }
}

async function run() {
  await printBrand();

  const projectName = path.basename(process.cwd());
  let cfg = readConfig();

  if (!cfg.vaultPath) {
    let vaultPath = await promptForVaultPath();
    while (!fs.existsSync(vaultPath)) {
      console.log(`Path does not exist: ${vaultPath}`);
      vaultPath = await promptForVaultPath();
    }
    vaultPath = path.resolve(vaultPath);
    writeConfig({ vaultPath });
    cfg = { vaultPath };
  }

  const projectVaultDir = path.join(cfg.vaultPath, projectName);
  
  await animateStep('Creating vault directory structure in Obsidian', async () => {
    for (const sub of SUBFOLDERS) {
      fs.mkdirSync(path.join(projectVaultDir, sub), { recursive: true });
    }
  });

  const linkPath = path.join(process.cwd(), 'obsidian-brain');
  
  await animateStep('Linking ./obsidian-brain to vault directory', async () => {
    createLink(projectVaultDir, linkPath);
  });

  await animateStep('Injecting instructions into agent configuration files', async () => {
    const blockTemplate = fs.readFileSync(
      path.join(__dirname, '..', 'templates', 'block.md'),
      'utf8'
    );
    for (const file of TARGET_FILES) {
      injectBlock(path.join(process.cwd(), file), blockTemplate);
    }
  });

  console.log('');
  console.log(`  Vault Path:        \x1b[36m${cfg.vaultPath}\x1b[0m`);
  console.log(`  Project Vault Dir: \x1b[36m${projectVaultDir}\x1b[0m`);
  console.log(`  Local Link:        \x1b[36m./obsidian-brain\x1b[0m`);
  console.log(`  Updated Files:     \x1b[36m${TARGET_FILES.join(', ')}\x1b[0m`);
  console.log('');
  console.log('  \x1b[90mNote: ./obsidian-brain is a junction/symlink — add it to your .gitignore.\x1b[0m');
}

module.exports = { run };

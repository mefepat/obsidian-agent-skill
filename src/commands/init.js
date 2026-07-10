const fs = require('fs');
const path = require('path');
const readline = require('node:readline/promises');
const { readConfig, writeConfig } = require('../lib/globalConfig');
const { createLink } = require('../lib/link');
const { injectBlock } = require('../lib/injectBlock');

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
  for (const sub of SUBFOLDERS) {
    fs.mkdirSync(path.join(projectVaultDir, sub), { recursive: true });
  }

  const linkPath = path.join(process.cwd(), 'obsidian-beyin');
  createLink(projectVaultDir, linkPath);

  const blockTemplate = fs.readFileSync(
    path.join(__dirname, '..', 'templates', 'block.md'),
    'utf8'
  );
  for (const file of TARGET_FILES) {
    injectBlock(path.join(process.cwd(), file), blockTemplate);
  }

  console.log('');
  console.log(`Vault path: ${cfg.vaultPath}`);
  console.log(`Project vault dir: ${projectVaultDir}`);
  console.log(`Linked: ./obsidian-beyin -> ${projectVaultDir}`);
  console.log(`Updated: ${TARGET_FILES.join(', ')}`);
  console.log('Note: ./obsidian-beyin is a junction/symlink — add it to .gitignore.');
}

module.exports = { run };

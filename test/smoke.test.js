const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const { writeConfig, CONFIG_FILE } = require('../src/lib/globalConfig');
const initCommand = require('../src/commands/init');

async function main() {
  const realConfigBackup = fs.existsSync(CONFIG_FILE)
    ? fs.readFileSync(CONFIG_FILE, 'utf8')
    : null;

  const fakeProjectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-project-'));
  const fakeVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-vault-'));
  const projectName = path.basename(fakeProjectDir);
  const originalCwd = process.cwd();

  try {
    writeConfig({ vaultPath: fakeVaultDir });
    process.chdir(fakeProjectDir);

    await initCommand.run();

    const projectVaultDir = path.join(fakeVaultDir, projectName);
    for (const sub of ['Notlar', 'Kararlar', 'Log']) {
      assert.ok(
        fs.existsSync(path.join(projectVaultDir, sub)),
        `expected vault subfolder to exist: ${sub}`
      );
    }

    const linkPath = path.join(fakeProjectDir, 'obsidian-beyin');
    assert.ok(fs.existsSync(linkPath), 'expected obsidian-beyin link to exist');
    const linkStat = fs.lstatSync(linkPath);
    assert.ok(
      linkStat.isSymbolicLink() || linkStat.isDirectory(),
      'expected obsidian-beyin to be a link or junction'
    );

    for (const file of ['CLAUDE.md', 'AGENTS.md', '.cursorrules']) {
      const filePath = path.join(fakeProjectDir, file);
      assert.ok(fs.existsSync(filePath), `expected ${file} to exist`);
      const content = fs.readFileSync(filePath, 'utf8');
      assert.ok(
        content.includes('<!-- obsidian-agent-skill:start -->'),
        `expected ${file} to contain the start marker`
      );
      assert.ok(
        content.includes('<!-- obsidian-agent-skill:end -->'),
        `expected ${file} to contain the end marker`
      );
    }

    // idempotency: run init again, should not throw or duplicate markers
    await initCommand.run();
    const claudeContent = fs.readFileSync(path.join(fakeProjectDir, 'CLAUDE.md'), 'utf8');
    const markerCount = (claudeContent.match(/obsidian-agent-skill:start/g) || []).length;
    assert.strictEqual(markerCount, 1, 'expected no duplicate markers after second init run');

    console.log('smoke test: OK');
  } finally {
    process.chdir(originalCwd);
    fs.rmSync(fakeProjectDir, { recursive: true, force: true });
    fs.rmSync(fakeVaultDir, { recursive: true, force: true });
    if (realConfigBackup !== null) {
      fs.writeFileSync(CONFIG_FILE, realConfigBackup, 'utf8');
    } else if (fs.existsSync(CONFIG_FILE)) {
      fs.rmSync(CONFIG_FILE);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

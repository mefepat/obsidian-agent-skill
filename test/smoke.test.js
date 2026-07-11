const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const fakeConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-config-'));
process.env.OBSIDIAN_AGENT_SKILL_CONFIG_DIR = fakeConfigDir;

const { writeConfig } = require('../src/lib/globalConfig');
const initCommand = require('../src/commands/init');

async function main() {
  const fakeProjectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-project-'));
  const fakeVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-vault-'));
  const notAVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-notvault-'));
  fs.mkdirSync(path.join(fakeVaultDir, '.obsidian'));
  const projectName = path.basename(fakeProjectDir);
  const originalCwd = process.cwd();

  try {
    // a cached vaultPath that no longer points at a real Obsidian vault
    // (e.g. deleted, or a stale/wrong path) must not be trusted silently
    writeConfig({ vaultPath: notAVaultDir });
    process.chdir(fakeProjectDir);

    // simulate a pre-existing legacy install with Turkish subfolder names
    // and a real note in it, to prove the upgrade migrates instead of
    // creating an empty English folder alongside the old one
    const legacyProjectVaultDir = path.join(fakeVaultDir, projectName);
    fs.mkdirSync(path.join(legacyProjectVaultDir, 'Kararlar'), { recursive: true });
    fs.writeFileSync(path.join(legacyProjectVaultDir, 'Kararlar', 'old-decision.md'), 'legacy note');

    await initCommand.run({ vault: fakeVaultDir });

    const projectVaultDir = path.join(fakeVaultDir, projectName);
    for (const sub of ['Notes', 'Decisions', 'Log']) {
      assert.ok(
        fs.existsSync(path.join(projectVaultDir, sub)),
        `expected vault subfolder to exist: ${sub}`
      );
    }
    assert.ok(
      fs.existsSync(path.join(projectVaultDir, 'Decisions', 'old-decision.md')),
      'expected legacy Kararlar/ content to be migrated into Decisions/'
    );
    assert.ok(
      !fs.existsSync(path.join(projectVaultDir, 'Kararlar')),
      'expected legacy Kararlar/ folder to be renamed away, not left behind'
    );

    const linkPath = path.join(fakeProjectDir, 'obsidian-brain');
    assert.ok(fs.existsSync(linkPath), 'expected obsidian-brain link to exist');
    const linkStat = fs.lstatSync(linkPath);
    assert.ok(
      linkStat.isSymbolicLink() || linkStat.isDirectory(),
      'expected obsidian-brain to be a link or junction'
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

    // idempotency: run init again using the now-valid cached vault, should
    // not throw, not prompt, and not duplicate markers
    await initCommand.run();
    const claudeContent = fs.readFileSync(path.join(fakeProjectDir, 'CLAUDE.md'), 'utf8');
    const markerCount = (claudeContent.match(/obsidian-agent-skill:start/g) || []).length;
    assert.strictEqual(markerCount, 1, 'expected no duplicate markers after second init run');

    // rejecting a --vault path that isn't a real Obsidian vault
    let threw = false;
    const originalExit = process.exit;
    process.exit = (code) => {
      threw = true;
      throw new Error(`process.exit(${code})`);
    };
    try {
      await initCommand.run({ vault: notAVaultDir });
    } catch (err) {
      // expected: process.exit is stubbed to throw instead of killing the test
    } finally {
      process.exit = originalExit;
    }
    assert.ok(threw, 'expected init to reject a --vault path missing .obsidian');

    // custom subfolder names configured in config.json must be honored
    const customProjectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-smoke-custom-'));
    try {
      writeConfig({ vaultPath: fakeVaultDir, subfolders: ['Ideas', 'Choices', 'Diary'] });
      process.chdir(customProjectDir);
      await initCommand.run();

      const customProjectVaultDir = path.join(fakeVaultDir, path.basename(customProjectDir));
      for (const sub of ['Ideas', 'Choices', 'Diary']) {
        assert.ok(
          fs.existsSync(path.join(customProjectVaultDir, sub)),
          `expected custom vault subfolder to exist: ${sub}`
        );
      }
      const customClaudeContent = fs.readFileSync(path.join(customProjectDir, 'CLAUDE.md'), 'utf8');
      assert.ok(
        customClaudeContent.includes('obsidian-brain/Choices'),
        'expected injected block to reference the custom subfolder name'
      );
    } finally {
      process.chdir(originalCwd);
      fs.rmSync(customProjectDir, { recursive: true, force: true });
    }

    console.log('smoke test: OK');
  } finally {
    process.chdir(originalCwd);
    fs.rmSync(fakeProjectDir, { recursive: true, force: true });
    fs.rmSync(fakeVaultDir, { recursive: true, force: true });
    fs.rmSync(notAVaultDir, { recursive: true, force: true });
    fs.rmSync(fakeConfigDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

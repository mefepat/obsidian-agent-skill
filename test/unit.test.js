const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const fakeConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-unit-config-'));
process.env.OBSIDIAN_AGENT_SKILL_CONFIG_DIR = fakeConfigDir;

const { createLink } = require('../src/lib/link');
const { injectBlock, START_MARKER, END_MARKER } = require('../src/lib/injectBlock');
const { ensureGitignoreEntry } = require('../src/lib/gitignore');
const { CONFIG_FILE, readConfig, writeConfig } = require('../src/lib/globalConfig');

function testBrokenJunctionRelink() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-unit-link-'));
  const targetA = path.join(dir, 'target-a');
  const targetB = path.join(dir, 'target-b');
  fs.mkdirSync(targetA);
  fs.mkdirSync(targetB);
  const linkPath = path.join(dir, 'obsidian-brain');

  try {
    createLink(targetA, linkPath);
    assert.ok(fs.lstatSync(linkPath).isSymbolicLink() || fs.lstatSync(linkPath).isDirectory());

    // simulate the vault folder being deleted/moved: the link itself is
    // still on disk but now points nowhere, so fs.existsSync(linkPath)
    // (which follows the link) reports false even though the path is occupied
    fs.rmSync(targetA, { recursive: true, force: true });
    assert.strictEqual(fs.existsSync(linkPath), false, 'sanity: broken link should not resolve via existsSync');

    // must not throw EEXIST — should detect the orphaned link via lstat and relink to the new target
    assert.doesNotThrow(() => createLink(targetB, linkPath));
    assert.strictEqual(
      path.resolve(fs.readlinkSync(linkPath)),
      path.resolve(targetB),
      'expected link to now point at the new target'
    );

    console.log('unit test: broken junction re-link OK');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function testStaleTargetRelinkPreservesOldContent() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-unit-relink-'));
  const oldVault = path.join(dir, 'old-vault');
  const newVault = path.join(dir, 'new-vault');
  fs.mkdirSync(oldVault);
  fs.mkdirSync(newVault);
  fs.writeFileSync(path.join(oldVault, 'important-note.md'), 'do not delete me');
  const linkPath = path.join(dir, 'obsidian-brain');

  try {
    // simulates: user ran `init`, then later changed vault path via
    // `config --vault` and reran `init` — the link must move to the new
    // vault WITHOUT touching real files still sitting in the old one
    createLink(oldVault, linkPath);
    createLink(newVault, linkPath);

    assert.strictEqual(
      path.resolve(fs.readlinkSync(linkPath)),
      path.resolve(newVault),
      'expected link to be repointed at the new vault'
    );
    assert.ok(
      fs.existsSync(path.join(oldVault, 'important-note.md')),
      'expected old vault contents to survive the relink untouched'
    );

    console.log('unit test: stale-target relink preserves old vault content OK');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function testNonSymlinkCollisionIsLeftAlone() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-unit-collision-'));
  const target = path.join(dir, 'vault-project');
  fs.mkdirSync(target);
  const linkPath = path.join(dir, 'obsidian-brain');
  fs.mkdirSync(linkPath);
  fs.writeFileSync(path.join(linkPath, 'real-file.txt'), 'not a link, real user data');

  try {
    assert.doesNotThrow(() => createLink(target, linkPath));
    assert.ok(!fs.lstatSync(linkPath).isSymbolicLink(), 'expected the real directory to remain untouched, not replaced by a link');
    assert.ok(
      fs.existsSync(path.join(linkPath, 'real-file.txt')),
      'expected the pre-existing real file to survive'
    );

    console.log('unit test: non-symlink collision left alone OK');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function testOrphanMarkerRecovery() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-unit-inject-'));
  const filePath = path.join(dir, 'CLAUDE.md');

  try {
    // only the start marker survives (end marker deleted by hand)
    fs.writeFileSync(filePath, `# notes\n\n${START_MARKER}\nstale block\n`, 'utf8');
    injectBlock(filePath, `${START_MARKER}\nfresh block\n${END_MARKER}`);

    const content = fs.readFileSync(filePath, 'utf8');
    const startCount = (content.match(/obsidian-agent-skill:start/g) || []).length;
    const endCount = (content.match(/obsidian-agent-skill:end/g) || []).length;
    assert.strictEqual(startCount, 1, 'expected exactly one start marker after recovery');
    assert.strictEqual(endCount, 1, 'expected exactly one end marker after recovery');
    assert.ok(content.includes('fresh block'), 'expected fresh block to be inserted');

    console.log('unit test: orphan marker recovery OK');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function testGitignoreIntegration() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oas-unit-gitignore-'));

  try {
    // no .gitignore present: must not create one
    const noGitignoreResult = ensureGitignoreEntry(dir, 'obsidian-brain');
    assert.strictEqual(noGitignoreResult, false, 'expected no-op when .gitignore is absent');
    assert.ok(!fs.existsSync(path.join(dir, '.gitignore')), 'expected no .gitignore to be created');

    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n', 'utf8');
    const firstResult = ensureGitignoreEntry(dir, 'obsidian-brain');
    assert.strictEqual(firstResult, true, 'expected entry to be appended');
    const contentAfterFirst = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
    assert.ok(contentAfterFirst.includes('obsidian-brain'), 'expected obsidian-brain entry present');

    // idempotent: running again must not duplicate the entry
    const secondResult = ensureGitignoreEntry(dir, 'obsidian-brain');
    assert.strictEqual(secondResult, false, 'expected no-op on second run');
    const contentAfterSecond = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
    const occurrences = contentAfterSecond.split('obsidian-brain').length - 1;
    assert.strictEqual(occurrences, 1, 'expected exactly one obsidian-brain entry, not a duplicate');

    console.log('unit test: gitignore integration OK');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function testConfigCorruptionRecovery() {
  try {
    fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
    fs.writeFileSync(CONFIG_FILE, '{ this is not valid json', 'utf8');

    const cfg = readConfig();
    assert.deepStrictEqual(cfg, {}, 'expected corrupted config to be treated as empty, not throw');

    const backups = fs.readdirSync(path.dirname(CONFIG_FILE)).filter((f) => f.includes('.corrupt-'));
    assert.strictEqual(backups.length, 1, 'expected corrupted config to be backed up, not silently discarded');

    fs.rmSync(path.join(path.dirname(CONFIG_FILE), backups[0]));
    console.log('unit test: config corruption recovery OK');
  } finally {
    if (fs.existsSync(CONFIG_FILE)) fs.rmSync(CONFIG_FILE);
  }
}

function testConfigWriteIsAtomicNoLeftoverTmp() {
  try {
    writeConfig({ vaultPath: '/some/vault' });
    assert.deepStrictEqual(readConfig(), { vaultPath: '/some/vault' });

    const leftoverTmp = fs
      .readdirSync(path.dirname(CONFIG_FILE))
      .filter((f) => f.includes('.tmp-'));
    assert.strictEqual(leftoverTmp.length, 0, 'expected no leftover .tmp file after a successful write');

    console.log('unit test: atomic config write OK');
  } finally {
    if (fs.existsSync(CONFIG_FILE)) fs.rmSync(CONFIG_FILE);
  }
}

testBrokenJunctionRelink();
testStaleTargetRelinkPreservesOldContent();
testNonSymlinkCollisionIsLeftAlone();
testOrphanMarkerRecovery();
testGitignoreIntegration();
testConfigCorruptionRecovery();
testConfigWriteIsAtomicNoLeftoverTmp();

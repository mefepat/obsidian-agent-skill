const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_DIR = process.env.OBSIDIAN_AGENT_SKILL_CONFIG_DIR
  || path.join(os.homedir(), '.obsidian-agent-skill');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    const backupFile = `${CONFIG_FILE}.corrupt-${Date.now()}.json`;
    console.warn(`Warning: ${CONFIG_FILE} is not valid JSON, ignoring it. Backed up to ${backupFile}`);
    try {
      fs.renameSync(CONFIG_FILE, backupFile);
    } catch (renameErr) {
      // best-effort backup; fall through to returning empty config either way
    }
    return {};
  }
}

function writeConfig(obj) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  const tmpFile = `${CONFIG_FILE}.tmp-${process.pid}`;
  fs.writeFileSync(tmpFile, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpFile, CONFIG_FILE);
}

module.exports = { CONFIG_DIR, CONFIG_FILE, readConfig, writeConfig };

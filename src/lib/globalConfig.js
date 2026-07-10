const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_DIR = process.env.OBSIDIAN_AGENT_SKILL_CONFIG_DIR
  || path.join(os.homedir(), '.obsidian-agent-skill');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function writeConfig(obj) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

module.exports = { CONFIG_DIR, CONFIG_FILE, readConfig, writeConfig };

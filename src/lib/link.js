const fs = require('fs');
const path = require('path');

function removeStaleLink(linkPath) {
  if (process.platform === 'win32') {
    fs.rmdirSync(linkPath);
  } else {
    fs.unlinkSync(linkPath);
  }
}

function createLink(target, linkPath) {
  const absoluteTarget = path.resolve(target);

  let linkStat = null;
  try {
    linkStat = fs.lstatSync(linkPath);
  } catch (err) {
    linkStat = null;
  }

  if (linkStat) {
    if (!linkStat.isSymbolicLink()) {
      console.warn(
        `Warning: ${linkPath} already exists and is a real file/directory, not a link. Leaving it untouched — remove it manually if you want obsidian-agent-skill to manage it.`
      );
      return;
    }

    let currentTarget = null;
    try {
      currentTarget = path.resolve(fs.readlinkSync(linkPath));
    } catch (err) {
      currentTarget = null;
    }

    if (currentTarget === absoluteTarget) {
      console.log(`Already linked: ${linkPath}`);
      return;
    }

    console.log(`Relinking ${linkPath} (was -> ${currentTarget || 'unknown/broken'}) to -> ${absoluteTarget}`);
    try {
      removeStaleLink(linkPath);
    } catch (err) {
      console.error(`Failed to remove stale link at ${linkPath}`);
      console.error(err.message);
      process.exit(1);
    }
  }

  try {
    if (process.platform === 'win32') {
      fs.symlinkSync(absoluteTarget, linkPath, 'junction');
    } else {
      fs.symlinkSync(absoluteTarget, linkPath, 'dir');
    }
    console.log(`Linked ${linkPath} -> ${absoluteTarget}`);
  } catch (err) {
    console.error(`Failed to link ${linkPath} -> ${absoluteTarget}`);
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { createLink };

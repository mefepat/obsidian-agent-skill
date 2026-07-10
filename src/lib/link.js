const fs = require('fs');
const path = require('path');

function createLink(target, linkPath) {
  if (fs.existsSync(linkPath)) {
    console.log(`Already linked: ${linkPath}`);
    return;
  }
  const absoluteTarget = path.resolve(target);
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

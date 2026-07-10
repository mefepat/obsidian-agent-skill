const path = require('path');
const pkg = require('../../package.json');

const kiremit = '\x1b[38;2;196;104;73m';
const reset = '\x1b[0m';

const logo = `
 ██████╗  █████╗ ████████╗ ██████╗██╗  ██╗
 ██╔══██╗██╔══██╗╚══██╔══╝██╔════╝██║  ██║
 ██████╔╝███████║   ██║   ██║     ███████║
 ██╔═══╝ ██╔══██║   ██║   ██║     ██╔══██║
 ██║     ██║  ██║   ██║   ╚██████╗██║  ██║
 ╚═╝     ╚═╝  ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝

   █████╗ ██╗   ██╗████████╗ ██████╗ ███╗   ███╗ █████╗ ████████╗██╗ ██████╗ ███╗   ██╗
  ██╔══██╗██║   ██║╚══██╔══╝██╔═══██╗████╗ ████║██╔══██╗╚══██╔══╝██║██╔═══██╗████╗  ██║
  ███████║██║   ██║   ██║   ██║   ██║██╔████╔██║███████║   ██║   ██║██║   ██║██╔██╗ ██║
  ██╔══██║██║   ██║   ██║   ██║   ██║██║╚██╔╝██║██╔══██║   ██║   ██║██║   ██║██║╚██╗██║
  ██║  ██║╚██████╔╝   ██║   ╚██████╔╝██║ ╚═╝ ██║██║  ██║   ██║   ██║╚██████╔╝██║ ╚████║
  ╚═╝  ╚═╝ ╚═════╝    ╚═╝    ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝   ╚═╝   ╚═╝ ╚═════╝ ╚═╝  ╚═══╝
`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function printBrand() {
  if (!process.stdout.isTTY) {
    console.log(`PATCH AUTOMATION | Obsidian Agent Skill CLI v${pkg.version}`);
    return;
  }

  const lines = logo.split('\n');
  for (const line of lines) {
    console.log(kiremit + line + reset);
    await sleep(40);
  }

  console.log(kiremit + `     Obsidian Agent Skill CLI v${pkg.version}` + reset);
  console.log(kiremit + '     Website: www.patchtr.com | Email: info@patchtr.com' + reset);
  console.log('');
}

async function animateStep(description, actionFn) {
  if (!process.stdout.isTTY) {
    console.log(`  ..  ${description}`);
    const result = await actionFn();
    console.log(`  ✔   ${description}`);
    return result;
  }

  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  let i = 0;

  process.stdout.write(`  \x1b[33m${frames[0]}\x1b[0m  ${description}`);

  const interval = setInterval(() => {
    i = (i + 1) % frames.length;
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    process.stdout.write(`  \x1b[33m${frames[i]}\x1b[0m  ${description}`);
  }, 80);

  try {
    // Add a minimum visual duration (600ms) for aesthetic appeal
    const [result] = await Promise.all([
      actionFn(),
      sleep(600)
    ]);
    clearInterval(interval);
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    console.log(`  \x1b[32m✔\x1b[0m  ${description}`);
    return result;
  } catch (err) {
    clearInterval(interval);
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    console.log(`  \x1b[31m✖\x1b[0m  ${description}`);
    throw err;
  }
}

module.exports = {
  printBrand,
  animateStep
};

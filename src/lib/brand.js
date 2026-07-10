const path = require('path');
const pkg = require('../../package.json');

const purple = '\x1b[38;2;179;157;219m';
const kiremit = '\x1b[38;2;196;104;73m';
const gray = '\x1b[90m';
const reset = '\x1b[0m';

const skillName = `
  ██████╗ ██████╗ ███████╗██╗██████╗ ██╗ █████╗ ███╗   ██╗
 ██╔═══██╗██╔══██╗██╔════╝██║██╔══██╗██║██╔══██╗████╗  ██║
 ██║   ██║██████╔╝███████╗██║██║  ██║██║███████║██╔██╗ ██║
 ██║   ██║██╔══██╗╚════██║██║██║  ██║██║██╔══██║██║╚██╗██║
 ╚██████╔╝██████╔╝███████║██║██████╔╝██║██║  ██║██║ ╚████║
  ╚═════╝ ╚═════╝ ╚══════╝╚═╝╚═════╝ ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝

    █████╗  ██████╗ ███████╗███╗   ██╗████████╗
   ██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝
   ███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║   
   ██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   
   ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║   
   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   

   ███████╗██╗  ██╗██╗██╗     ██╗     
   ██╔════╝██║ █╔╝ █╔╝██║     ██║     
   ███████╗█████  ██╔╝██║     ██║     
   ╚════██║██╔═██╗██╔╝██║     ██║     
   ███████║██║  ██╗██║███████╗███████╗
   ╚══════╝╚═╝  ╚═╝╚═╝╚══════╝╚══════╝
`;

const patchLogo = `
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
    console.log(`OBSIDIAN AGENT SKILL v${pkg.version}`);
    return;
  }

  const skillLines = skillName.split('\n');
  for (const line of skillLines) {
    console.log(purple + line + reset);
    await sleep(25);
  }
  console.log(gray + `     Obsidian Agent Skill CLI v${pkg.version}` + reset);
  console.log('');
}

async function printSuccessBrand() {
  if (!process.stdout.isTTY) {
    console.log(`by PATCH AUTOMATION`);
    return;
  }

  const lines = patchLogo.split('\n');
  for (const line of lines) {
    console.log(kiremit + line + reset);
    await sleep(25);
  }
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

  // Intercept concurrent logs to prevent animation glitching
  const originalLog = console.log;
  const originalError = console.error;
  const interceptedLogs = [];
  
  console.log = (...args) => interceptedLogs.push({ type: 'log', args });
  console.error = (...args) => interceptedLogs.push({ type: 'error', args });

  try {
    // Add a minimum visual duration (600ms) for aesthetic appeal
    const [result] = await Promise.all([
      actionFn(),
      sleep(600)
    ]);
    
    clearInterval(interval);
    
    // Restore original logs
    console.log = originalLog;
    console.error = originalError;

    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    console.log(`  \x1b[32m✔\x1b[0m  ${description}`);
    
    // Replay intercepted logs
    for (const logItem of interceptedLogs) {
      if (logItem.type === 'log') {
        console.log(...logItem.args);
      } else {
        console.error(...logItem.args);
      }
    }
    
    return result;
  } catch (err) {
    clearInterval(interval);
    
    console.log = originalLog;
    console.error = originalError;
    
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    console.log(`  \x1b[31m✖\x1b[0m  ${description}`);
    
    for (const logItem of interceptedLogs) {
      if (logItem.type === 'log') {
        console.log(...logItem.args);
      } else {
        console.error(...logItem.args);
      }
    }
    
    throw err;
  }
}

module.exports = {
  printBrand,
  printSuccessBrand,
  animateStep
};

const { Command } = require('commander');
const initCommand = require('./commands/init');
const configCommand = require('./commands/config');

const program = new Command();

program
  .name('obsidian-agent-skill')
  .description('Give your AI coding agent a persistent, human-readable memory in Obsidian.');

program
  .command('init')
  .description('Link this project to your Obsidian vault and wire up agent instructions')
  .option('--vault <path>', 'set the Obsidian vault path for this run')
  .action(async (options) => {
    await initCommand.run(options);
  });

program
  .command('config')
  .description('View or set the Obsidian vault path')
  .option('--vault <path>', 'set the Obsidian vault path')
  .action(async (options) => {
    await configCommand.run(options);
  });

program.parse(process.argv);

module.exports = program;

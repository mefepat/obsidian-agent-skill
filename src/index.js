const { Command } = require('commander');
const configCommand = require('./commands/config');

const program = new Command();

program
  .name('obsidian-agent-skill')
  .description('Give your AI coding agent a persistent, human-readable memory in Obsidian.');

program
  .command('config')
  .description('View or set the Obsidian vault path')
  .option('--vault <path>', 'set the Obsidian vault path')
  .action((options) => {
    configCommand.run(options);
  });

program.parse(process.argv);

module.exports = program;

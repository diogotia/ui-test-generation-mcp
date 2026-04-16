import { program } from 'commander';
import { packageJSON } from '../../utils/package.js';
import { start } from './transport.js';

const SERVER_NAME = 'qa-testing-prompts-mcp';

program
  .version('Version ' + packageJSON.version)
  .name(SERVER_NAME)
  .option('--host <host>', 'host to bind server to. Default is localhost.')
  .option('--port <port>', 'port to listen on for SSE transport.')
  .action(async (options) => {
    const port = options.port ? Number(options.port) : undefined;
    if (options.port && Number.isNaN(port)) {
      throw new Error('Invalid --port value, must be a number');
    }

    await start(
      { name: SERVER_NAME, version: packageJSON.version },
      {
        host: options.host,
        port,
      }
    );
  });

void program.parseAsync(process.argv);

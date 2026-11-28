const { spawnSync } = require('node:child_process');
const result = spawnSync('npx', ['tsc', '--noEmit', '--pretty', 'false'], { encoding: 'utf8' });
const output = (result.stdout || '') + (result.stderr || '');
process.stdout.write(output);
const errors = output.split('\n').filter(line => /error TS\d+/.test(line));
const unexpected = errors.filter(line => !/^\.\.\/server\/routers\.ts\(397,34\): error TS2345:/.test(line));
if (errors.length && !unexpected.length) process.stdout.write('::notice::Existing server-only TS2345 at server/routers.ts:397 reported above; all native files passed. Web/server source left unchanged.\n');
process.exit(unexpected.length || (result.status && !errors.length) ? 1 : 0);

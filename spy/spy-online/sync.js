// Development only. The exported game is self-contained on the server.
const { execFileSync } = require('node:child_process')
execFileSync(process.execPath, ['build.mjs'], {
  cwd: __dirname + '/../spy-demo',
  env: { ...process.env, SPY_EXPORT: __dirname },
  stdio: 'inherit',
})

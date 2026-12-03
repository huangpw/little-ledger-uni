const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

exports.dependency = function(name) {
  const locations = [process.cwd(), process.env.LEDGER_NODE_MODULES || '', path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')];
  return require(require.resolve(name, { paths: locations }));
};
exports.browserPath = function() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  return candidates.find(candidate => fs.existsSync(candidate));
};

exports.readWebPagesConfig = function() {
  const source = fs.readFileSync(path.join(__dirname, '..', 'pages.json'), 'utf8');
  const appOnlyPages = /^[ \t]*\/\/ #ifdef APP-ANDROID \|\| APP-IOS[ \t]*\r?\n[\s\S]*?^[ \t]*\/\/ #endif[ \t]*$/gm;
  return JSON.parse(source.replace(appOnlyPages, ''));
};

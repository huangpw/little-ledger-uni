const fs = require('node:fs');
const path = require('node:path');
const PAGE_SPACE = 12;
const CARD_SPACE = 12;
const policyPath = path.join(__dirname, 'spacing-policy.json');

exports.applyPageSpacing = function(source, key) {
  if (!fs.existsSync(policyPath)) return source;
  const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'))[key];
  if (!policy) return source;
  for (const [name, properties] of Object.entries(policy.rules)) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rule = new RegExp('(\\.' + escaped + '\\s*\\{)([^}]*)(\\})');
    source = source.replace(rule, (_, open, body, close) => {
      for (const [property, token] of Object.entries(properties)) {
        const value = token === '$page' ? PAGE_SPACE + 'px' : token === '$card' ? CARD_SPACE + 'px' : token;
        body = body.replace(new RegExp('(^|[;\\n])\\s*' + property + '\\s*:[^;]+;', 'g'), '$1');
        body += '\n  ' + property + ': ' + value + ';';
      }
      return open + body + '\n' + close;
    });
  }
  // The navbar owns its placeholder; the page content now owns the 12px top gutter.
  if (policy.main) {
    const opening = new RegExp('(<view\\b[^>]*class="' + policy.main + '"[^>]*?) style="padding-top: 0px;"');
    source = source.replace(opening, '$1');
  }
  return source.replace(/[ \t]+$/gm, '');
};
exports.PAGE_SPACE = PAGE_SPACE;
exports.CARD_SPACE = CARD_SPACE;

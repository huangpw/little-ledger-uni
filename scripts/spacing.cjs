const fs = require('node:fs');
const path = require('node:path');
const { normalizeStyleDimensions } = require('./style-units.cjs');
const PAGE_SPACE_RPX = 24;
const CARD_SPACE_RPX = 24;
const policyPath = path.join(__dirname, 'spacing-policy.json');

exports.applyPageSpacing = function(source, key) {
  if (!fs.existsSync(policyPath)) return normalizeStyleDimensions(source);
  const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'))[key];
  if (!policy) return normalizeStyleDimensions(source);
  for (const [name, { selector, ...properties }] of Object.entries(policy.rules)) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rule = new RegExp('(\\.' + escaped + '\\s*\\{)([^}]*)(\\})');
    source = source.replace(rule, (_, open, body, close) => {
      for (const [property, token] of Object.entries(properties)) {
        const value = token === '$page' ? PAGE_SPACE_RPX + 'rpx' : token === '$card' ? CARD_SPACE_RPX + 'rpx' : token;
        body = body.replace(new RegExp('(^|[;\\n])\\s*' + property + '\\s*:[^;]+;', 'g'), '$1');
        body += '\n  ' + property + ': ' + value + ';';
      }
      return open + body + '\n' + close;
    });
  }
  // The navbar owns its placeholder; the page content adds its own top gutter.
  if (policy.main) {
    const opening = new RegExp('(<view\\b[^>]*class="' + policy.main + '"[^>]*?) style="padding-top: 0rpx;"');
    source = source.replace(opening, '$1');
  }
  return normalizeStyleDimensions(source).replace(/[ \t]+$/gm, '');
};
exports.PAGE_SPACE_RPX = PAGE_SPACE_RPX;
exports.CARD_SPACE_RPX = CARD_SPACE_RPX;

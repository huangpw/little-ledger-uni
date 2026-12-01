const fs = require('node:fs');
const path = require('node:path');
const { applyPageSpacing } = require('./spacing.cjs');
const { useNativeRecordInput } = require('./native-record-input.cjs');

function removeView(template, className) {
  const opening = new RegExp('<view\\b[^>]*class="' + className + '"[^>]*>').exec(template);
  if (!opening) throw new Error('Missing record section: ' + className);
  let depth = 0;
  const tags = template.slice(opening.index).matchAll(/<\/?view\b[^>]*>/g);
  for (const tag of tags) {
    depth += tag[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return template.slice(0, opening.index) + template.slice(opening.index + tag.index + tag[0].length);
  }
  throw new Error('Unclosed record section: ' + className);
}

exports.writeRecordComponent = function(root, id, mode, component, source) {
  let template = source.match(/<template>([\s\S]*?)<\/template>/)[1].replace(/<\/?page-shell>/g, '').trim();
  template = removeView(template, 's' + id + '-2');
  template = removeView(template, 's' + id + (id === 21 ? '-16' : '-15'));
  template = template.replace(/ :style="\{ paddingTop: \(108 \+ safeTopRpx\) \+ 'rpx' \}"/g, '');
  let script = source.match(/<script setup lang="uts">([\s\S]*?)<\/script>/)[1];
  script = script.replace(/^import \{ safeInsetRpx \}.*;\n|^const safeTopRpx .*;\n/gm, '');
  script = script.replace(/^import (?:PageShell|BillList|AddList).*;\n/gm, '');
  script = script.replace(/^import \{ selectedTransaction.*;\n/gm, '').replace(/^function formatMoney.*\n/gm, '');
  script = script.replace("import { ref, computed, onMounted }", "import { ref, onMounted }");
  script = script.replace(/const \{[^\n]+\} = useLedgerScreen\(/, 'const { dispatch, amountDisplay, choiceStyle } = useLedgerScreen(');
  // Keep the original forms and keypad, but remove the obsolete page-navigation handlers.
  const actions = JSON.parse(script.match(/const actions: string\[\] = (.*);/)[1]);
  const labels = JSON.parse(script.match(/const labels: string\[\] = (.*);/)[1]);
  const indexes = [...new Set([...template.matchAll(/tap\((\d+)\)/g)].map(m => Number(m[1])))];
  template = template.replace(/tap\((\d+)\)/g, (_, index) => 'tap(' + indexes.indexOf(Number(index)) + ')');
  script = script.replace(/const actions: string\[\] = .*;/, 'const actions: string[] = ' + JSON.stringify(indexes.map(index => actions[index])) + ';');
  script = script.replace(/const labels: string\[\] = .*;/, 'const labels: string[] = ' + JSON.stringify(indexes.map(index => labels[index])) + ';');
  const used = new Set([...template.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)));
  let css = source.match(/<style>([\s\S]*?)<\/style>/)[1];
  css = css.replace(/\.([\w-]+)\s*\{[^}]*\}/g, (rule, name) => {
    if (!used.has(name)) return '';
    if (name === 's' + id + '-1' || name === 's' + id + '-13') return rule.replace(/\s*(?:min-height|padding-top):[^;]+;/g, '');
    return rule;
  }).replace(/\n{3,}/g, '\n\n');
  // Style isolation 2.0 isolates components by default; these components reference
  // global classes (symbol and h-row), so opt into app scope.
  script = script.replace(/^(import[^\n]*\n)+/, m => m + 'defineOptions({ styleIsolation: \'app\' });\n');
  const output = '<!-- ' + mode + ': content of the shared record page. -->\n<template>\n' + template + '\n</template>\n<script setup lang="uts">\n' + script.trim() + '\n</script>\n<style>\n' + css.trim() + '\n</style>\n';
  const target = path.join(root, component);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, applyPageSpacing(useNativeRecordInput(output, id).replace(/[ \t]+$/gm, ''), component));
  return target;
};

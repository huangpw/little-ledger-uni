/** Keep the design keypad as a comment; edit amounts through the native input. */
exports.useNativeRecordInput = function(source, id) {
  if (source.includes('class="ledger-record-amount-input"')) return source;
  const prefix = 's' + id + '-';
  const amountClass = prefix + (id === 21 ? '49' : '45');
  const keypadClass = prefix + (id === 21 ? '210' : id === 17 ? '176' : '126');
  const opening = new RegExp('<view\\b[^>]*class="' + keypadClass + '"[^>]*>').exec(source);
  if (!opening) throw new Error('Missing keypad ' + keypadClass);
  let depth = 0, end = -1;
  for (const tag of source.slice(opening.index).matchAll(/<\/?view\b[^>]*>/g)) {
    depth += tag[0].startsWith('</') ? -1 : 1;
    if (depth === 0) { end = opening.index + tag.index + tag[0].length; break; }
  }
  if (end < 0) throw new Error('Unclosed keypad');
  const keypad = source.slice(opening.index, end);
  const label = id === 17 ? '保存收入' : id === 18 ? '保存转账' : '保存支出';
  const replacement = '<!-- 自定义数字键盘已停用，金额输入使用系统输入法。\n' + keypad + '\n-->\n' +
    '<view class="ledger-record-submit" hover-class="ledger-record-submit-pressed" @tap="submitRecord"><text class="ledger-record-submit-label">' + label + '</text></view>';
  source = source.slice(0, opening.index) + replacement + source.slice(end);
  source = source.replace(new RegExp('<text\\b[^>]*class="' + amountClass + '"[^>]*>[\\s\\S]*?<\\/text>'),
    '<input class="ledger-record-amount-input" v-model="amount" type="digit" :maxlength="13" placeholder="0.00" confirm-type="done" :adjust-position="true" :cursor-spacing="24" @confirm="dismissKeyboard" />');
  const caret = prefix + (id === 21 ? '51' : '47');
  source = source.replace(new RegExp('<text\\b[^>]*class="' + caret + '"[^>]*><\\/text>'), '');
  source = source.replace('点击数字键盘输入', '点击金额输入');
  source = source.replace('const { dispatch, amountDisplay, choiceStyle }', 'const { dispatch, amount, amountDisplay, choiceStyle }');
  const saveIndex = JSON.parse(source.match(/const actions\s*:\s*string\[\]\s*=\s*(.*);/)[1]).indexOf('save:record');
  if (saveIndex < 0) throw new Error('Missing save action');
  source = source.replace('</script>', '\nfunction dismissKeyboard() {\n  uni.hideKeyboard();\n}\nfunction submitRecord() {\n  dismissKeyboard();\n  tap(' + saveIndex + ');\n}\n</script>');
  // Existing clear controls should edit the amount, not show the old placeholder toast.
  if (id !== 21) source = source.replace(/(@tap.stop=")tap\(0\)("[^>]*data-design-id="btn-quick-clear")/, '$1amount = \'\'$2');
  source = source.replace('</style>', `
.s${id}-${id === 21 ? 46 : 42} { align-items: center; }
.ledger-record-amount-input {
  flex: 1;
  min-width: 0;
  height: 52px;
  font-family: LedgerNumbers;
  font-size: 28px;
  font-weight: 700;
  color: ${id === 21 ? '#191c1e' : '#006a42'};
  margin-left: 4px;
}
.ledger-record-submit {
  height: 48px;
  margin-top: 0;
  border-radius: 12px;
  background-color: #006a42;
  align-items: center;
  justify-content: center;
}
.ledger-record-submit-label { font-size: 16px; font-weight: 600; color: #ffffff; }
.ledger-record-submit-pressed { opacity: 0.8; }
</style>`);
  return source;
};

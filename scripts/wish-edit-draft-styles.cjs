const { parse } = require('vue/compiler-sfc');
const postcss = require('postcss');

// The design IDs are consumed by the layout and spacing passes before this rewrite.
// One representative names each group of identical rules in the wish editor draft.
const names = {
  '1': 'page',
  '2': 'page-stack',
  '12': 'avatar-box',
  '13': 'avatar',
  '14': 'content',
  '15': 'form',
  '16': 'cover-card',
  '17': 'heading',
  '18': 'heading-label',
  '19': 'cover-icon',
  '21': 'cover-title',
  '23': 'muted',
  '25': 'link-field',
  '26': 'link-icon',
  '28': 'link-input',
  '29': 'recognize',
  '30': 'recognize-icon',
  '32': 'recognize-label',
  '34': 'cover-row',
  '35': 'cover-preview',
  '36': 'cover-image',
  '37': 'cover-empty',
  '38': 'upload-box',
  '39': 'upload-icon',
  '41': 'upload-label',
  '43': 'upload-hint',
  '45': 'gallery',
  '46': 'gallery-title',
  '48': 'gallery-grid',
  '50': 'tile-image',
  '51': 'tile-overlay',
  'raw-52': 'tile-label',
  '65': 'section',
  '66': 'field-stack',
  '69': 'required-label',
  '71': 'required',
  '75': 'name-field',
  '76': 'name-input',
  '77': 'field-group',
  '78': 'field-heading',
  'raw-79': 'field-label',
  '80': 'choice-grid',
  '82': 'category-on-icon',
  '84': 'category-on-label',
  '87': 'category-icon',
  '89': 'category-label',
  '116': 'priority-on-icon',
  '118': 'priority-on-label',
  '120': 'priority-on-hint',
  '123': 'priority-icon',
  '125': 'priority-label',
  '127': 'hint',
  '146': 'target-field',
  '147': 'target-currency',
  '149': 'target-input',
  '156': 'fund-field',
  '157': 'fund-currency',
  '159': 'fund-input',
  '163': 'plan-icon-box',
  '164': 'plan-icon',
  '166': 'plan-title',
  '168': 'plan-badge',
  '170': 'plan-tabs',
  'raw-172': 'tab-on-label',
  'raw-174': 'tab-label',
  '175': 'plan-results',
  '179': 'gap-amount',
  '181': 'monthly-row',
  '184': 'monthly-amount',
  '186': 'progress',
  '187': 'progress-head',
  '190': 'duration',
  '192': 'progress-track',
  '193': 'progress-fill',
  '194': 'tip',
  '195': 'tip-icon-box',
  '196': 'tip-icon',
  '198': 'tip-text',
  '206': 'tip-highlight',
  '212': 'switch-copy',
  '213': 'switch-title',
  '217': 'switch',
  '219': 'divider',
  '220': 'settings-row',
  '229': 'note-stack',
  'raw-232': 'note-label',
  '235': 'note-field',
  '236': 'note-icon',
  '238': 'note-input',
  '239': 'submit-block',
  '240': 'submit',
  '241': 'submit-icon',
  '243': 'submit-label',
  '245': 'footnote',
  '246': 'footnote-icon'
};

const variants = [
  { name: 'tile', members: { '49': 'tile-spaced', '53': '' } },
  { name: 'category-choice', members: { '81': 'choice-selected', '86': 'choice-spaced', '106': 'choice-last' } },
  { name: 'priority-choice', members: { '115': 'choice-selected', '122': 'choice-spaced', '129': 'choice-last' } },
  { name: 'plan-tab', members: { '171': 'tab-selected', '173': '' } }
];

const designClass = /^s29-(?:raw-)?\d+$/;
const prefix = name => 'wish-' + name;
const declarationKey = node => JSON.stringify([node.prop, node.value, node.important === true]);
const declarationsKey = nodes => JSON.stringify(nodes.map(declarationKey));

function visitElements(node, visit) {
  if (node.type === 1) visit(node);
  if (Array.isArray(node.children)) node.children.forEach(child => visitElements(child, visit));
}

function formatRule(name, declarations) {
  return `.${name} {\n${declarations.map(declaration => `  ${declaration.toString()};`).join('\n')}\n}`;
}

exports.refactorWishEditDraftStyles = function(source) {
  const { descriptor, errors } = parse(source);
  if (errors.length || !descriptor.template || descriptor.styles.length !== 1) {
    throw new Error('Expected a valid wish editor template and one style block');
  }
  const style = descriptor.styles[0];
  const css = postcss.parse(style.content);
  const references = [];
  const used = new Set();
  visitElements(descriptor.template.ast, element => {
    const attribute = element.props.find(prop => prop.type === 6 && prop.name === 'class');
    if (!attribute?.value) return;
    const tokens = attribute.value.content.trim().split(/\s+/);
    if (!tokens.some(token => designClass.test(token))) return;
    references.push({ tokens, start: attribute.loc.start.offset, end: attribute.loc.end.offset });
    tokens.filter(token => designClass.test(token)).forEach(token => used.add(token));
  });

  const rules = new Map();
  const preserved = [];
  for (const rule of css.nodes) {
    const token = rule.type === 'rule' ? rule.selector.slice(1) : '';
    if (rule.type === 'rule' && rule.selector === '.s29-base') continue;
    if (!designClass.test(token)) {
      preserved.push(rule.toString());
      continue;
    }
    if (!used.has(token)) continue;
    if (rules.has(token) || rule.nodes.some(node => node.type !== 'decl')) {
      throw new Error(`Expected one flat declaration rule for ${token}`);
    }
    rules.set(token, rule);
  }

  const classNamesByRule = new Map();
  const outputRules = new Map();
  function registerRule(name, declarations) {
    const existing = outputRules.get(name);
    if (existing && declarationsKey(existing) !== declarationsKey(declarations)) {
      throw new Error(`Conflicting declarations for ${name}`);
    }
    outputRules.set(name, declarations);
  }

  for (const { name, members } of variants) {
    const entries = Object.entries(members).map(([id, modifier]) => [rules.get(`s29-${id}`), modifier]);
    if (entries.some(([rule]) => rule == null)) throw new Error(`Missing variant for ${name}`);
    const [first] = entries[0];
    const shared = first.nodes.filter(declaration => entries.every(([rule]) =>
      rule.nodes.some(candidate => declarationKey(candidate) === declarationKey(declaration))
    ));
    const sharedKeys = new Set(shared.map(declarationKey));
    const base = prefix(name);
    registerRule(base, shared);
    for (const [rule, modifier] of entries) {
      const difference = rule.nodes.filter(declaration => !sharedKeys.has(declarationKey(declaration)));
      const classes = [base];
      if (difference.length > 0) {
        if (!modifier) throw new Error(`Missing modifier for ${rule.selector}`);
        classes.push(prefix(modifier));
        registerRule(prefix(modifier), difference);
      }
      classNamesByRule.set(declarationsKey(rule.nodes), classes);
    }
  }

  for (const [id, name] of Object.entries(names)) {
    const rule = rules.get(`s29-${id}`);
    if (!rule) continue;
    const key = declarationsKey(rule.nodes);
    if (classNamesByRule.has(key)) throw new Error(`Duplicate name mapping for ${rule.selector}`);
    classNamesByRule.set(key, [prefix(name)]);
    registerRule(prefix(name), rule.nodes);
  }

  const namesByToken = new Map();
  for (const token of used) {
    const rule = rules.get(token);
    const classes = rule && classNamesByRule.get(declarationsKey(rule.nodes));
    if (!classes) throw new Error(`Missing semantic class for ${token}`);
    const before = rule.nodes.map(declarationKey).sort();
    const after = classes.flatMap(name => outputRules.get(name).map(declarationKey)).sort();
    if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error(`Declarations changed for ${token}`);
    namesByToken.set(token, classes);
  }

  const rewrittenCss = [...preserved, ...Array.from(outputRules, ([name, declarations]) => formatRule(name, declarations))].join('\n\n');
  let result = source.slice(0, style.loc.start.offset) + '\n' + rewrittenCss + '\n' + source.slice(style.loc.end.offset);
  for (const { tokens, start, end } of references.reverse()) {
    const classes = tokens.flatMap(token => namesByToken.get(token) ?? [token]);
    result = result.slice(0, start) + `class="${classes.join(' ')}"` + result.slice(end);
  }
  return result;
};

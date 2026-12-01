const fs = require('node:fs');
const path = require('node:path');
const { babelParse, parse } = require('vue/compiler-sfc');
const postcss = require('postcss');
const { invalidStyleDimensions } = require('./style-units.cjs');

const root = path.resolve(__dirname, '..');
const className = /^[a-z]+(?:-[a-z]+)*$/;
const classSelector = /\.([\w-]+)/g;
const errors = [];

function checkDimensions(source, label) {
  const invalid = invalidStyleDimensions(source);
  if (invalid.length) errors.push(label + ' 尺寸须使用偶数 rpx ' + [...new Set(invalid)].join(', '));
}

function read(relativePath) {
  const filename = path.join(root, relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const { descriptor, errors: parseErrors } = parse(source, { filename: relativePath });
  for (const error of parseErrors) errors.push(relativePath + ' ' + (error.message || error));
  const defined = new Set();
  for (const { content, src } of descriptor.styles) {
    const stylesheet = src ? path.resolve(path.dirname(filename), src) : filename;
    const css = src ? fs.readFileSync(stylesheet, 'utf8') : content;
    checkDimensions(css, path.relative(root, stylesheet));
    postcss.parse(css, { from: stylesheet }).walkRules(rule => {
      for (const [, name] of rule.selector.matchAll(classSelector)) {
        defined.add(name);
        if (!className.test(name)) errors.push(path.relative(root, stylesheet) + ' 类名须使用小写字母和短横线 ' + name);
      }
    });
  }
  return { defined, template: descriptor.template?.ast };
}

function visit(node, check) {
  if (node.type === 1) check(node);
  if (Array.isArray(node.children)) node.children.forEach(child => visit(child, check));
}

function classValues(expression, label) {
  if (expression.type === 'StringLiteral') return [expression.value];
  if (expression.type === 'ConditionalExpression') {
    return [...classValues(expression.consequent, label), ...classValues(expression.alternate, label)];
  }
  if (expression.type === 'ArrayExpression' || expression.type === 'ObjectExpression') {
    errors.push(label + ' 动态类名须返回单个字符串');
  }
  return [];
}

const globalClasses = read('App.uvue').defined;
checkDimensions(fs.readFileSync(path.join(root, 'uni.scss'), 'utf8'), 'uni.scss');
for (const dir of ['pages', 'pkg', 'components']) {
  const paths = fs.readdirSync(path.join(root, dir), { recursive: true });
  for (const file of paths.filter(file => file.endsWith('.uvue'))) {
    const relativePath = path.join(dir, file);
    const { defined, template } = read(relativePath);
    if (!template) continue;
    visit(template, node => {
      const label = relativePath + ':' + node.loc.start.line;
      for (const prop of node.props) {
        if (prop.type === 6 && prop.name === 'style') checkDimensions(prop.value?.content || '', label);
        if (prop.type === 7 && prop.name === 'bind' && prop.arg?.content === 'style') {
          const expression = prop.exp?.content || '';
          checkDimensions(expression, label);
          if (/(['"])px\1/.test(expression)) errors.push(label + ' 动态样式须使用 rpx');
        }
      }
      const staticClass = node.props.find(prop => prop.type === 6 && prop.name === 'class');
      const dynamicClass = node.props.find(prop =>
        prop.type === 7 && prop.name === 'bind' && prop.arg?.content === 'class'
      );
      if (staticClass && dynamicClass) errors.push(label + ' 同时设置了静态和动态类名');

      const values = node.props
        .filter(prop => prop.type === 6 && ['class', 'hover-class', 'placeholder-class'].includes(prop.name))
        .map(prop => prop.value?.content || '');
      if (dynamicClass?.exp?.content) {
        const source = '(' + dynamicClass.exp.content + ')';
        const expression = babelParse(source, { plugins: ['typescript'] }).program.body[0].expression;
        values.push(...classValues(expression, label));
      }
      for (const value of values) {
        const name = value.trim();
        if (name === 'none') continue;
        if (!className.test(name)) {
          errors.push(label + ' 预期单个无数字的类名，实际为 ' + value);
        } else if (!defined.has(name) && !globalClasses.has(name)) {
          errors.push(label + ' 未定义类 ' + name);
        }
      }
    });
  }
}

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log('业务页面和组件的类名检查通过');
}

/** Verify every class referenced from templates has a CSS definition somewhere in
 * the project (own file, App.uvue globals, generated shared section). Catches
 * "referenced but never defined" classes like the original .ledger-navbar-fixed.
 * Usage: node scripts/verify-class-refs.cjs  */
const fs = require('node:fs'), path = require('node:path');
const RULE = /\.([A-Za-z0-9_-]+)\s*\{([^}]*)\}/g;
const TOKEN = /^[a-z][a-z0-9-]*$/;
const defined = new Set();
function collect(p) {
	const src = fs.readFileSync(p, 'utf8');
	let m; RULE.lastIndex = 0;
	while ((m = RULE.exec(src))) defined.add(m[1]);
}
function walk(d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, out); else if (/\.(uvue|css|scss)$/.test(e.name)) out.push(p); } return out; }
const files = [...walk('pages'), ...walk('components'), ...walk('uni_modules'), 'App.uvue'].filter(f => fs.existsSync(f));
files.forEach(collect);

let bad = 0;
for (const f of files.filter(p => p.endsWith('.uvue') && (p.startsWith('pages/') || p.startsWith('components/')))) {
	const src = fs.readFileSync(f, 'utf8');
	const tpl = src.slice(src.indexOf('<template>'), src.lastIndexOf('</template>'));
	const used = new Set();
	for (const m of tpl.matchAll(/(^|[\s"'])class="([^"]*)"/g)) for (const t of m[2].split(/\s+/).filter(Boolean)) used.add(t);
	for (const m of tpl.matchAll(/:(?:class)="([^"]*)"/g)) {
		// collect string literals inside the binding expression, then strip punctuation
		for (const lit of m[1].match(/'([^']*)'|"([^"]*)"/g) || []) {
			for (const t of lit.replace(/['":,{}[\]]/g, ' ').split(/\s+/).filter(Boolean)) used.add(t);
		}
	}
	for (const m of tpl.matchAll(/placeholder-class="([^"]*)"/g)) for (const t of m[1].split(/\s+/).filter(Boolean)) used.add(t);
	for (const t of used) {
		if (!TOKEN.test(t)) continue; // skip non class-name tokens (vars, syntax remnants)
		if (!defined.has(t)) { bad++; console.log(path.relative('.', f), '→ 未定义类:', t); }
	}
}
console.log(bad === 0 ? '所有引用的类均有定义 ✔' : bad + ' 个未定义引用');

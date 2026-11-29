/** Deduplicate machine-generated page styles into shared global classes.
 *
 * The design-export generator (generate-pages.cjs) emits one CSS rule per design node,
 * producing thousands of byte-identical rules with meaningless `s{id}-n` class names.
 * This codemod merges rules whose declaration bodies are exactly equivalent (colors are
 * normalized rgb()/rgba() <-> hex, which renders identically) into shared classes that
 * live in App.uvue (the project's proven global-style location for uni-app x).
 *
 * Safety rules:
 * - Only machine-generated class names (^s\d+(-raw)?-\d+$) participate; hand-written
 *   semantic classes (.record-*, .ledger-*, ...) are never renamed or removed.
 * - Protected names keep their original local rule: classes referenced by scripts/*.cjs
 *   (verify-record-tabs locates .s21-1/.s17-1/.s18-1), keys of scripts/spacing-policy.json
 *   (verify-spacing measures them by class name), string literals in :class /
 *   placeholder-class bindings, and exact string literals in the script section
 *   (choiceStyle() first arguments are state keys, not CSS lookups, and are excluded).
 * - Rules whose body appears once stay local and byte-identical.
 * - Per element, the set of effective declarations before and after the rewrite must be
 *   identical; any mismatch aborts the whole run before a single file is written.
 *
 * Re-runnable: after generate-pages.cjs re-scatters styles, run this again.
 * Usage: node scripts/dedupe-styles.cjs
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const MACHINE = /^s\d+(?:-raw)?-\d+$/;
const BEGIN = '/* ==== generated shared styles (scripts/dedupe-styles.cjs) ==== */';
const END = '/* ==== end generated shared styles ==== */';
const TEXT_PROPS = new Set([
	'color', 'font-size', 'font-weight', 'font-family', 'line-height', 'letter-spacing',
	'text-align', 'overflow', 'text-overflow', 'white-space', 'flex-shrink',
	'font-style', 'text-decoration'
]);

function walkUvue(dir, out = []) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, entry.name);
		if (entry.isDirectory()) walkUvue(p, out);
		else if (entry.name.endsWith('.uvue')) out.push(p);
	}
	return out;
}

/* ---- color / value canonicalization (equivalence-only, rendering identical) ---- */
function fixBoxShadow(value) {
	// `color offset-x ...` -> `offset-x ... color`: CSS-equivalent, but the uni-app x
	// Android renderer misparses color-first box-shadow and paints an opaque dark outline.
	const m = value.match(/^(rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b|[a-zA-Z]+)\s+((?:[+-]?[\d.]+[a-z%%]+|0)\s+.+)$/);
	return m ? m[2] + ' ' + m[1] : value;
}
function rgbToHex(inner) {
	if (inner.includes('/')) return null; // slash syntax: keep as-is
	const parts = inner.split(',').map(s => parseFloat(s));
	if (parts.length < 3 || parts.slice(0, 3).some(n => !Number.isFinite(n))) return null;
	const hex = n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
	let out = '#' + hex(parts[0]) + hex(parts[1]) + hex(parts[2]);
	const a = parts.length > 3 ? parts[3] : 1;
	if (Number.isFinite(a) && a < 1) out += hex(Math.round(a * 255));
	return out;
}
function canonValue(value) {
	let v = fixBoxShadow(value);
	v = v.replace(/rgba?\(([^)]*)\)/g, (_, inner) => rgbToHex(inner) ?? _);
	v = v.replace(/#[0-9a-fA-F]{3,8}\b/g, m => m.toLowerCase());
	return v.replace(/\s+/g, ' ').trim();
}
const canonBody = decls => decls.map(d => d.prop + ':' + canonValue(d.value)).sort().join(';');
function parseDecls(body) {
	return body.split(';').map(s => s.trim()).filter(Boolean).map(s => {
		const i = s.indexOf(':');
		return i < 0 ? null : { prop: s.slice(0, i).trim(), value: s.slice(i + 1).trim() };
	}).filter(Boolean);
}

/* ---- static <style> rule parsing ---- */
const RULE_RE = /\.([A-Za-z0-9_-]+)\s*\{([^}]*)\}/g;
function parseStyleBlock(css) {
	const rules = [];
	let m;
	RULE_RE.lastIndex = 0;
	while ((m = RULE_RE.exec(css))) rules.push({ name: m[1], raw: m[0], body: m[2], decls: parseDecls(m[2]) });
	const residue = css.replace(RULE_RE, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
	return { rules, residue, classOnly: residue.length === 0 };
}

/* ---- collect protected class names ---- */
const CLASS_TOKEN = /^[a-z][a-z0-9-]*$/;
// class-like tokens inside a dynamic binding expression (strips quotes/colons/braces/
// operators so `'x': cond ? 'a' : 'b'` yields x, a, b — the colon used to survive and
// break the match, which let the first run delete the tabbar's active-state rules)
function bindingClassTokens(expr) {
	return expr.replace(/['":,{}[\]().!&|=?]/g, ' ').split(/\s+/).filter(t => CLASS_TOKEN.test(t));
}
function dynamicClassRefs(template) {
	const out = new Set();
	for (const m of template.matchAll(/(?::class|hover-class|placeholder-class)="([^"]*)"/g))
		for (const t of bindingClassTokens(m[1])) out.add(t);
	return out;
}
const protectedNames = new Set();
for (const f of fs.readdirSync(path.join(root, 'scripts'))) {
	const p = path.join(root, 'scripts', f);
	if (!/\.(cjs|json)$/.test(f) || f === 'material-symbols.json' || f === 'design-assets.json') continue;
	const text = fs.readFileSync(p, 'utf8');
	if (f === 'spacing-policy.json') {
		const policy = JSON.parse(text);
		for (const entry of Object.values(policy)) {
			for (const name of Object.keys(entry.rules || {})) protectedNames.add(name);
			if (entry.main) protectedNames.add(entry.main);
		}
		continue;
	}
	for (const m of text.matchAll(/\bs\d+(?:-raw)?-\d+\b/g)) protectedNames.add(m[0]);
	for (const m of text.matchAll(/\.([a-z][a-z0-9-]+)/gi)) protectedNames.add(m[1]);
}
protectedNames.delete('ledger'); // from prose like "scripts/dedupe-styles", harmless

/* ---- App.uvue: existing hand-written globals + previously generated shared section ---- */
const appPath = path.join(root, 'App.uvue');
const appSource = fs.readFileSync(appPath, 'utf8');
const appStyle = appSource.match(/<style>([\s\S]*)<\/style>/)[1];
const sharedBegin = appStyle.indexOf(BEGIN);
const sharedEnd = appStyle.indexOf(END);
const appHand = appStyle.slice(0, sharedBegin < 0 ? appStyle.length : sharedBegin);
const appPrev = sharedBegin >= 0 ? appStyle.slice(sharedBegin, sharedEnd + END.length) : '';
const appGlobals = parseStyleBlock(appHand).rules.map(r => r.name);
const sharedMap = new Map(); // bodyKey -> { name, decls, count }
const sharedByName = new Map();
if (appPrev) {
	for (const r of parseStyleBlock(appPrev.slice(BEGIN.length, appPrev.length - END.length)).rules) {
		const key = canonBody(r.decls);
		sharedMap.set(key, { name: r.name, decls: r.decls });
		sharedByName.set(r.name, key);
	}
}

/* ---- pass 1: parse all pages/components, count equivalent bodies ---- */
const files = [...walkUvue(path.join(root, 'pages')), ...walkUvue(path.join(root, 'components'))].sort();
const parsed = [];
for (const file of files) {
	const source = fs.readFileSync(file, 'utf8');
	const tplStart = source.indexOf('<template>');
	const tplStop = source.lastIndexOf('</template>');
	const styleMatch = source.match(/<style>([\s\S]*?)<\/style>/);
	const rel = path.relative(root, file);
	if (!styleMatch) { parsed.push({ file, rel, source, template: source.slice(tplStart, tplStop + 11), styleText: null, rules: [] }); continue; }
	const { rules, classOnly } = parseStyleBlock(styleMatch[1]);
	if (!classOnly) { console.log('SKIP (non-class selectors):', rel); parsed.push({ file, rel, source, template: source.slice(tplStart, tplStop + 11), styleText: null, rules: [] }); continue; }
	parsed.push({ file, rel, source, template: source.slice(tplStart, tplStop + 11), styleText: styleMatch[0], rules });
}

for (const item of parsed) {
	// per-file protection: tokens inside :class / hover-class / placeholder-class bindings and script strings
	item.protectedHere = dynamicClassRefs(item.template);
	for (const token of item.protectedHere) {
		if (!item.rules.some(r => r.name === token)) item.protectedHere.delete(token);
	}
	const script = item.source.slice(item.source.indexOf('<script'), item.source.lastIndexOf('</script>'));
	const scriptScan = script.replace(/choiceStyle\(\s*(&quot;|")[^"&]*(&quot;|")/g, '$1$2');
	for (const lit of scriptScan.match(/(&quot;|")\s*(s\d+(?:-raw)?-\d+)\s*(&quot;|")/g) || []) {
		const name = (lit.match(/s\d+(?:-raw)?-\d+/) || [])[0];
		if (name) item.protectedHere.add(name);
	}
	item.eligible = item.rules.filter(r => MACHINE.test(r.name) && !protectedNames.has(r.name) && !item.protectedHere.has(r.name) && r.decls.length > 0);
	for (const r of item.eligible) {
		const key = canonBody(r.decls);
		if (!sharedMap.has(key)) sharedMap.set(key, { name: null, decls: r.decls, first: r });
		const entry = sharedMap.get(key);
		entry.count = (entry.count || 0) + 1;
	}
}

/* ---- assign shared class names (frequency desc; stable order via first-file/decl) ---- */
	let lt = 0, lv = 0;
	for (const name of sharedByName.keys()) {
		const m = name.match(/^l([tv])-(\d+)$/);
		if (m) m[1] === 't' ? (lt = Math.max(lt, +m[2])) : (lv = Math.max(lv, +m[2]));
	}
const pending = [...sharedMap.entries()].filter(([, e]) => !e.name).sort((a, b) => (b[1].count || 0) - (a[1].count || 0));
for (const [key, e] of pending) {
	if ((e.count || 0) < 2) { sharedMap.delete(key); continue; }
	const isText = e.decls.every(d => TEXT_PROPS.has(d.prop));
	e.name = isText ? `lt-${++lt}` : `lv-${++lv}`;
	sharedByName.set(e.name, key);
}

/* ---- pass 2: rewrite templates + styles, verify per-element equivalence ---- */
function classesOf(template) {
	const out = [];
	for (const m of template.matchAll(/(^|[\s"'])class="([^"]*)"/g)) out.push({ attr: m[0], lead: m[1], value: m[2] });
	return out;
}
function tokenBodies(tokens, lookup) {
	return tokens.map(t => lookup.has(t) ? lookup.get(t) : null);
}
let fatal = null, report = [];
const updates = new Map();
for (const item of parsed) {
	if (!item.styleText) continue;
	const local = new Map(); // name -> key
	for (const r of item.rules) local.set(r.name, canonBody(r.decls));
	const lookup = new Map(local);
	for (const [key, e] of sharedMap) if (e.name) lookup.set(e.name, key);
	for (const [i, r] of appGlobals.entries()) lookup.set(r, null); // external, identical both sides

	const elements = classesOf(item.template);
	const renamed = new Map(); // old name -> shared name (per file)
	let tokenRewrites = 0;
	for (const el of elements) {
		const tokens = el.value.split(/\s+/).filter(Boolean);
		const before = tokenBodies(tokens, lookup);
		const after = tokens.map(t => {
			if (MACHINE.test(t) && !protectedNames.has(t) && !item.protectedHere.has(t)) {
				const key = local.get(t);
				if (key && sharedMap.has(key)) return sharedMap.get(key).name;
			}
			return t;
		});
		if (before.some((b, i) => b !== null && lookup.get(after[i]) !== b)) {
			fatal = `${item.rel}: element <class="${el.value}"> -> <class="${after.join(' ')}"> changed effective declarations`;
		}
		if (after.join(' ') !== el.value) tokenRewrites++;
	}
	if (fatal) break;

	// build rewritten template
	let t = item.template;
	for (const el of elements) {
		const tokens = el.value.split(/\s+/).filter(Boolean);
		const mapped = tokens.map(token => {
			if (MACHINE.test(token) && !protectedNames.has(token) && !item.protectedHere.has(token)) {
				const key = local.get(token);
				if (key && sharedMap.has(key)) { renamed.set(token, sharedMap.get(key).name); return sharedMap.get(key).name; }
			}
			return token;
		});
		const next = mapped.join(' ');
		if (next !== el.value) t = t.replace(el.attr, el.lead + 'class="' + next + '"');
	}

	// keep / drop rules
	const usedNames = new Set(classesOf(t).flatMap(el => el.value.split(/\s+/)).filter(Boolean));
	for (const token of dynamicClassRefs(t)) usedNames.add(token);
	const kept = [];
	let dead = 0, toShared = 0;
	for (const r of item.rules) {
		if (renamed.has(r.name)) { toShared++; continue; }
		const unused = !usedNames.has(r.name) && !protectedNames.has(r.name) && !item.protectedHere.has(r.name);
		if (unused) { dead++; continue; }
		kept.push(r.raw.trim().replace(/box-shadow:\s*([^;{}]+);/g, (mm, val) => 'box-shadow: ' + fixBoxShadow(val.trim()) + ';'));
	}
	// coverage assertion: every remaining static token must resolve to a kept rule, a shared class, or an App global
	const defined = new Set([
		...kept.map(r => (r.match(/^\.([A-Za-z0-9_-]+)\s*\{/) || [])[1]).filter(Boolean),
		...sharedByName.keys(), ...appGlobals
	]);
	for (const el of classesOf(t)) {
		for (const token of el.value.split(/\s+/).filter(Boolean)) {
			if (!defined.has(token)) fatal = `${item.rel}: class "${token}" has no definition after rewrite`;
		}
	}
	if (fatal) break;
	updates.set(item.file, {
		rel: item.rel,
		source: item.source,
		template: t,
		styleBlock: kept.length ? '\n<style>\n' + kept.join('\n\n') + '\n</style>\n' : '',
		stats: { rules: item.rules.length, kept: kept.length, dead, toShared, tokenRewrites }
	});
	report.push({ rel: item.rel, ...updates.get(item.file).stats });
}
if (fatal) { console.error('ABORT (no files written):', fatal); process.exit(1); }

/* ---- write pages/components ---- */
for (const [file, u] of updates) {
	const next = u.source.slice(0, u.source.indexOf('<template>')) + u.template
		+ u.source.slice(u.source.lastIndexOf('</template>') + 11).replace(/<style>[\s\S]*?<\/style>/, u.styleBlock);
	if (next !== u.source) fs.writeFileSync(file, next);
}

/* ---- rebuild App.uvue shared section ---- */
const ordered = [...sharedMap.entries()].filter(([, e]) => e.name)
	.sort((a, b) => a[1].name.localeCompare(b[1].name, undefined, { numeric: true }));
const lines = [BEGIN, '/* Merged from byte-identical per-node rules; edit scripts/dedupe-styles.cjs instead. */'];
let lastGroup = '';
for (const [, e] of ordered) {
	const group = e.name.startsWith('lt-') ? 'text' : 'view';
	if (group !== lastGroup) { lines.push('', `/* shared ${group} styles */`); lastGroup = group; }
	// emit the first-seen declaration text verbatim, except box-shadow which is reordered
	// to `offsets color` (uni-app x Android misparses the color-first form)
	const body = e.decls.map(d => `${d.prop}: ${d.prop === 'box-shadow' ? fixBoxShadow(d.value) : d.value};`).join(' ');
	lines.push(`.${e.name} { ${body} }`);
}
lines.push(END);
const section = lines.join('\n');
let nextApp = appSource;
// only treat a non-empty previous section as replaceable; insert fresh sections inside <style>
const prevIndex = appPrev ? nextApp.indexOf(appPrev) : -1;
if (prevIndex >= 0) nextApp = nextApp.slice(0, prevIndex) + section + nextApp.slice(prevIndex + appPrev.length);
else nextApp = nextApp.replace(/<\/style>\s*$/, '\n' + section + '\n</style>\n');
if (nextApp === appSource) console.log('App.uvue unchanged');
else fs.writeFileSync(appPath, nextApp);

/* ---- report ---- */
const before = report.reduce((a, r) => a + r.rules, 0);
const kept = report.reduce((a, r) => a + r.kept, 0);
const dead = report.reduce((a, r) => a + r.dead, 0);
const shared = ordered.length;
let written = 0;
for (const r of report) if (r.rules !== r.kept + r.dead + r.toShared) console.log('NOTE', r.rel, JSON.stringify(r));
console.log(`rules ${before} -> ${kept} local + ${shared} shared (${dead} dead removed, ${before - kept - dead} merged)`);
for (const r of report) {
	if (r.rules !== r.kept) console.log(`  ${r.rel}: ${r.rules} -> ${r.kept} (+${r.toShared} shared, ${r.dead} dead), ${r.tokenRewrites} class refs rewritten`);
	written += r.rules !== r.kept ? 1 : 0;
}
console.log(`files written: ${written}${nextApp !== appSource ? ' + App.uvue' : ''}`);

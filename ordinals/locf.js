// LOCF: TrialPurpleCube's notation after an idea of Eryx Jayakari,
// https://googology.fandom.com/wiki/User_blog:TrialPurpleCube/Definition_of_LOCF, in a form without an offset:
// ψ(ψ_L(L)) is the collapse of the first Ω-fixed point, (0,0,0)(1,1,1)(2,1,1)(3,1,0)(2,0,0) in BMS.
//
// A term is a non-increasing sum of
// - letters L₁ = L < L₂ < L₃ < …, L₀ = 0. Block k is the interval from L_(k-1) up to L_k;
// - cardinals ψ_{L_k}(x), x < L_(k+1), the x-th cardinal of block k: Ω = ψ_L(0), Ω₂ = ψ_L(1), L⁺ = Ω_{L+1} = ψ_{L₂}(0);
// - collapses ψ_κ(y), y < L_k, where κ is ψ_{L_k}(0) or some ψ_{L_k}(w+1). They lie between κ and the cardinal or letter
//   before κ, and ψ_κ(0) is ω times that. ψ is ψ_Ω, and ψ(0) = 1.
// Terms of a lower block are smaller. In a block, cardinals are ordered by x, and collapses with the same κ by y.
//
// Standard form (function standard):
// - ψ_{L_k}(x) is greater than the parts of x below L_k.
// - In ψ_κ(y), y is greater than z for each ψ_ρ(z), ρ ≥ κ, that is seen from κ in y. Seen are the summands of y and, in what
//   is seen and at least κ, those of the argument and the index. In the index of a cardinal of κ's block, the summands that
//   it shares with the index of κ (from the first one on) are left out.
//   If ρ is i blocks above κ, z is compared with y raised by i blocks: L_j becomes L_(j+i), and so do the subscripts of the
//   cardinals and collapses. Terms below the last cardinal of κ's block on the way to ψ_ρ(z) are not raised (see isSmall).
// This replaces the original rule, which has an infinite descent of standard terms (found by Patcail and EricABQ).
//
// The standard terms below Ω are the matrices below (0,0,0)(1,1,1)(2,2,2) in BMS, in the same order: fromBMS turns a matrix
// into its term, and toBMS is the inverse (computer-tested).

const LOCF = (() => {

// a sum is an array of principal terms; each has its plain form as text, which decides equality
const text = x => x.map(p => p.text).join("+") || "0";
const letter = k => ({type: "letter", k, text: "L" + k});
const cardinal = (k, x) => ({type: "cardinal", k, x, text: `ψ_{L${k}}(${text(x)})`});
// ψ_κ(y) for κ = ψ_{L_k}(w+1), or κ = ψ_{L_k}(0) if w is null
function collapse(k, w, y) {
	if (k == 1 && !w) return {type: "collapse", k, w, y, text: y.length ? `ψ(${text(y)})` : "1"};
	return {type: "collapse", k, w, y, text: `ψ_{${cardinal(k, w ? [...w, ONE] : []).text}}(${text(y)})`};
}
const ONE = collapse(1, null, []);
const same = (p, q) => p?.text == q?.text;

const block = p => p.type == "letter" ? p.k + 1 : p.k;

function compareP(p, q) {
	if (same(p, q)) return 0;
	if (block(p) != block(q)) return block(p) - block(q);
	if (p.type == "letter") return -1;
	if (q.type == "letter") return 1;
	const order = (w, x) => w && x ? compare(w, x) : (w ? 1 : 0) - (x ? 1 : 0);
	if (p.type == q.type) return p.type == "cardinal" ? compare(p.x, q.x) : order(p.w, q.w) || compare(p.y, q.y);
	return p.type == "cardinal" ? (order(p.x, q.w) > 0 ? 1 : -1) : (order(p.w, q.x) < 0 ? -1 : 1);
}

function compare(x, y) {
	for (let i = 0; i < x.length && i < y.length; i++) {
		const c = compareP(x[i], y[i]);
		if (c) return c;
	}
	return x.length - y.length;
}

// ---------------------------------------------------------------------------------------------------------------- arithmetic

const from = (x, p) => x.filter(q => compareP(q, p) >= 0); // the summands of x that are at least p
const add = (x, y) => y.length ? [...from(x, y[0]), ...y] : x;
const total = (list, x = []) => list.reduce((x, p) => add(x, [p]), x);
const isFinite = x => x.every(p => same(p, ONE));
const plusOne = x => [...x, ONE];
const onePlus = x => isFinite(x) ? plusOne(x) : x;
const minusOne = x => isFinite(x) ? x.slice(1) : x; // -1 + x
const endsInOne = x => same(x.at(-1), ONE);
const isSuccessor = x => !x.length || endsInOne(x);

// for a collapse: κ, and the cardinal or letter before κ, null for 0
const upper = p => cardinal(p.k, p.w ? plusOne(p.w) : []);
const lower = p => p.w ? cardinal(p.k, p.w) : p.k > 1 ? letter(p.k - 1) : null;
// for a cardinal or letter c, or null for 0: the next cardinal κ, ψ_κ(y), and c·ω^y (ψ(y) for null)
const next = c => !c ? cardinal(1, []) : c.type == "letter" ? cardinal(c.k + 1, []) : cardinal(c.k, plusOne(c.x));
const collapseAfter = (c, y) => !c ? collapse(1, null, y) : collapse(c.type == "letter" ? c.k + 1 : c.k, c.x || null, y);
const times = (c, y) => !y.length ? c || ONE : collapseAfter(c, c ? minusOne(y) : y);

// the summands of y that are at least p = ψ_κ(y), and the others
const split = p => [from(p.y, p), p.y.slice(from(p.y, p).length)];
// log(p) = e and omega(e) = p for p = ω^e
function log(p) {
	if (p.type != "collapse") return [p];
	const [high, low] = split(p);
	if (high.length) return add([collapse(p.k, p.w, high)], low);
	return lower(p) ? add([lower(p)], onePlus(p.y)) : p.y;
}
function omega(e) {
	if (!e.length) return ONE;
	const [p, ...rest] = e;
	if (p.type != "collapse") return times(p, rest);
	const [high, low] = split(p);
	if (high.length && !low.length) return collapse(p.k, p.w, [...high, ...rest]);
	return collapse(p.k, p.w, [...high, ...e]);
}

// ------------------------------------------------------------------------------------------------------------- standard form

// x with everything from the cardinal s on moved up by i blocks
function raise(x, i, s) {
	return x.map(p => {
		if (compareP(p, s) < 0) return p;
		if (p.type == "letter") return letter(p.k + i);
		if (p.type == "cardinal") return cardinal(p.k + i, raise(p.x, i, s));
		return collapse(p.k + i, p.w && raise(p.w, i, s), raise(p.y, i, s));
	});
}

// the parts of x below L_k that are not inside another one
function partsBelow(x, k) {
	return x.flatMap(p => block(p) <= k ? [p] : p.type == "letter" ? [] : partsBelow([...p.w || [], ...p.x || p.y], k));
}

// The summands of the index x of a cardinal in block k come in at steps: those from L_k on together, then the others one by
// one. highPart counts the first ones, sharedPart those that come in at the same steps in the index w.
const highPart = (x, k) => from(x, cardinal(k + 1, [])).length;
function sharedPart(w, x, k) {
	let i = 0;
	while (i < x.length && same(w[i], x[i])) i++;
	return i >= highPart(x, k) && highPart(w, k) == highPart(x, k) ? i : 0;
}

// Whether z < y for the collapses ψ_ρ(z) that are seen from κ in x, a part of y in p = ψ_κ(y). step is the last cardinal of
// κ's block on the way to x, cut off after the summand that x is in; y is raised from there on. In the index of such a
// cardinal, the summands that κ shares with it are not seen.
function isSmall(p, x, step, isIndex) {
	const kappa = upper(p), k = p.k, first = isIndex ? sharedPart(kappa.x, x, k) : 0;
	return x.every((q, i) => {
		if (i < first || compareP(q, p) < 0 || q.type == "letter") return true;
		const s = isIndex ? cardinal(k, x.slice(0, Math.max(i + 1, highPart(x, k)))) : step;
		if (q.type == "cardinal") return isSmall(p, q.x, s, q.k == k);
		if (compare(q.y, q.k == k ? p.y : raise(p.y, q.k - k, s)) >= 0) return false;
		return (!q.w || compareP(upper(q), kappa) <= 0 || isSmall(p, q.w, s, q.k == k)) && isSmall(p, q.y, s, false);
	});
}

function standard(x) {
	return x.every((p, i) => {
		if (i && compareP(x[i - 1], p) < 0) return false;
		if (p.type == "letter") return true;
		if (p.type == "cardinal") {
			return standard(p.x) && !(p.x.length && block(p.x[0]) > p.k + 1) && partsBelow(p.x, p.k).every(q => compareP(q, p) < 0);
		}
		if (p.w && !standard([cardinal(p.k, p.w)]) || !standard(p.y) || p.y.length && block(p.y[0]) > p.k) return false;
		return isSmall(p, p.y, null, false);
	});
}

// ----------------------------------------------------------------------------------------------------- fundamental sequences

// For a principal term p > 1: null if its cofinality is ω. Otherwise p ends in a regular cardinal or a letter r, and low is
// the least principal term on the way to it. ψ_{L_k} binds L_k, and ψ_κ binds the r with κ ≤ low.
function ending(p) {
	if (p.type == "letter") return {r: p, low: p};
	const x = p.x || p.y;
	if (!x.length || endsInOne(x)) return p.x ? {r: p, low: p} : null;
	const e = ending(x.at(-1));
	if (!e || (p.x ? same(e.r, letter(p.k)) : compareP(e.low, upper(p)) >= 0)) return null;
	return {r: e.r, low: compareP(e.low, p) < 0 ? e.low : p};
}

// p with its argument replaced
const withArgument = (p, x) => p.x ? cardinal(p.k, x) : collapse(p.k, p.w, x);
// x with the r it ends in replaced by z
function substitute(x, z) {
	const p = x.at(-1);
	return add(x.slice(0, -1), same(ending(p).r, p) ? z : [withArgument(p, substitute(p.x || p.y, z))]);
}

// the innermost cardinal of block k around the r in which x ends
function around(x, k, r, c = null) {
	const p = x.at(-1);
	return same(p, r) ? c : around(p.x || p.y, k, r, p.x && p.k == k ? p : c);
}

// x[n]
function expand(x, n) {
	return x.length ? add(x.slice(0, -1), expandP(x.at(-1), n)) : x;
}

function expandP(p, n) {
	if (same(p, ONE)) return [];
	const x = p.x || p.y;
	if (!x.length) return Array(n + 1).fill(lower(p));
	if (endsInOne(x)) return Array(n + 1).fill(collapse(p.k, p.w, x.slice(0, -1)));
	const e = ending(x.at(-1));
	if (!e) return [withArgument(p, expand(x, n))];
	if (p.x) { // ψ_{L_k}(… L_k …): L_k becomes 0, and then the member before
		let z = [];
		for (let i = 0; i <= n; i++) z = [cardinal(p.k, substitute(x, z))];
		return z;
	}
	// ψ_κ(… r …): r becomes the cardinal or letter before it (0 for Ω) plus 0, ψ_r(… r …), ψ_r(… ψ_r(… r …) …), and so on.
	// If r is i blocks above κ, what stands in ψ_r is raised by i blocks, from the last cardinal c of κ's block before r on.
	const {r} = e, start = r.x.length ? [cardinal(r.k, r.x.slice(0, -1))] : r.k > 1 ? [letter(r.k - 1)] : [];
	const i = r.k - p.k, c = i ? around(x, p.k, r) : null, up = y => i ? raise(y, i, c) : y;
	const climb = z => add(start, [collapseAfter(start[0], substitute(up(x), up(z)))]);
	const a = c && largestIndex([...p.w ? [p.w] : [], ...indices(x, p.k)].filter(w => compare(w, c.x) < 0));
	if (a) {
		// rare: another cardinal ψ_{L_k}(a) < c is named, and this doesn't lift c above it. Then c's index counts on from a.
		let z = start, m = depth(a) + 2;
		while (m && compare(substitute(c.x, z), a) <= 0) z = climb(z), m--;
		if (!m) return [withArgument(p, replaceIndex(x, c, add(a, expandP(collapse(p.k + 1, null, raise(x, 1, c)), n))))];
	}
	let z = start;
	for (let m = 0; m < n; m++) z = climb(z);
	return [withArgument(p, substitute(x, z))];
}

const depth = x => Math.max(0, ...x.map(p => 1 + Math.max(depth(p.x || p.w || []), depth(p.y || []))));
const largestIndex = list => list.reduce((a, w) => a && compare(a, w) >= 0 ? a : w, null);

// the indices of the cardinals of block k named in x
function indices(x, k) {
	return x.flatMap(p => {
		if (block(p) < k || p.type == "letter") return [];
		const w = p.x || p.w;
		return [...w && p.k == k ? [w] : [], ...indices([...w || [], ...p.y || []], k)];
	});
}

// x with a new index for the cardinal c on the way to its end
function replaceIndex(x, c, index) {
	const p = x.at(-1);
	return add(x.slice(0, -1), [same(p, c) ? cardinal(c.k, index) : withArgument(p, replaceIndex(p.x || p.y, c, index))]);
}

// 1, ψ(ψ_L(0)), ψ(ψ_L(ψ_{L₂}(0))), …
function limit(n) {
	let x = [];
	for (let k = n; k; k--) x = [cardinal(k, x)];
	return [collapse(1, null, x)];
}

// ---------------------------------------------------------------------------------------------------------- matrices to terms

// The columns (a,b,c) of a matrix below (0,0,0)(1,1,1)(2,2,2) form trees, with the nearest earlier column of smaller a as
// the parent. A column (a,b,0) is called a step, (a,b,1) a jump. What a tree stands for depends on the columns above it,
// by way of an environment, which has for every second entry b up to that of the column
// - base[b]: a cardinal, a letter or null (0). A step stands for base[b]·ω^y, where y is the content of its children;
// - end[b]: used in place of base[b] for a step that is the last column;
// - block[b]: the block of the cardinals that jumps make.
const TOP = {base: [null], end: [null], block: [1]};
const inner = env => ({...env, end: env.base}); // for a tree that isn't the last one
function enter(env, b, base, end, block) {
	const set = (list, value) => [...list.slice(0, b), value];
	return {base: set(env.base, base), end: set(env.end, end), block: set(env.block, block)};
}
const each = (trees, env, f) => trees.map((t, i) => f(t, i == trees.length - 1 ? env : inner(env)));

function fromBMS(matrix) {
	const roots = [], path = [];
	for (const [a, b = 0, c = 0] of matrix) {
		const t = {b, c, children: []};
		path.length = a;
		(a ? path[a - 1].children : roots).push(t);
		path[a] = t;
	}
	return total(each(roots, TOP, value));
}

function value(t, env) {
	if (t.c) return times(...jump(t, env));
	if (!t.children.length) return env.end[t.b] || ONE;
	const c = env.base[t.b];
	return times(c, content(t.children, t.b, next(c), env));
}

// The children of a jump: jumps and steps with a larger second entry (upper, middle), jumps with the same one (equal), and
// the others (low).
function kinds(t) {
	const kind = s => s.b > t.b ? (s.c ? "upper" : "middle") : s.b == t.b && s.c ? "equal" : "low";
	const lists = {upper: [], middle: [], equal: [], low: []};
	for (const s of t.children) lists[kind(s)].push(s);
	return lists;
}
const isPlain = t => !kinds(t).upper.length && !kinds(t).middle.length;

// a jump that isn't a child of a step with a smaller second entry: [c, y] for c·ω^y. The upper children give the index of
// the cardinal c.
function jump(t, env) {
	const {upper, middle, equal, low} = kinds(t), rest = [...equal, ...low], k = env.block[t.b];
	const middleEnv = rest.length ? inner(env) : env, upperEnv = middle.length ? inner(env) : middleEnv;
	const x = total(each(upper, upperEnv, (s, env) => {
		const [c, y] = jump(s, enter(env, s.b, letter(k), letter(k), k + 1));
		return isPlain(s) ? omega(y) : times(c, y);
	}));
	const c = cardinal(k, x);
	return [c, total(each(rest, env, value), middle.length ? content(middle, t.b, next(c), middleEnv) : [])];
}

// the index that a jump right above a step gives to its cardinal, or {small} if this counts on from the cardinal before
function index(t, env) {
	const {upper, middle, equal} = kinds(t), d = cardinal(env.block[t.b], []);
	const first = isPlain(t) ? [] : [times(...jump({...t, children: [...upper, ...middle]}, equal.length ? inner(env) : env))];
	const exponents = each(equal, env, (s, env) => isPlain(s) && jump(s, env)[1]);
	if (!first.length && (!equal.length || exponents[0] && compare(exponents[0], [d]) < 0)) {
		return {small: omega(total(exponents.map(omega), [ONE]))};
	}
	const values = each(equal, env, value);
	if (!first.length && exponents[0] && !compare(exponents[0], [d])) values[0] = d;
	return {large: total(values, first)};
}

// whether the last column of the tree t is a step with t's second entry, and no column on the way has a smaller one
function isHooked(t) {
	let s = t;
	while (s.children.length) {
		s = s.children.at(-1);
		if (s.b < t.b) return false;
	}
	return !s.c && s.b == t.b;
}

// y + q as an argument of ψ_κ. If q = ψ_ρ(z) with ρ ≥ κ in κ's block, the argument has to be greater than z.
function join(y, q, kappa) {
	const sum = add(y, [q]);
	if (q.type != "collapse" || q.k != kappa.k || compareP(upper(q), kappa) < 0) return sum;
	const high = from(q.y, upper(q)), least = high.length < q.y.length ? add(high, [q]) : high;
	return compare(sum, least) < 0 ? least : sum;
}

// the argument y of ψ_κ for the children of a step with second entry b; end is what a last column right above it stands for
const content = (trees, b, kappa, env, end) => {
	return contentValues(trees, b, kappa, env, end).reduce((y, q) => join(y, q, kappa), []);
};
function contentValues(trees, b, kappa, env, end = kappa) {
	const k = kappa.k, d = cardinal(k + 1, []), known = from(kappa.x, d), isLast = i => i == trees.length - 1;
	const others = trees.findIndex(t => t.b <= b || !t.c), jumps = others < 0 ? trees.length : others;
	let values = [], wasStale = false;
	for (let i = trees.length - 1; i >= jumps; i--) {
		let e = isLast(i) ? env : inner(env);
		if (trees[i].b > b) e = enter(e, b + 1, kappa, isLast(i) ? end : kappa, k + 1);
		const q = value(trees[i], e);
		if (!values.length || compareP(q, values[0]) >= 0) values = [q, ...values]; // smaller ones are absorbed
	}
	// The jumps right above the step, from right to left. Each gives a cardinal of block k. In its index, steps with its
	// second entry stand for L_k, and in its low children for the cardinal itself.
	for (let i = jumps - 1; i >= 0; i--) {
		const t = trees[i], e = isLast(i) ? env : inner(env), {low} = kinds(t);
		const main = {...t, children: t.children.filter(s => !low.includes(s))};
		const nextCardinal = i + 1 < jumps ? (values[0].x ? values[0] : lower(values[0])) : null;
		const last = isLast(i) ? end : nextCardinal || kappa;
		const x = index(main, enter(low.length ? inner(e) : e, b + 1, letter(k), low.length ? letter(k) : last, k + 1));
		// the cardinal would not be above those that κ's own index already names: read the trees up to here one block higher
		const isStale = x.large && compare(x.large, known) <= 0;
		if (isStale && wasStale) continue;
		let q;
		if (isStale) {
			q = cardinal(k, add(kappa.x, [collapse(k + 1, null, content(trees.slice(0, i + 1), b, d, e, last))]));
			if (nextCardinal && compareP(q, nextCardinal) < 0) continue;
		} else {
			const c = cardinal(k, x.large || add(kappa.x, [x.small]));
			let y = content(low, b + 1, next(c), enter(e, b + 1, c, last, k + 1));
			// a first low child (a,0,0) after a step that stands for L_k only ends the index
			if (low.length && main.children.length && isHooked(main) && isFinite(y) && !low[0].b && !low[0].children.length) y = minusOne(y);
			q = times(c, y);
		}
		if (nextCardinal && isHooked(t) && same(values[0], last)) values.shift(); // the last column of t stands for it
		values = [q, ...values];
		wasStale = isStale;
	}
	return values;
}

// ---------------------------------------------------------------------------------------------------------- terms to matrices

// The fundamental sequence of a BMS matrix (version BM4) that doesn't end in (0,0,0): its members are beginnings of one endless
// matrix. This is its i-th column, as a function of i.
function endless(m) {
	const last = m.at(-1), row = last.findLastIndex(x => x), parent = [], rises = [];
	m.forEach((column, i) => {
		parent[i] = [];
		for (let r = 0; r < 3; r++) {
			let p = r ? parent[i][r - 1] : i - 1;
			while (p >= 0 && m[p][r] >= column[r]) p = r ? parent[p][r - 1] : p - 1;
			parent[i][r] = p;
		}
	});
	const root = parent.at(-1)[row], size = m.length - 1 - root;
	for (let i = root; i < m.length - 1; i++) {
		rises[i] = parent[i].map((p, r) => r < row && (i == root || p >= root && rises[p][r]));
	}
	return i => {
		if (i < root) return m[i];
		const copy = Math.floor((i - root) / size), j = i - copy * size;
		return m[j].map((x, r) => rises[j][r] ? x + copy * (last[r] - m[root][r]) : x);
	};
}

// The matrix of a term below Ω, or null if the term isn't standard: for each summand, the greatest matrix that isn't above it.
// Its columns are found one after the other, from the greatest possible one down.
function toBMS(x) {
	if (!standard(x) || x.length && compareP(x[0], next(null)) >= 0) return null;
	return x.flatMap(p => {
		const m = [[0, 0, 0]];
		let column = i => [i, i, 1];
		while (column(m.length)[0]) {
			const longer = [...m, column(m.length)];
			if (compare(fromBMS(longer), [p]) <= 0) m.push(longer.at(-1));
			else column = endless(longer);
		}
		return m;
	});
}

// ------------------------------------------------------------------------------------------------------------------- text

// reads the plain form of a term, as text() writes it
function parse(string) {
	let i = 0;
	const digits = () => {
		const start = i;
		while (string[i] >= "0" && string[i] <= "9") i++;
		return +string.slice(start, i);
	};
	const sum = () => {
		const x = [];
		if (string[i] == "0") i++;
		else do x.push(principal()); while (string[i] == "+" && ++i);
		return x;
	};
	const principal = () => {
		const c = string[i++];
		if (c == "1") return ONE;
		if (c == "L") return letter(digits());
		let kappa = next(null); // c is ψ
		if (string[i] == "_") {
			i += 2;
			kappa = principal();
			i++;
		}
		i++;
		const x = sum();
		i++;
		return kappa.x ? collapse(kappa.k, kappa.x.length ? kappa.x.slice(0, -1) : null, x) : cardinal(kappa.k, x);
	};
	return sum();
}

const subscript = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

// The argument y of p in the form without telescoping, in which it can begin in any later block, as in Buchholz's ψ₀(Ω₂):
// ψ(L₂) stands for ψ(ψ_L(ψ_{L₂}(L₂))), and ψ(L₂+ψ_L(L₂+Ω)) for ψ(ψ_L(ψ_{L₂}(L₂)+Ω)).
// Let y begin in the last block j that is possible for it, and let c = ψ_{L_j}(x) be its first summand or the cardinal before
// that. The summands of x from L_j on are put in front. If x has no others, the summand c is left out.
function untelescoped(p) {
	const y = p.x || p.y, j = p.x ? p.k + 1 : p.k, q = y[0];
	if (!q || q.type == "letter" || q.k != j || q.type == "collapse" && !q.w) return y;
	const x = untelescoped(cardinal(j, q.x || q.w)), high = x.filter(r => block(r) > j);
	return high.length ? [...high, ...y.slice(q.x && high.length == x.length ? 1 : 0)] : y;
}

// A term as text. The options are om: Ω, psi: ψ(y) for ψ_Ω(y), plus: L⁺, L⁺⁺, … for the cardinals Ω_{L+1}, Ω_{L+2}, …, omx: Ω_x,
// eps: ε_x, coef: coefficients, cnf: normal form with powers and products, telescope: ψ(ψ_L(L)), not ψ(L).
function show(x, options) {
	const {om, psi, plus, omx, eps, coef, cnf, telescope} = options;
	const SUM = 1, PRODUCT = 2, POWER = 3, ATOM = 4; // each part is [text, kind]
	const wrap = ([s, kind], least) => kind < least ? `(${s})` : s;
	const sub = ([s]) => /^\d+$/.test(s) ? subscript(s) : /^.[₀-₉]*$/.test(s) ? "_" + s : `_{${s}}`;
	const psiSub = ([s]) => /^.[₀-₉]*⁺*$/.test(s) ? "_" + s : `_{${s}}`; // ψ_L⁺, but Ω_{L⁺}
	const power = (b, e) => same(e[0], ONE) && e.length == 1 ? b : [wrap(b, ATOM) + "^" + wrap(sum(e), POWER), POWER];
	const argument = p => `(${sum(telescope ? p.x || p.y : untelescoped(p))[0]})`;

	function sum(x) {
		if (isFinite(x)) return [String(x.length), ATOM];
		const parts = [];
		for (let i = 0; i < x.length; ) {
			const n = same(x[i], ONE) ? x.length - i : x.filter(p => same(p, x[i])).length, part = principal(x[i]);
			if (same(x[i], ONE)) parts.push([String(n), ATOM]);
			else if (n > 1 && (coef || cnf)) parts.push([wrap(part, PRODUCT) + "·" + n, PRODUCT]);
			else parts.push(...Array(n).fill(part));
			i += n;
		}
		return parts.length == 1 ? parts[0] : [parts.map(p => p[0]).join("+"), SUM];
	}

	function principal(p) {
		if (p.type == "letter") return ["L" + (p.k > 1 ? subscript(p.k) : ""), ATOM];
		if (p.type == "cardinal") {
			if (!p.x.length && p.k == 1 && om) return ["Ω", ATOM];
			if (plus && p.k > 1 && isFinite(p.x)) return [principal(letter(p.k - 1))[0] + "⁺".repeat(p.x.length + 1), ATOM];
			if (omx && (p.k > 1 || p.x.length) && !(p.x.length && block(p.x[0]) > p.k)) {
				return ["Ω" + sub(sum(p.k > 1 ? add([letter(p.k - 1)], onePlus(p.x)) : onePlus(p.x))), ATOM];
			}
			return ["ψ" + psiSub(principal(letter(p.k))) + argument(p), ATOM];
		}
		const [high, low] = split(p), before = lower(p), kappa = upper(p);
		if (eps && high.length && !low.length && high.every(q => same(log(q)[0], kappa))) {
			const g = high.map(q => omega(log(q).slice(1))); // high = κ·g
			if (compare(g, [p]) < 0) return ["ε" + sub(sum(before ? add([before], g) : minusOne(g))), ATOM];
		}
		const base = high.length ? collapse(p.k, p.w, high) : before;
		if (!cnf || same(base, p)) return ["ψ" + (psi && p.k == 1 && !p.w ? "" : psiSub(principal(kappa))) + argument(p), ATOM];
		// p = base^e·ω^f
		const exponent = log(p);
		if (!base) return power(["ω", ATOM], exponent);
		const n = from(exponent, base).length, f = exponent.slice(n);
		const e = total(exponent.slice(0, n).map(q => omega(same(log(q)[0], base) ? log(q).slice(1) : log(q))));
		const left = power(principal(base), e);
		return f.length ? [wrap(left, POWER) + "·" + wrap(sum([omega(f)]), PRODUCT), PRODUCT] : left;
	}

	return sum(x)[0];
}

return {limit, compare, expand, isSuccessor, standard, text, parse, untelescoped, show, fromBMS, toBMS};

})();

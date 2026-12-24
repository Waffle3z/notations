// LOCF: TrialPurpleCube's notation after an idea of Eryx Jayakari,
// https://googology.fandom.com/wiki/User_blog:TrialPurpleCube/Definition_of_LOCF, in a form without an offset and with letters
// of every degree, Ω, L, R = L[2], L[3], L[4], …
// ψ(ψ_L(L)) is the collapse of the first Ω-fixed point, (0,0,0)(1,1,1)(2,1,1)(3,1,0)(2,0,0) in BMS.
//
// A term is a non-increasing sum of principal terms ψ(…, x₂, x₁, x₀). The places x₀, x₁, x₂, … are terms, and only finitely
// many of them aren't 0. Principal terms are compared at the highest place where they differ, and sums lexicographically.
// - ψ(x₀) is Buchholz's ψ(x₀), so ψ(0) = 1 and ψ(1) = ω.
// - The degree of a term is its lowest place that isn't 0. Terms of degree 1 or more are called letters. Ω_x = ψ(x, 0) has
//   degree 1, L_x = ψ(x, 0, 0) degree 2, R_x = ψ(x, 0, 0, 0) degree 3, L[3]_x = ψ(x, 0, 0, 0, 0) degree 4, and so on, for x
//   below the letter itself: ψ(L, 0) is the first fixed point. The index 1 is left out.
// - The last letter of degree i up to ψ(…, x_i, …, x₀) is ψ(…, x_i, 0, …, 0), and the next one is ψ(…, x_i + 1, 0, …, 0). Letters
//   also count in the lower degrees: L is Ω_L, and the next letter of degree 1 is Ω_{L+1} = ψ(1, 1, 0).
// - Collapses: let p = ψ(…, x, 0, …, 0) with x at place d, and let ρ be the next letter of degree d+1 after p. Then p is also
//   written ψ_ρ(y) with x = 1+y, and for ρ = Ω it is ψ(x). So ψ_L(y) = Ω_{1+y}, ψ_{L₂}(y) = Ω_{L+1+y}, ψ_R(y) = L_{1+y}, and
//   ψ_{Ω_{L+1}}(y) = ψ(1, 0, 1+y), which is L·ω^(1+y) at first.
//
// Standard form (function standard): 0 and 1 are standard, and a sum is if its summands are. Let p = ψ(…, x, 0, …, 0) with x ≠ 0
// at place d, let b be p with 0 in place of x, and ρ the next letter of degree d+1 after p. p is standard if b and x are, and
// (1) x is smaller than the next letter of degree d+2 after p;
// (2) each term below ρ that is seen from b in x is smaller than p;
// (3) for each term q from ρ on that is seen from b in x, place d of q is smaller than x. Here place d of q is counted from the
//     last letter of degree d+1 up to q, and x from b. The same is required with each larger letter s of degree d+1 in the block
//     of p instead of b, for the terms q from s on that are seen from s. The block of p consists of the terms with the same
//     places as p above d+1.
// If d > 0 and x = v₁ + v₂ + …, (2) and (3) are required for each v_i and ψ(…, v₁ + … + v_i, 0, …, 0) in place of x and p.
//
// Seen from b in x are the summands of x, and if a term q from the next letter of degree d+1 after b on is seen, some parts of
// its places, too. Let i > d be the highest place where q and b differ. Seen are at place i the summands behind the common
// beginning, at the places from d to i-1 all summands, and at a place j < d the outermost parts that are smaller than the next
// letter of degree j+1 after q.
//
// Counting from b: terms from the next letter of degree d+1 after b on lose what they have in common with b, that is, the places
// above the highest one where they differ, and there the common beginning. This is done with all of their parts, too. Smaller
// terms stay as they are, and are smaller than the other ones.
//
// For example, let p = ψ(x), x = ψ_L(ε_{L+1}). Then q = ε_{L+1} = ψ(1, 0, Ω_{L+1}) is seen, and has Ω_{L+1} = ψ(1, 1, 0) at place
// 0. Counted from L, this is ψ(1, 0) = Ω, which is smaller than x. And x stays the same if it is counted from a letter before it.
// So p is standard.
//
// These conditions replace the original ones, which allow an infinite descent of standard terms (found by Patcail and EricABQ).
//
// The standard terms below Ω are the standard matrices with three rows in BMS, in the same order: fromBMS turns a matrix into its
// term, and toBMS is the inverse. So the limit is (0,0,0,0)(1,1,1,1), and the fundamental sequences are taken from BMS.

const LOCF = (() => {

// A term is an array of principal terms. Each of these has its plain form as text, which decides equality. A sum of 1s is
// written as a number.
function text(x) {
	const names = x.filter(p => p.places.length), ones = x.length - names.length;
	return [...names.map(p => p.text), ...ones || !x.length ? [ones] : []].join("+");
}
// ψ(…, x₂, x₁, x₀) for the list of its places x₀, x₁, x₂, …
function principal(places) {
	places = places.slice(0, places.findLastIndex(x => x.length) + 1);
	return {places, text: places.length ? `ψ(${places.map(text).reverse().join(",")})` : "1"};
}
const ONE = principal([]);
const same = (p, q) => p.text == q.text;
const place = (p, i) => p.places[i] || [];
const degree = p => p.places.findIndex(x => x.length); // -1 for 1

// With least, only the places from this one on count.
function compareP(p, q, least = 0) {
	if (same(p, q)) return 0;
	for (let i = Math.max(p.places.length, q.places.length) - 1; i >= least; i--) {
		const c = compare(place(p, i), place(q, i));
		if (c) return c;
	}
	return 0;
}

function compare(x, y, order = compareP) {
	for (let i = 0; i < x.length && i < y.length; i++) {
		const c = order(x[i], y[i]);
		if (c) return c;
	}
	return x.length - y.length;
}

// p with x at place i and 0 at the places below
const put = (p, i, x) => principal([...Array(i).fill([]), x, ...p.places.slice(i + 1)]);
// the last letter of degree i up to p (1 if there is none), the next one after p, and whether q is smaller than that
const letterAt = (p, i) => put(p, i, place(p, i));
const next = (p, i) => put(p, i, [...place(p, i), ONE]);
const isBefore = (q, p, i) => compareP(q, p, i) <= 0;
// p without the last summand of place i and without the places below it. This turns L₃ into L₂.
const cut = (p, i) => put(p, i, place(p, i).slice(0, -1));
const OMEGA = next(ONE, 1);

// ---------------------------------------------------------------------------------------------------------------- arithmetic

const from = (x, p) => x.filter(q => compareP(q, p) >= 0); // the summands of x that are at least p
const add = (x, y) => y.length ? [...from(x, y[0]), ...y] : x;
const isFinite = x => x.every(p => same(p, ONE));
const minusOne = x => isFinite(x) ? x.slice(1) : x; // -1 + x
const isSuccessor = x => !x.length || same(x.at(-1), ONE); // or 0, which has no members either

// log(p) = e and omega(e) = p for p = ω^e
function log(p) {
	const x = place(p, 0), high = from(x, p), letter = letterAt(p, 1);
	if (high.length) return add([put(p, 0, high)], x.slice(high.length));
	return same(letter, ONE) ? x : add([letter], x);
}
const isEpsilon = p => !same(p, ONE) && from(place(p, 0), p).length == place(p, 0).length;
function omega(e) {
	if (!e.length) return ONE;
	const p = e[0];
	return put(p, 0, [...from(place(p, 0), p), ...isEpsilon(p) ? e.slice(1) : e]);
}

// ------------------------------------------------------------------------------------------------------------- standard form

// The places of p without what p has in common with b: the places above the highest one where they differ, and there the
// common beginning.
function placesFrom(p, b) {
	let i = Math.max(p.places.length, b.places.length) - 1, k = 0;
	while (!compare(place(p, i), place(b, i))) i--;
	const x = place(p, i), y = place(b, i);
	while (k < y.length && same(x[k], y[k])) k++;
	return [...Array.from({length: i}, (_, j) => place(p, j)), x.slice(k)];
}

// Compares x, counted from the last letters before v, with y, counted from the last letters before u. Both v and u have degree d.
// So terms before v or u stay as they are, and the other ones lose what they have in common with cut(v, d) or cut(u, d).
function compareFrom(x, v, y, u, d) {
	if (same(v, u)) return compare(x, y);
	const s = cut(v, d), t = cut(u, d);
	return compare(x, y, function order(p, q) {
		const isLeft = compareP(p, v, d) < 0, isRight = compareP(q, u, d) < 0;
		if (isLeft || isRight) return isRight - isLeft || compareP(p, q);
		const a = placesFrom(p, s), b = placesFrom(q, t);
		let c = a.length - b.length;
		for (let i = a.length - 1; i >= 0 && !c; i--) c = compare(a[i], b[i], order);
		return c;
	});
}

// the outermost parts of x that are smaller than the next letter of degree i after p
const partsBefore = (x, p, i) => x.flatMap(q => isBefore(q, p, i) ? [q] : q.places.flatMap(y => partsBefore(y, p, i)));

// Conditions (2) and (3) for p and x. Counted from a larger letter, x is smaller. So for each q, it is enough to take the last
// letters from which it is seen, that is, the last ones before a letter u. If q is in the block of p, u is the next letter after
// q. Otherwise q is part of a term ψ(…, w₁ + … + w_k, …) of this block. If it is seen through the summand w_j of place d+1, then
// u = ψ(…, w₁ + … + w_j, 0, …, 0). If it is seen through a lower place, any u will do: this term is standard, and then (3) for q
// follows from (3) for this term.
function isSmall(x, p) {
	const d = degree(p), b = letterAt(p, d + 1);
	function check(q, u) {
		if (isBefore(q, p, d + 1)) return compareP(q, p) < 0;
		const inBlock = !compareP(q, p, d + 2), v = next(q, d + 1);
		if (compareFrom(place(q, d), v, x, inBlock ? v : u, d + 1) >= 0) return false;
		const seen = placesFrom(q, b), top = seen.pop(), i = seen.length;
		return seen.every((y, j) => (j < d ? partsBefore(y, q, j + 1) : y).every(r => check(r, u))) &&
			top.every((r, j) => check(r, inBlock ? put(b, i, add(place(b, i), top.slice(0, j + 1))) : u));
	}
	return x.every(q => check(q, next(b, d + 1)));
}

function standardP(p) {
	if (same(p, ONE)) return true;
	const d = degree(p), x = place(p, d);
	if (!standardP(letterAt(p, d + 1)) || !standard(x) || !isBefore(x[0], p, d + 2)) return false;
	return d ? x.every((v, i) => isSmall([v], put(p, d, x.slice(0, i + 1)))) : isSmall(x, p);
}
const standard = x => x.every((p, i) => standardP(p) && !(i && compareP(x[i - 1], p) < 0));

// ---------------------------------------------------------------------------------------------------------- matrices to terms

// The columns (a,b,c) of a matrix form trees. The parent of a column x is the last column before it with a smaller a, and its
// foot is the first one with a smaller b on the way from parent to parent. Compared with its parent, x is an upper child if its
// b is larger, an equal child if b and c are the same, and a low child otherwise.
// Columns with c = 0 are called steps, and an upper child whose c is larger than that of its parent is called a jump.
function fromBMS(matrix) {
	const roots = [];
	let last = null;
	for (const [a, b = 0, c = 0] of matrix) {
		let p = last;
		while (p && p.a >= a) p = p.parent;
		const x = {a, b, c, parent: p, before: last, upper: [], equal: [], low: [], built: []};
		(!p ? roots : b > p.b ? p.upper : b == p.b && c == p.c ? p.equal : p.low).push(x);
		while (p && p.b >= b) p = p.parent;
		x.foot = p;
		if (last) last.after = x;
		last = x;
	}
	// Bases from the outside in, and then values from the inside out. Otherwise deep nests would overflow the stack.
	for (let x = roots[0]; x; x = x.after) base(x);
	for (let x = last; x; x = x.before) value(x);
	return sum(roots);
}
const isJump = x => x.foot && x.foot == x.parent && x.c > x.foot.c;

// A step stands for base(x)·ω^y, where y is the sum of its children (a collapse, if y is large). A column with c > 0 stands for
// head(x)·ω^rest(x): the head is an ε-number made of the upper children, and for a jump also of the equal ones, and the rest is
// the sum of the other children.
const value = x => x.value ??= x.c ? omega(add([head(x)], rest(x))) : after(base(x), 0, sum([...x.upper, ...x.equal, ...x.low]));
const rest = x => !isJump(x) ? sum([...x.equal, ...x.low]) : endsHead(x.low[0], x) ? minusOne(sum(x.low)) : sum(x.low);
// In (0,0,0)(1,1,1)(2,1,1)(3,1,0)(2,0,0), the last column only says that the step before it isn't the end of the jump.
const endsHead = (y, jump) => y && !y.b && !y.before.c && y.before.foot == jump.foot;

// In (0,0,0)(1,1,1)(2,1,1)(3,1,0)(1,1,1), the step at the end of the first jump stands for the head of the second one: this is
// ψ(Ω_{Ω_ω}), not ψ(Ω_{Ω_ω}+Ω_ω). So a jump after such a step isn't counted itself, unless it has a rest.
const isNamed = x => isJump(x) && !x.before.c && x.before.foot == x.foot;
const sum = list => list.reduce((s, x) => isNamed(x) && !rest(x).length ? s : add(s, [value(x)]), []);

// The head of a jump is number ω^e of the letters of degree c after the base of its foot. In e, the equal children count as
// ω^exponent each, and the upper children as what they build, or as 1 if there are none: (0,0,0)(1,1,1) is ψ(Ω_ω), and
// (0,0,0)(1,1,1)(2,1,1) is ψ(Ω_{ω^2}). The head of another column is what the upper children build.
const head = x => x.head ??= !isJump(x) ? built(x) : after(base(x.foot), x.c,
	x.equal.reduce((e, y) => add(e, [omega(exponent(y))]), [x.upper.length ? built(x) : ONE]));
const exponent = x => add(x.upper.length ? [built(x)] : [], sum([...x.equal, ...x.low]));

// The upper children of a column m with c > 0 build a term by going on from base(m), place after place:
// - the jumps go ω^y letters of the degree c of m further, where y is their sum, and one letter if there are none;
// - then the children with the same or a smaller c > 0 go ω^exponent letters of their own degree further, the largest c first;
// - the steps are the argument of a collapse at the end.
// built(m, i) is what has been built when place i is done.
function built(m, i = 0) {
	if (i > m.c) return base(m);
	if (m.built[i]) return m.built[i];
	const children = m.upper.filter(x => x.c == i);
	let p = built(m, i + 1);
	if (i == m.c) p = after(p, i, sum(m.upper.filter(x => x.c > i)));
	if (i) p = children.reduce((p, x) => after(p, i, exponent(x)), p);
	else if (children.length) p = after(p, 0, children.map(value));
	return m.built[i] = p;
}

// The letter from which the tree of x goes on. For an upper child it is the next letter of degree c+1 after what the foot has
// built with the children of larger c. Any other column has the base of the upper child of its foot in which it is. But if that
// is a jump, the columns in its low children have its head as their base. And a step at the end of a jump has the head of the
// next jump as its base (see isNamed), or if there is none, the next letter after the base of the foot, of the degree of a jump.
const base = x => x.base ??= findBase(x);
function findBase(x) {
	const m = x.foot;
	if (!m) return ONE;
	const child = childWith(m, x);
	if (child == x) return next(built(m, x.c + 1), x.c + 1);
	if (!isJump(child)) return base(child);
	if (!x.c && !childWith(child, x.after)) return x.after && isNamed(x.after) ? head(x.after) : next(base(m), m.c + 1);
	return child.low.includes(childWith(child, x)) ? head(child) : base(child);
}
// the child of m in whose tree x is
function childWith(m, x) {
	while (x && x.parent != m) x = x.parent;
	return x;
}

// Number ω^x of the letters of degree i after p, or p·ω^x if i = 0. x is given as a list of parts.
function after(p, i, parts) {
	const x = parts.reduce((x, q) => join(x, q, p, i), []);
	return put(p, i, i ? add(place(p, i), [omega(x)]) : x);
}
// x + q as such an exponent. If q has a large exponent itself, more is needed for condition (3) of the standard form: for
// i = 0 and p = 1, ψ(ψ_{Ω₂}(Ω₂+1)) becomes ψ(Ω₂+ψ_{Ω₂}(Ω₂+1)), and ψ(ψ_{Ω₂}(Ω₂)) becomes ψ(Ω₂).
function join(x, q, p, i) {
	const sum = add(x, [q]);
	if (!place(q, i).length || isBefore(q, p, i + 1)) return sum;
	const y = i ? log(place(q, i)[0]) : place(q, 0), high = y.filter(r => !isBefore(r, q, i + 1));
	const least = same(q, put(q, i, i ? [omega(high)] : high)) ? high : add(high, [q]);
	return compare(sum, least) < 0 ? least : sum;
}

// ---------------------------------------------------------------------------------------------------------- terms to matrices

// The fundamental sequence of a BMS matrix (version BM4): its members are beginnings of one endless matrix. column(i) is its i-th
// column, and member n has length(n) columns. If the matrix ends in (0,0,0), each member is the matrix without this column.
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
	const root = parent.at(-1)[row] ?? m.length - 1, size = m.length - 1 - root;
	for (let i = root; i < m.length - 1; i++) {
		rises[i] = parent[i].map((p, r) => r < row && (i == root || p >= root && rises[p][r]));
	}
	return {length: n => root + (n + 1) * size, column: i => {
		if (i < root) return m[i];
		const copy = Math.floor((i - root) / size), j = i - copy * size;
		return m[j].map((x, r) => rises[j][r] ? x + copy * (last[r] - m[root][r]) : x);
	}};
}

const known = new Map(); // the matrices of terms that came up in expand, so that they don't have to be found again

// The matrix of a term below Ω, or null if there is none. For each summand p, the columns are found one after the other: each is
// the greatest possible one with which the matrix isn't above p.
function toBMS(x) {
	if (known.has(text(x))) return known.get(text(x));
	const parts = standard(x) && compare(x, [OMEGA]) < 0 ? x.map(p => matrixOf(p)) : [null];
	return parts.includes(null) ? null : parts.flat();
}
function matrixOf(p) {
	const size = x => x.reduce((n, q) => q.places.reduce((n, y) => n + size(y), n + 1), 0), copies = size([p]);
	const order = m => compare(fromBMS(m), [p]);
	let m = [[0, 0, 0]], difference = order(m), misses = 0, ahead = {column: i => [i, i, i], length: () => Infinity};
	while (difference) {
		// If the matrix isn't above p with more copies of a block of columns than p has parts, it never is.
		const column = ahead.column(m.length);
		if (!column[0] || m.length >= ahead.length(copies)) return null;
		const longer = [...m, column], result = order(longer);
		if (result <= 0) [m, difference, misses] = [longer, result, 0];
		else ahead = endless(++misses == 5 ? [...m, lower(m, column, order)] : longer);
	}
	return m;
}
// At the end of a deep nest, there can be thousands of columns to try. Among those that are too large, this finds a small one:
// (a,0,0) with the least possible a, or the given column.
function lower(m, column, order) {
	let low = 0, high = column[0] + 1;
	while (high - low > 1) {
		const a = (low + high) >> 1;
		if (order([...m, [a, 0, 0]]) > 0) high = a;
		else low = a;
	}
	return high > column[0] ? column : [high, 0, 0];
}

// ----------------------------------------------------------------------------------------------------- fundamental sequences

// x[n] is the term of M[n], where M is the matrix of x. The matrices have the same order as their terms. So the members of a
// limit are standard, they increase, and x is the least standard term above all of them. 0[n] is 0, and (x+1)[n] is x. As only
// standard terms below Ω have a matrix, x has to be one of them.
function expand(x, n) {
	if (!x.length) return x;
	const matrix = toBMS(x), {column, length} = endless(matrix);
	const member = Array.from({length: length(n)}, (_, i) => column(i)), y = fromBMS(member);
	if (known.size > 50000) known.clear();
	known.set(text(x), matrix).set(text(y), member);
	return y;
}

// the terms of (0,0,0), (0,0,0)(1,1,1), (0,0,0)(1,1,1)(2,2,2), …: 1, ψ(Ω_ω), ψ(ψ_L(L_ω)), ψ(ψ_L(ψ_R(R_ω))), …
const limit = n => fromBMS(Array.from({length: n + 1}, (_, i) => [i, i, i]));

// ------------------------------------------------------------------------------------------------------------------- text

// reads the plain form of a term, as text() writes it
function parse(string) {
	let i = 0;
	const sum = () => {
		const x = [];
		do {
			const [number] = string.slice(i).match(/^\d*/);
			i += number.length;
			x.push(...number ? Array(+number).fill(ONE) : [collapse()]);
		} while (string[i] == "+" && ++i);
		return x;
	};
	const collapse = () => {
		const places = [];
		i++; // ψ, and then ( or a comma in front of each place
		do i++, places.unshift(sum()); while (string[i] == ",");
		i++;
		return principal(places);
	};
	return sum();
}

const subscript = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

// The argument x of p = ψ_ρ(x) in the form without telescoping, where it has no bound: ψ(L) stands for ψ(ψ_L(L)), ψ(L+1) for
// ψ(ψ_L(L)+1), and ψ(L+ψ_L(L+1)) for ψ(ψ_L(L+1)). In general, ψ_ρ(h+z) stands for ψ_ρ(ψ_σ(h)+z), where σ is the next letter
// after ρ whose degree is higher than that of ρ, and h are the summands from σ on. So let ψ_σ(h+…) be the last letter of the
// degree of ρ up to the first summand of x. Then h comes in front of x, and replaces the first summand if that is ψ_σ(h).
function untelescoped(p) {
	const d = degree(p), x = place(p, d);
	if (!x.length || isBefore(x[0], p, d + 1)) return x;
	const h = place(x[0], d + 1).filter(q => !isBefore(q, p, d + 2)), named = put(p, d + 1, h);
	if (!h.length || compareP(named, p) < 0) return x;
	return [...untelescoped(named), ...x.slice(same(x[0], named) ? 1 : 0)];
}

// A term as text. The options are om: Ω, psi: ψ(y) for ψ_Ω(y), plus: L⁺, L⁺⁺, … for Ω_{L+1}, Ω_{L+2}, …, r: R for L[2],
// omx: Ω_x, L_x, …, eps: ε_x, coef: coefficients, cnf: normal form with powers and products, telescope: ψ(ψ_L(L)), not ψ(L).
function show(x, options) {
	const {om, psi, plus, r, omx, eps, coef, cnf, telescope} = options;
	const SUM = 1, PRODUCT = 2, POWER = 3, ATOM = 4; // each part is [text, kind]
	const wrap = ([s, kind], least) => kind < least ? `(${s})` : s;
	const sub = ([s]) => /^\d+$/.test(s) ? subscript(s) : /^.[₀-₉]*$/.test(s) ? "_" + s : `_{${s}}`;
	const psiSub = ([s]) => /^.[₀-₉]*⁺*$/.test(s) ? "_" + s : `_{${s}}`; // ψ_L⁺, but Ω_{L⁺}
	const power = (b, e) => text(e) == "1" ? b : [wrap(b, ATOM) + "^" + wrap(sum(e), POWER), POWER];

	function sum(x) {
		if (isFinite(x)) return [String(x.length), ATOM];
		const parts = [];
		for (let i = 0, n; i < x.length; i += n) {
			n = x.filter(p => same(p, x[i])).length;
			if (same(x[i], ONE)) parts.push([String(n), ATOM]);
			else if (n > 1 && (coef || cnf)) parts.push([wrap(term(x[i]), PRODUCT) + "·" + n, PRODUCT]);
			else parts.push(...Array(n).fill(term(x[i])));
		}
		return parts.length == 1 ? parts[0] : [parts.map(p => p[0]).join("+"), SUM];
	}

	// ψ_ρ(x), where ρ is the next letter of a higher degree
	function collapse(p) {
		const d = degree(p), rho = next(p, d + 1), x = telescope ? place(p, d) : untelescoped(p);
		if (same(rho, OMEGA)) return ["ψ" + (psi ? "" : psiSub(term(rho))) + `(${sum(x)[0]})`, ATOM];
		return ["ψ" + psiSub(term(rho)) + `(${sum(minusOne(x))[0]})`, ATOM];
	}

	// Ω_x, L_x, R_x, L[3]_x, …, where x goes on from the last letter of a higher degree
	function letter(p) {
		const d = degree(p), x = place(p, d), before = letterAt(p, d + 1), isFirst = same(before, ONE);
		const name = ["Ω", "L", r && "R"][d - 1] || `L[${d - 1}]`;
		if (isFirst && text(x) == "1") return om || d > 1 ? [name, ATOM] : collapse(p);
		if (plus && d == 1 && !isFirst && isFinite(x)) return [term(before)[0] + "⁺".repeat(x.length), ATOM];
		if (omx && compareP(x[0], p) < 0) return [name + sub(sum(isFirst ? x : add([before], x))), ATOM];
		return collapse(p);
	}

	// a term of degree 0 as ε_x, as a power or product, or as a collapse
	function degree0(p) {
		const x = place(p, 0), before = letterAt(p, 1), kappa = next(p, 1);
		if (eps && isEpsilon(p) && x.every(q => same(log(q)[0], kappa))) {
			const y = x.map(q => omega(log(q).slice(1))); // x = κ·y
			if (compare(y, [p]) < 0) return ["ε" + sub(sum(same(before, ONE) ? minusOne(y) : add([before], y))), ATOM];
		}
		const base = put(p, 0, from(x, p));
		if (!cnf || same(base, p)) return collapse(p);
		// p = base^e·ω^f
		const exponent = log(p);
		if (same(base, ONE)) return power(["ω", ATOM], exponent);
		const n = from(exponent, base).length, f = exponent.slice(n);
		const e = exponent.slice(0, n).map(q => omega(same(log(q)[0], base) ? log(q).slice(1) : log(q)));
		const left = power(term(base), e);
		return f.length ? [wrap(left, POWER) + "·" + wrap(sum([omega(f)]), PRODUCT), PRODUCT] : left;
	}

	// The inner terms come first, and each result is kept. Otherwise a deeply nested term would overflow the stack.
	const known = {1: ["1", ATOM]}, term = p => known[p.text] ||= degree(p) ? letter(p) : degree0(p);
	const inner = [...x];
	for (const p of inner) inner.push(...p.places.flat());
	inner.reverse().forEach(term);
	return sum(x)[0];
}

return {limit, compare, expand, isSuccessor, standard, text, parse, untelescoped, show, fromBMS, toBMS};

})();

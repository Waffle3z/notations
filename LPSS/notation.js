// LPSS (large pair sequence system): sequences starting (0,0), limit sup [(0,0)(n,0)].
// The parent of a column (a,b) is the nearest earlier column with a smaller first entry. For the last column (a,b):
// - if an ancestor has a smaller second entry, the nearest such ancestor (c,d) is the bad root, and each copy of the
//   bad part is raised by (a - c, b - d - 1);
// - otherwise the parent (c,d) is the bad root, and each copy is raised by (a - c - 1, a - c - 1).
// Every column of the bad part is raised in the first entry. In the second entry, those columns are raised that have no
// column with a smaller second entry than the bad root's on their way to it (the column itself included).
// The limit is (0,0,0)(1,1,1)(2,2,1)(3,0,0) in BMS, the same as that of SPSS.
//
// requires: ordinals/spss.js

const {parents, raised} = SPSSMap;

const lexLess = (a, b) => {
	for (let i = 0; i < a.length && i < b.length; i++) {
		for (let j = 0; j < 2; j++) if (a[i][j] != b[i][j]) return a[i][j] < b[i][j];
	}
	return a.length < b.length;
};

function expand(s, n) {
	const body = s.slice(0, -1), [a, b] = s.at(-1);
	const parent = (i, a) => {
		do i--; while (i >= 0 && s[i][0] >= a);
		return i;
	};
	const first = parent(body.length, a);
	if (first < 0) return body;
	let root = first;
	while (root >= 0 && s[root][1] >= b) root = parent(root, s[root][0]);
	const raise = root >= 0 ? [a - s[root][0], b - s[root][1] - 1] : Array(2).fill(a - s[first][0] - 1);
	if (root < 0) root = first;
	const rises = [];
	for (let i = root; i < body.length; i++) rises[i] = i == root || rises[parent(i, s[i][0])] && s[i][1] >= s[root][1];
	const out = s.slice(0, root);
	for (let j = 0; j < n; j++) {
		for (let i = root; i < body.length; i++) out.push([s[i][0] + raise[0] * j, s[i][1] + (rises[i] ? raise[1] * j : 0)]);
	}
	return out;
}

// Conversion to three-row Bashicu matrices by way of SPSS (computer-tested, not proved). The columns of SPSS are pairs too,
// but only their second entry can jump: a jump in the first entry here is a jump in the second entry there.

// A column (a,b) with the parent (c,d) and a jump e = a - c - 1 > 0 becomes two SPSS columns:
// - one for the jump, e + 2 above the parent in the second entry (2 above if e = 1): (0,0)(4,0) is (0,0)(1,5);
// - one for b, which is left out if nothing refers to it, or replaces the first one if it is higher: (0,0)(2,2) is (0,0)(1,3).
// A column without a jump only becomes the one for b.
function toSPSS(s) {
	const {parent, lower} = parents(s), out = [], first = [], last = [];
	const jump = s.map(([a], i) => parent[i] < 0 ? 0 : a - s[parent[i]][0] - 1), jumps = i => jump[i] > 0;
	const add = (up, label) => (out.push([up ? up[0] + 1 : 0, label]), out.at(-1));
	s.forEach(([a, b], i) => {
		const p = parent[i], q = lower[i], next = s[i + 1];
		if (p < 0) return first[i] = last[i] = add(null, 0);
		let c = i, label = 0, r = p;
		if (q >= 0) {
			while (parent[c] != q) c = parent[c];
			label = last[q][1] + b - s[q][1] + (jumps(c) ? 1 : 0);
		}
		while (r > q && !(s[r][1] == b && raised(s, parent, jumps, i, r))) r = parent[r];
		if (r > q) label = last[r][1] + 1;
		if (jumps(i)) {
			const high = last[p][1] + jump[i] + (jump[i] == 1 ? 1 : 2);
			first[i] = last[i] = add(last[p], Math.max(high, label));
			if (label > high) return;
		}
		if (!jumps(i) || r > q || q >= 0 || next && parent[i + 1] == i && (jumps(i + 1) || next[1] > b)) {
			last[i] = add(first[i] || (b > s[p][1] ? last[p] : first[p]), label);
			first[i] ||= last[i];
		}
	});
	return out;
}

const digit = x => x < 36 ? x.toString(36).toUpperCase() : `(${x})`;

class notation {
	static title = "LPSS";
	static compress = false;
	static aliases = true;

	static parameters = [
		{type: "checkbox", id: "aliases", label: "Show BMS"},
		{type: "checkbox", id: "compress", label: "Compressed"},
	]

	static lessOrEqual(a, b) {
		return !lexLess(b, a);
	}

	// (0,0)(1,0) ; (0,0)(2,0) ; (0,0)(3,0) ; ...
	static expandLimit(n) {
		return [[0, 0], [n + 1, 0]];
	}

	static expand(s, n) {
		return s.length ? expand(s, n) : [];
	}

	static isSuccessor(s) {
		return !s.length || !s.at(-1)[0];
	}

	static toString(s) {
		return s.map(c => `(${c.join(",")})`).join("");
	}

	static fromString(str) {
		return [...str.matchAll(/\((\d+),(\d+)\)/g)].map(m => [+m[1], +m[2]]);
	}

	static convertToNotation(value) {
		if (!value) return "∅";
		// compressed, a column is written without its trailing zeros
		const compress = s => s.map(c => c.slice(0, c.findLastIndex(x => x) + 1 || 1).map(digit).join("")).join(" ");
		const show = notation.compress ? compress : notation.toString, s = notation.fromString(value);
		return show(s) + (notation.aliases ? " = " + show(SPSSMap.toBMS(toSPSS(s))) : "");
	}
};

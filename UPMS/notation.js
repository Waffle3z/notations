// UPMS, the unupgrading projection matrix system by test_alpha0 (https://smilelee-lyx.github.io/ne-rewritten/).
//
// A matrix is a list of columns of BMS values. UPMS shares BMS's parents, bad root, order and copying; the only change
// is which rows of a copied column rise. In BMS, a column c of the bad part rises in row k when the bad root is a
// row-k ancestor of c: row 0 always, then row k when c's row-k parent is the root or a column that rises in row k.
// UPMS adds one exception, for a column whose row-k parent (k ≥ 1) is the bad root itself:
//  - if its parent in some row from k+1 to the bad row is not the root, it does not rise in row k;
//  - otherwise it rises only if its segment is at least the cut's branch (both defined below).
// A column that does not rise in row k does not rise in any higher row.

function upmsParents(m) {
	// p[c][k]: the row-k parent of column c (undefined if none)
	const p = [];
	for (let c = 0; c < m.length; c++) {
		p.push([]);
		for (let k = 0; k < m[c].length; k++) {
			let i = c;
			do {
				i = k == 0 ? i - 1 : p[i][k-1];
			} while (i !== undefined && i >= 0 && m[i][k] >= m[c][k]);
			p[c].push(i >= 0 ? i : undefined);
		}
	}
	return p;
}

function upmsCompareColumns(a, b) {
	for (let i = 0; i < Math.min(a.length, b.length); i++) {
		if (a[i] != b[i]) return a[i] < b[i] ? -1 : 1;
	}
	return Math.sign(a.length - b.length);
}

// lexicographic comparison of lists, by an element comparison; a proper prefix is smaller
function upmsCompareLists(a, b, cmp) {
	for (let i = 0; i < Math.min(a.length, b.length); i++) {
		const d = cmp(a[i], b[i]);
		if (d) return d;
	}
	return Math.sign(a.length - b.length);
}

// marked entries [mark, value] compare by mark (unmarked first), then value
const upmsCompareEntries = (a, b) => (a[0] - b[0]) || Math.sign(a[1] - b[1]);
const upmsCompareBlocks = (a, b) => upmsCompareLists(a, b, (x, y) => upmsCompareLists(x, y, upmsCompareEntries));

// rises[c]: the number of rows, from the bottom, in which column c of the bad part rises
function upmsRises(m, p, root, top) {
	const last = m.length - 1, height = m[0].length;
	const rises = Array(last).fill(0);
	const risesIn = (c, k) => k < rises[c];
	// the segment of c at row k: c and the columns after it, up to the first column below c raised by 1 in rows ≤ k;
	// entries in rows below k where the column rises are marked and measured from c
	function segment(c, k) {
		const bound = m[c].slice(0, k + 2).map((v, r) => r <= k ? v + 1 : v);
		let end = c + 1;
		while (end <= last && upmsCompareColumns(m[end].slice(0, k + 2), bound) >= 0) end++;
		if (end > last) return null;
		const block = [];
		for (let q = c; q < end; q++) {
			block.push(m[q].map((v, r) => r < k && risesIn(q, r) ? [1, v - m[c][r]] : [0, v]));
		}
		return block;
	}
	// the cut's branch at row k: from τ, the row-k ancestor of the last column one above the root, to the last column;
	// entries in rows below k of τ's row-r descendants are marked and measured from τ
	function branch(k) {
		let t = last;
		while (t !== undefined && m[t][k] != m[root][k] + 1) t = p[t][k];
		if (t === undefined) t = last;
		const isDescendant = (q, r) => {
			while (q !== undefined && q > t) q = p[q][r];
			return q === t;
		};
		const block = [];
		for (let q = t; q <= last; q++) {
			block.push(m[q].map((v, r) => r < k && isDescendant(q, r) ? [1, v - m[t][r]] : [0, v]));
		}
		return block;
	}
	for (let k = 0; k < top; k++) {
		for (let c = root; c < last; c++) {
			if (c == root || k == 0) { rises[c]++; continue; }
			if (rises[c] != k) continue; // did not rise in row k-1
			const parent = p[c][k];
			if (parent === undefined || parent < root || !risesIn(parent, k)) continue;
			if (parent != root) { rises[c]++; continue; } // BMS
			// UPMS: c is a row-k child of the root
			let escapes = false;
			for (let r = k + 1; r <= top; r++) if (p[c][r] !== root) escapes = true;
			if (escapes) continue;
			const seg = segment(c, k);
			if (seg === null || upmsCompareBlocks(seg, branch(k)) >= 0) rises[c]++;
		}
	}
	return rises;
}

// remove rows that are zero in every column
function upmsReduce(m) {
	let height = m.length ? m[0].length : 0;
	while (height > 1 && m.every(c => c[height-1] == 0)) height--;
	return m.map(c => c.slice(0, height));
}

class notation {
	static title = "UPMS Explorer";
	static simplify = false;
	static compress = true;
	static footer = 'UPMS by test_alpha0, from <a href="https://smilelee-lyx.github.io/ne-rewritten/">ne-rewritten</a>';

	static parameters = [
		{type: "checkbox", id: "compress", label: "Compressed"},
		{type: "checkbox", id: "simplify", label: "Simplify trailing zeros", visibleIf: () => !notation.compress},
	]

	static toString(m) {
		return m.map(c => `(${c.join(",")})`).join("");
	}

	static fromString(s) {
		return (s.match(/\([^)]+\)/g) || []).map(v => v.match(/\d+/g).map(Number));
	}

	static isSuccessor(m) {
		const lastColumn = m.at(-1);
		return lastColumn ? lastColumn.every(x => x == 0) : true;
	}

	static lessOrEqual(a, b) {
		if (a.length == 0 || b.length == 0) return a.length <= b.length;
		if (a[0].length != b[0].length) return a[0].length < b[0].length;
		const d = upmsCompareLists(a, b, upmsCompareColumns);
		return d <= 0;
	}

	static expandLimit(n) {
		return [Array(n+1).fill(0), Array(n+1).fill(1)];
	}

	// expand(m, n) is m[n-1]: n = 1 drops the last column and n = 0 cuts at the bad root
	static expand(m, n) {
		const height = Math.max(0, ...m.map(c => c.length));
		m = m.map(c => [...c, ...Array(height - c.length).fill(0)]);
		const lastColumn = m.at(-1);
		if (!lastColumn) return [];
		const top = lastColumn.findLastIndex(v => v != 0);
		if (top == -1) return upmsReduce(m.slice(0, -1));
		const p = upmsParents(m);
		const last = m.length - 1, root = p[last][top];
		if (root === undefined) return [];
		if (n == 0) return upmsReduce(m.slice(0, root));
		const delta = lastColumn.map((v, k) => k < top ? v - m[root][k] : 0);
		const rises = upmsRises(m, p, root, top);
		const result = m.slice(0, last);
		for (let e = 1; e < n; e++) {
			for (let c = root; c < last; c++) {
				result.push(m[c].map((v, k) => k < rises[c] ? v + delta[k] * e : v));
			}
		}
		return upmsReduce(result);
	}

	static convertToNotation(value) {
		const m = notation.fromString(value);
		if (m.length == 0) return "∅";
		const trimmed = m.map(c => {
			let i = c.length - 1;
			while (i > 0 && c[i] == 0) i--;
			return c.slice(0, i + 1);
		});
		if (notation.compress) {
			return trimmed.map(c => c.map(v => v >= 10 && v <= 35 ? String.fromCharCode(55 + v) : v).join("")).join(" ");
		}
		return notation.toString(notation.simplify ? trimmed : m);
	}
};

// requires: ordinals/util.js

const {arrayCompare} = Util;

// Each entry has a parent. In row 0 it is the nearest column to the left with a smaller entry. In row j > 0 it is
// the nearest column along the parents in row j-1 with a smaller entry in row j (a missing entry counts as 0).
// A column with no parent in row 0, such as (0), has no parents.
function parents(a) {
	const P = [];
	for (let i = 0; i < a.length; i++) {
		P[i] = a[i].map(() => -1);
		let p = i - 1;
		while (p >= 0 && a[p][0] >= a[i][0]) p--;
		if (p < 0) continue;
		P[i][0] = p;
		for (let j = 1; j < a[i].length; j++) {
			let q = i;
			while ((a[q][j] || 0) >= a[i][j]) q = P[q][j-1];
			P[i][j] = q;
		}
	}
	return P;
}

// The matrix as entries {parent, diff}, where diff is the entry minus its parent's entry in the same row.
function toPointers(a) {
	const P = parents(a);
	return a.map((column, i) => column.map((v, j) => {
		const parent = P[i][j];
		return {parent, diff: parent < 0 ? 0 : v - (a[parent][j] || 0)};
	}));
}

// Back to values: each entry is its parent's entry in the same row plus its difference.
function toValues(pm) {
	const a = [];
	pm.forEach((column, i) => {
		a[i] = column.map(({parent, diff}, j) => diff == 0 ? 0 : (a[parent]?.[j] || 0) + diff);
	});
	return a;
}

// Copy i of the columns after the root, appended to out. Parents at or after the root move with the copy, so the
// copy hangs from the previous copy's last column. Ascending columns gain i * ascend rows directly above the root's
// rows (height many), each 1 more than the column's parent in that row.
function appendCopy(out, pm, root, i, ascending, ascend, height) {
	const width = pm.length - 1 - root;
	for (let k = root + 1; k < pm.length; k++) {
		const column = pm[k].map(({parent, diff}) => ({parent: parent >= root ? parent + i * width : parent, diff}));
		if (ascending.has(k)) column.splice(height, 0, ...Array(i * ascend).fill({parent: column[height].parent, diff: 1}));
		out.push(column);
	}
}

class notation {
	static title = "DDMS";
	static header = "Diagonal Descending Matrix System";
	static weaklyAscending = false;

	static lessOrEqual(a, b) {
		for (let i = 0; i < a.length; i++) {
			if (i >= b.length) return false;
			const compare = arrayCompare(a[i], b[i]);
			if (compare != 0) return compare < 0;
		}
		return a.length <= b.length;
	}

	static expandLimit(n) {
		return [[0], [n + 1]];
	}

	static expand(a, n) {
		const pm = toPointers(a);
		const last = a.length - 1, top = a[last].length - 1;
		const cut = pm[last], root = cut[top].parent, rootColumn = pm[root], diff = cut[top].diff;
		if (n == 0) return a.slice(0, root - 1);
		// rows of a column, not counting the 0 of a column without parents
		const rows = column => column.length - (column.at(-1).diff == 0 ? 1 : 0);
		let ascend = 0;
		const ascending = new Set();
		if (top < rows(rootColumn) || diff == 1 && top == rows(rootColumn)) {
			// The cut column takes the root's entries from its top row up. The copies do not ascend.
			cut.splice(top, Infinity, ...rootColumn.slice(top));
		} else if (diff > 1) {
			// The top entry v becomes n entries v-1. Nothing is copied.
			return [...a.slice(0, last), [...a[last].slice(0, top), ...Array(n).fill(diff - 1)]];
		} else {
			// The cut column loses its top entry. The root, the cut column, and each column whose parent in its top row
			// ascends and that has more rows than the root (than that parent, if weakly ascending) ascend by the number of
			// rows the cut column had above the root's.
			ascend = top - rows(rootColumn);
			cut.pop();
			ascending.add(root).add(last);
			for (let i = root + 1; i < last; i++) {
				const parent = pm[i].at(-1).parent;
				const reference = notation.weaklyAscending ? pm[parent] : rootColumn;
				if (ascending.has(parent) && rows(pm[i]) > rows(reference)) ascending.add(i);
			}
		}
		const out = pm.slice();
		for (let i = 1; i < n; i++) appendCopy(out, pm, root, i, ascending, ascend, rows(rootColumn));
		out.pop(); // the last copy of the cut column
		return toValues(out);
	}

	static isSuccessor(matrix) {
		return matrix.length == 0 || matrix.at(-1).length == 0 || matrix.at(-1).at(-1) == 0;
	}
	
	static toString(m) {
		let s = "";
		for (let i = 0; i < m.length; i++) {
			s += `(${m[i].join(",")})`;
		}
		return s;
	}

	static fromString(s) {
		const matrix = [];
		const columns = s.match(/\([^)]*\)/g) || [];
		for (const v of columns) {
			const column = (v.match(/\d+/g) || []).map(Number);
			matrix.push(column);
		}
		return matrix;
	}

	static parameters = [
		{type: "checkbox", label: "Weakly ascending", id: "weaklyAscending", url: true},
		{type: "checkbox", label: "Compressed", id: "compress"},
	]

	static convertToNotation(value) {
		let matrix = notation.fromString(value);
		let str = notation.toString(matrix);
		if (notation.compress) {
			str = str.replace(/\d+/g, m => {
				m = +m;
				return m >= 10 && m <= 35 ? String.fromCharCode(55 + m) : m;
			}).replaceAll(")(", " ").replace(/[(),]/g, "");
		}
		return str;
	}
};
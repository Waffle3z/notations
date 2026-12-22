// ε₀-DBMS: the weak-magma ε₀-Y sequence with its mountain written as a matrix.
//
// Mountain. A term is a sequence starting with 1. Each column is a stack of cells, bottom first, on a ground cell.
// Every cell above the bottom has a leg (a cell in an earlier column) and holds its value minus the leg's value. A
// column grows until its top is 1: to place the next cell, walk from the current cell to its leg and climb that column
// no higher than the row of the cell just left, repeating until the value is smaller. That cell is the new leg.
//
// Rows are ordinals below ε₀, written as in hypcos's ε₀-Y: a row is a primitive sequence with 1 as its smallest entry
// ([] = 0, [1] = 1, [1,1] = 2, [1,2] = ω, [1,2,3] = ω^ω, ...). The row of a new cell comes from the rows along its
// leg chain, read as a small mountain of their own (rowAbove). With rows below ω^ω this is DBMS's rule (one row up
// if the leg is in the same row, else the next multiple of ω^(d+1)); here the jumps can have any degree below ε₀.
//
// Expansion (weak magma). Cut the last column, decrement its value, and copy the columns after the root n times. Cells
// whose chain of same-row parents reaches the root column at or under the root ascend: they keep their row. The cells
// above an ascending cell are stretched: a cell at row s goes to ref + (-m + s), m being the ascending cell's row and
// ref a reference row in the previous copy's last column. The copied column is regrown with the mountain rule, taking
// legs from the copied leg columns, and moves on to the next source cell once it reaches that cell's stretched row (its
// own row if that cell ascends).
// Values are then filled in from the top (1) down: each cell is the cell above plus that cell's leg.
//
// Limit rows. The rows the copies climb towards are the cut top's row and the root's rows (the bounds). When a bound
// λ = α + ω^β has β a limit, adding a fixed amount would stay below α + ω^(β[k]) for some fixed k, so the stretch of
// the cells under λ is counted in steps of λ's own fundamental sequence instead, and the copies climb that sequence.
// Counting this way also keeps the copied columns growable: the mountain rebuilt from the expanded values should be the
// mountain the copies were built on (checked on samples, not proved). This is what makes row ω^ω the limit of
// ω-Y and row ω² the limit of Y: 1,4 = (0)(1,ω^ω:1) expands to (0)(1,ω:1), (0)(1,ω:1)(2,1,ω^2:1),
// (0)(1,ω:1)(2,1,ω^2:1)(3,2,1,ω^3:1), ... = 1,3 / 1,3,11 / 1,3,11,52 / ..., and 1,5 expands to 1,4 / 1,4,25 /
// 1,4,25,301 with tops on rows ω^ω, ω^ω^2, ω^ω^3. When every row is below ω^ω, nothing changes.
//
// Matrix display. A column's cells are its mountain cells that have a cell above them, bottom first. A cell sits one
// row below the cell above it. The separator before a cell is the highest exponent e where its row differs from the
// row of the cell before: e+1 commas when e is finite ("," = next row, ",," = next multiple of ω, ...), ⟨e⟩ otherwise.
// A cell's value is 1 + the value at the same row of the parent column (0 if it has none), the parent column being the
// column of the leg of the cell above. With rows below ω^ω this is the DBMS display.
//
// Row labels. A cell whose row is not the next one is written "r:v", r being its row counted from 0 at the column's
// first cell: (1,,1) = (1,ω:1). Above the finite rows, a run of cells hanging from one leg column is written by its
// last cell only; the others are 1 + the leg column's value at the same row. So 1,4,22,178 = (0)(1,ω^ω:1)(2,1,ω^ω·2:1)
// (3,2,1,ω^ω·3:1), where the full matrix lists 22 cells in its last column.

const e0DBMS = (() => {

// ---- rows (after hypcos's ε₀-Y) ----

// sign of a - b, rows compared entry by entry, a proper prefix being smaller
function compareRows(a, b) {
	for (let n = 0; ; n++) {
		if (a[n] === undefined) return b[n] === undefined ? 0 : -1;
		if (b[n] === undefined) return 1;
		if (a[n] != b[n]) return a[n] < b[n] ? -1 : 1;
	}
}

// positions of the smallest entry; the blocks between them are the terms of the row's Cantor normal form
const cuts = s => s.flatMap((v, i) => v === s[0] ? [i] : []);

// the first block (from the top) where two rows differ, and where it starts
function difference(a, b) {
	if (compareRows(a, b) < 0) [a, b] = [b, a];
	const ca = cuts(a), cb = cuts(b);
	let i = 0;
	while (i < cb.length && !compareRows(a.slice(ca[i] + 1, ca[i + 1]), b.slice(cb[i] + 1, cb[i + 1]))) i++;
	return i < ca.length ? {s: a.slice(ca[i] + 1, ca[i + 1]), at: ca[i] + 1} : {s: [], at: -1};
}

// The row of a new cell, from the rows along its leg chain (bottom first, ending with the cell's own row). The chain
// is read as a mountain whose level-n entries are differences of level-(n-1) entries; the new row keeps the cell's row
// up to the block where the first level whose last entry equals its parent's differs, then adds the level number.
// The parent of an entry is the greatest earlier one that is not larger, the nearest if several are equal. The nearest
// one not larger would be wrong: ω·3, ω·3+1, ω·4 has the steps ω, 1, ω, and must lead to ω^2, not jump to ω^ω.
function rowAbove(chain) {
	const memoD = new Map(), memoL = new Map();
	const D = (n, x) => {
		if (x < 0) return {s: [], at: -1};
		if (n <= 1) return {s: chain[x], at: 0};
		const key = n + "," + x;
		if (!memoD.has(key)) {
			const prev = D(n - 1, x), d = difference(prev.s, D(n - 1, L(n - 1, x)).s);
			memoD.set(key, {s: d.s, at: d.at + prev.at});
		}
		return memoD.get(key);
	};
	const L = (n, x) => {
		if (n <= 1) return x - 1;
		const key = n + "," + x;
		if (!memoL.has(key)) {
			let found = -1;
			for (let y = L(n - 1, x); y >= 0; y = L(n - 1, y))
				if (compareRows(D(n, y).s, D(n, x).s) <= 0 && (found < 0 || compareRows(D(n, y).s, D(n, found).s) > 0)) found = y;
			memoL.set(key, found);
		}
		return memoL.get(key);
	};
	const X = chain.length - 1;
	let n = 1;
	while (compareRows(D(n, X).s, D(n, L(n, X)).s)) n++;
	const d = D(n, X), row = chain[X].slice(0, d.at + d.s.length).concat(n);
	// keep the row a standard primitive sequence
	for (let k = n - 1; k >= 0; k--) {
		const bn = row.lastIndexOf(k);
		let left, right;
		while ((right = row.lastIndexOf(k + 1)) > (left = row.lastIndexOf(k + 1, right - 1)) && bn < left
			&& compareRows(row.slice(left, right), row.slice(right)) < 0)
			row.splice(left, right - left);
	}
	return row;
}

// t + (-m + s): the row a cell at row s gets when the ascending cell at row m stays and t is the reference row
function stretch(t, m, s) {
	let diff = s.slice(), cd = cuts(diff);
	const cm = cuts(m), ct = cuts(t);
	let i = 0;
	while (i < cd.length && i < cm.length && !compareRows(diff.slice(cd[i], cd[i + 1]), m.slice(cm[i], cm[i + 1]))) i++;
	if (i >= cd.length) return t.slice();
	diff = diff.slice(cd[i] ?? Infinity);
	cd = cuts(diff);
	i = 0;
	while (i < ct.length && compareRows(t.slice(ct[i], ct[i + 1]), diff.slice(cd[0], cd[1])) >= 0) i++;
	return t.slice(ct[0], ct[i]).concat(diff);
}

// ---- mountain ----

// highest cell of a column (sorted by row) whose row is below row, or at most row; binary search
function highest(col, row, orEqual) {
	let lo = 0, hi = col.length - 1;
	while (lo < hi) {
		const mid = Math.ceil((lo + hi) / 2), c = compareRows(col[mid].row, row);
		if (c < 0 || orEqual && c == 0) lo = mid;
		else hi = mid - 1;
	}
	const c = col.length ? compareRows(col[lo].row, row) : 1;
	return c < 0 || orEqual && c == 0 ? col[lo] : undefined;
}
const below = (col, row) => highest(col, row, false);
const atOrBelow = (col, row) => highest(col, row, true);
const stack = cells => {
	cells.sort((a, b) => compareRows(a.row, b.row));
	cells.forEach((c, k) => { c.down = cells[k - 1]; c.up = cells[k + 1]; });
	return cells;
};
// the rows along the leg chain, ending with the cell's own row
function legChain(leg, c) {
	const rows = [c.row];
	for (let p = leg; p; p = p.leg) rows.unshift(p.row);
	return rows;
}
const grow = (c, leg) => ({x: c.x, row: rowAbove(legChain(leg, c)), leg});

function build(seq) {
	const M = [];
	seq.forEach((v, x) => {
		const col = [{x, row: []}, {x, row: [1], value: v, leg: M[x - 1]?.[0]}];
		for (let c = col[1]; c.value > 1; c = col.at(-1)) {
			let p = c;
			do {
				const from = p.row;
				p = p.leg;
				while (p.up && compareRows(p.up.row, from) <= 0) p = p.up;
			} while (!(p.value < c.value));
			col.push({...grow(c, p), value: c.value - p.value});
		}
		M.push(stack(col));
	});
	return M;
}

function expand(seq, n) {
	if (!seq.length || seq.at(-1) == 1) return seq.slice(0, -1);
	const x = seq.length - 1;
	let M = build(seq);
	const top = M[x].at(-1), root = top.leg, z = root.x, w = x - z;
	const bounds = [top, ...M[z].slice(1, M[z].indexOf(root) + 1).reverse()].map(c => c.row);
	const cut = seq.slice();
	cut[x]--;
	M = build(cut);
	// Limit rows. A bound row λ is a primitive sequence G B (last), and its fundamental sequence is G B, G B B, ....
	// When B starts above 1 (λ = α + ω^β with β a limit), a row on the way up to λ is G B^k (rest), k ≥ 1, and rows
	// below G B have k = 0. The stretch ref + (-m + s) is then counted in steps of that sequence: s goes to
	// G B^(k(ref) + k(s) - base) (rest of s). The base is k(m) or, if larger, the highest step already used on the leg
	// chain of the root column's cell at row m; cells and references at or below it keep the plain stretch.
	const climbers = bounds.map(lam => {
		const lastV = lam.at(-1);
		let p = lam.length - 2;
		while (p >= 0 && !(lam[p] < lastV)) p--;
		if (p < 0) return null;
		const G = lam.slice(0, p), B = lam.slice(p, -1), GB = G.concat(B);
		if (B[0] < 2) return null;
		// the step k of a row below λ, and the rest after G B^k (null for a row that is not below λ)
		const step = s => {
			if (compareRows(s, GB) < 0) return {k: 0, rest: null};
			let k = GB.length;
			if (compareRows(s.slice(0, k), GB)) return null;
			while (s.length >= k + B.length && !compareRows(s.slice(k, k + B.length), B)) k += B.length;
			if (compareRows(s.slice(k), B) >= 0) return null;
			return {k: (k - G.length) / B.length, rest: s.slice(k)};
		};
		const alpha = lam.slice(0, G.lastIndexOf(1));
		return (s, ref, m) => {
			const a = step(s), r = step(ref), b = step(m);
			if (!a || !r || !b) return null;
			let base = b.k;
			for (let p = M[z].find(c => !compareRows(c.row, m)); p && p.leg; p = p.leg)
				if (compareRows(p.row, p.leg.row)) base = Math.max(base, step(alpha.concat(1, difference(p.row, p.leg.row).s))?.k ?? 0);
			if (a.k <= base || r.k <= base) return null;
			const out = G.slice();
			for (let j = r.k + a.k - base; j > 0; j--) out.push(...B);
			return out.concat(a.rest);
		};
	});
	const sameRowParent = d => d.up && !compareRows(d.up.leg.row, d.row) ? d.up.leg : null;
	const ascends = d => {
		while (d && d.x > z) d = sameRowParent(d);
		return !!d && d.x == z && compareRows(d.row, root.row) <= 0;
	};
	for (let i = 1; i <= n; i++) {
		const ref = bounds.map(r => below(M.at(-1), r));
		for (let dx = 1; dx <= w; dx++) {
			const X = z + i * w + dx, col = [];
			const legColumn = c => M[c.leg.x < z ? c.leg.x : c.leg.x + i * w];
			for (const m of M[z + dx].filter(ascends)) {
				let cur = {x: X, row: m.row, leg: m.leg && (m.leg.x < z ? m.leg : below(legColumn(m), m.row))};
				// the climb from the ascending cell below may already have a cell on this row
				if (col.length && compareRows(col.at(-1).row, m.row) >= 0) cur = col.at(-1);
				else col.push(cur);
				const b = ref.findLastIndex(r => compareRows(r.row, m.row) >= 0), t0 = ref[b].row;
				for (let c = m, last = false; !(c.value <= 1) && !last; c = c.up) { // a ground cell has no value
					// the next ascending cell keeps its row, and the column grows up to it
					last = ascends(c.up);
					const t = last ? c.up.row : (climbers[b] && climbers[b](c.up.row, t0, m.row)) || stretch(t0, m.row, c.up.row);
					let leg = atOrBelow(legColumn(c.up), cur.row);
					while (compareRows(cur.row, t) < 0) {
						// the column only climbs, so its leg only moves up the leg column
						while (leg.up && compareRows(leg.up.row, cur.row) <= 0) leg = leg.up;
						const next = grow(cur, leg);
						if (compareRows(next.row, cur.row) <= 0) throw new Error("the copy does not climb");
						if (col.length > 1000000) throw new Error("the copied column is too tall");
						cur = next;
						col.push(cur);
					}
				}
			}
			M[X] = stack(col);
			col.at(-1).value = 1;
			for (let k = col.length - 2; k >= 1; k--) col[k].value = col[k + 1].value + col[k + 1].leg.value;
		}
	}
	return M.slice(0, -1).map(c => c[1].value);
}

// ---- display ----

// a row as Cantor normal form: {terms: [[exponent, coefficient], ...] with exponents ≥ 1, highest first; fin}
const finite = n => ({terms: [], fin: n});
function compareCNF(a, b) {
	for (let i = 0; i < Math.max(a.terms.length, b.terms.length); i++) {
		const s = a.terms[i], t = b.terms[i];
		if (!s) return -1;
		if (!t) return 1;
		const c = compareCNF(s[0], t[0]);
		if (c) return c;
		if (s[1] != t[1]) return s[1] < t[1] ? -1 : 1;
	}
	return Math.sign(a.fin - b.fin);
}
function toCNF(s) {
	const o = finite(0);
	if (!s.length) return o;
	const c = cuts(s);
	for (let k = 0; k < c.length; k++) {
		const e = toCNF(s.slice(c[k] + 1, c[k + 1]).map(v => v - 1));
		if (!e.terms.length && !e.fin) { o.fin++; continue; }
		const last = o.terms.at(-1);
		if (last && !compareCNF(last[0], e)) last[1]++;
		else o.terms.push([e, 1]);
	}
	return o;
}
function showCNF(o) {
	const parts = o.terms.map(([e, c]) => {
		// ^ is right-associative, so an exponent needs no parentheses if it is finite or a single power ω^x
		const simple = !e.terms.length || (!e.fin && e.terms.length == 1 && e.terms[0][1] == 1);
		const power = !e.terms.length && e.fin == 1 ? "ω" : "ω^" + (simple ? showCNF(e) : "(" + showCNF(e) + ")");
		return c > 1 ? power + "·" + c : power;
	});
	if (o.fin || !parts.length) parts.push(String(o.fin));
	return parts.join("+");
}
// highest exponent where two rows differ
function degree(a, b) {
	const exps = [...a.terms, ...b.terms].map(t => t[0]).sort((u, v) => compareCNF(v, u));
	for (const e of exps) {
		const ca = a.terms.find(t => !compareCNF(t[0], e))?.[1] || 0;
		const cb = b.terms.find(t => !compareCNF(t[0], e))?.[1] || 0;
		if (ca != cb) return e;
	}
	return finite(0);
}
function matrix(seq, labels) {
	const columns = [];
	for (const col of build(seq)) {
		columns.push(col.slice(1).filter(c => c.up).map(c => {
			const row = toCNF(c.up.row);
			row.fin--;
			const parent = columns[c.up.leg.x].find(d => !compareCNF(d.row, row));
			// label: the row counted from 0 at the column's first entry
			const label = toCNF(c.up.row);
			if (!label.terms.length) label.fin -= 2;
			return {row, label, leg: c.up.leg.x, value: 1 + (parent ? parent.value : 0)};
		}));
	}
	return columns.map(c => "(" + (c.length ? c.map((e, k) => {
		if (!k) return e.value;
		const d = degree(c[k - 1].row, e.row);
		if (!labels) return (d.terms.length ? "⟨" + showCNF(d) + "⟩" : ",".repeat(d.fin + 1)) + e.value;
		// an entry on an infinite row that hangs from the same column as the entry before is 1 + that column's entry
		// there, so it is left out unless it is the top
		// an entry on an infinite row is left out when the next entry hangs from the same column: a run of entries with
		// one leg column is written by its last entry, which fixes where the run ends
		const skip = e => e.label.terms.length && e != c.at(-1) && e.leg == c[c.indexOf(e) + 1].leg;
		if (skip(e)) return "";
		return "," + (d.terms.length || d.fin || skip(c[k - 1]) ? showCNF(e.label) + ":" : "") + e.value;
	}).join("") : "0") + ")").join("");
}

return {expand, build, matrix};

})();

class notation {
	static title = "ε₀-DBMS";
	static header = "ε₀-DBMS (weak-magma ε₀-Y sequence as matrices)";
	static sequence = true;
	static labels = true;

	static parameters = [
		{type: "checkbox", id: "sequence", label: "Show ε₀-Y sequence"},
		{type: "checkbox", id: "labels", label: "Row labels (short)"},
	]

	static lessOrEqual(a, b) {
		for (let i = 0; i < a.length; i++) {
			if (i >= b.length) return false;
			if (a[i] != b[i]) return a[i] < b[i];
		}
		return a.length <= b.length;
	}

	static expandLimit(n) {
		return [1, n + 2];
	}

	static expand(a, n) {
		return e0DBMS.expand(a, n);
	}

	static isSuccessor(array) {
		return array.length == 0 || array.at(-1) == 1;
	}

	static toString(array) {
		return array.join(",");
	}

	static fromString(s) {
		return s ? s.split(",").map(Number) : [];
	}

	static convertToNotation(value) {
		const seq = notation.fromString(value);
		const str = e0DBMS.matrix(seq, notation.labels);
		return notation.sequence ? str + " = " + value : str;
	}
};

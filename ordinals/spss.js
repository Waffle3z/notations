// Conversion of SPSS sequences to three-row Bashicu matrices, for "Show BMS" of SPSS and LPSS (computer-tested). A column of
// SPSS is a pair whose second entry can jump, that is, be more than one above that of its nearest ancestor with a smaller one.

const SPSSMap = (() => {

// for each column its parent and the nearest ancestor with a smaller second entry (-1 if there is none)
function parents(s) {
	const parent = [], lower = [];
	s.forEach(([a, b], i) => {
		let p = i - 1;
		while (p >= 0 && s[p][0] >= a) p = parent[p];
		parent[i] = p;
		while (p >= 0 && s[p][1] >= b) p = parent[p];
		lower[i] = p;
	});
	return {parent, lower};
}

// whether later columns with the bad root r, an ancestor of column i, still raise column i: the child of r on the way to i
// jumps, and the next column is below that child or is a child of r that jumps too
function raised(s, parent, jumps, i, r) {
	let c = i;
	while (parent[c] != r) c = parent[c];
	return jumps(c) && i + 1 < s.length && (s[i + 1][0] > s[c][0] || parent[i + 1] == r && jumps(i + 1));
}

// An SPSS column whose second entry is g + 1 above that of its nearest lower ancestor becomes g matrix columns with a 1 in
// the third row, the first one with the others as children: (0,0)(1,5) is (0,0,0)(1,1,1)(2,2,1)(2,2,1)(2,2,1). If g = 0, it
// becomes one column with a 0 there.
function toMatrix(s) {
	const {parent, lower} = parents(s), out = [], first = [], last = [];
	const gap = s.map(([, b], i) => lower[i] < 0 ? 0 : b - s[lower[i]][1] - 1), jumps = i => gap[i] > 0 && lower[i] == parent[i];
	const add = (up, over, c) => (out.push([up ? up[0] + 1 : 0, over ? over[1] + 1 : 0, c]), out.at(-1));
	s.forEach((_, i) => {
		const p = parent[i], q = lower[i];
		if (!gap[i]) return first[i] = last[i] = add(first[p], q >= 0 && raised(s, parent, jumps, i, q) ? last[q] : first[q], 0);
		first[i] = last[i] = add(p == q ? last[q] : first[p], last[q], 1);
		for (let j = 1; j < gap[i]; j++) add(first[i], first[i], 1);
		if (parent.some((r, j) => r == i && jumps(j))) last[i] = add(first[i], first[i], 0);
	});
	return out;
}

// One step towards the standard matrix of the same order type, or null if the matrix is standard. A column y can be a copy
// of an earlier column x, made by an expansion with the bad root x. If the part from y on, moved back to the place of x, is
// larger than the part from x on, then the smaller part is absorbed, as in 1 + ω = ω.
function absorb(m) {
	const less = (c, d) => {
		for (let r = 0; r < 3; r++) if (c[r] != d[r]) return c[r] < d[r];
		return false;
	};
	const parent = [];
	m.forEach((c, i) => {
		parent[i] = [-1, -1, -1];
		for (let r = 0; r < 3 && c[r]; r++) {
			let p = r ? parent[i][r - 1] : i - 1;
			while (p >= 0 && m[p][r] >= c[r]) p = parent[p][Math.max(r - 1, 0)];
			parent[i][r] = p;
		}
	});
	const above = (x, y, r) => {
		while (y > x) y = parent[y][r];
		return y == x;
	};
	const end = x => {
		let i = x + 1;
		while (i < m.length && m[i][0] > m[x][0]) i++;
		return i;
	};
	for (let y = 1; y < m.length; y++) {
		for (let x = y - 1; x >= 0; x--) {
			if (parent[x][2] != parent[y][2]) continue;
			const same = parent[x][1] == parent[y][1];
			if (same ? !above(x, y, 0) && (parent[x][0] != parent[y][0] || end(x) != y) : !above(x, y, 1)) continue;
			const endX = end(x), endY = end(y), moved = [], second = [];
			let larger = false, i;
			for (i = y; i < endY; i++) {
				const p = parent[i][1];
				// a column that refers to one between x and y counts as between those that refer to x and those that refer to y
				second[i] = i == y ? m[x][1] : p >= y ? second[p] + 1 : p >= x ? m[x][1] + 0.5 : m[i][1];
				const c = [m[i][0] - m[y][0] + m[x][0], second[i], m[i][2]], full = [c[0], Math.ceil(c[1]), c[2]];
				if (!larger) {
					const old = x + i - y < endX ? m[x + i - y] : [-1, 0, 0];
					if (less(c, old)) break;
					larger = less(old, c);
				} else if (!same && !less(m[y], full)) break;
				moved.push(full);
			}
			if (!larger) continue;
			const [, b, c] = m[i - 1], stays = !same && (i < endY || !c && b && parent[i - 1][1] == y);
			return [...m.slice(0, x), ...moved, ...m.slice(stays ? y : endY)];
		}
	}
	return null;
}

// the standard matrix of the ordinal that an SPSS sequence stands for
function toBMS(s) {
	let m = toMatrix(s);
	for (let next; next = absorb(m); ) m = next;
	return m;
}

return {parents, raised, toBMS};

})();

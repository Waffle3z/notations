// SPSS, the weak subspecies pair sequence system, and LPrSS ψ (the subspecies primitive ψ function), which is the
// same notation written as terms: a column (d,k) is a ψ_k at depth d, applied to the sum of its children.
// Sequences starting 0, limit sup [(0,0)(1,n)]. The parent of the last column (d,k) is the nearest earlier column
// of smaller depth; its bad root is the nearest ancestor with a smaller label, or its parent if there is none. In
// the copies of the bad part, the depth rises by the difference of the depths. The label rises by one less than
// the difference of the labels, for the columns whose chain of such ancestors reaches the bad root.
//
// requires: ordinals/spss.js

const lexLess = (a, b) => {
	for (let i = 0; i < a.length && i < b.length; i++) {
		for (let j = 0; j < 2; j++) if (a[i][j] != b[i][j]) return a[i][j] < b[i][j];
	}
	return a.length < b.length;
};

// for each column its parent and the nearest ancestor with a smaller label (-1 if there is none)
function parents(s) {
	const parent = [], lower = [];
	s.forEach(([d, k], i) => {
		let p = i - 1;
		while (p >= 0 && s[p][0] >= d) p = parent[p];
		parent[i] = p;
		while (p >= 0 && s[p][1] >= k) p = parent[p];
		lower[i] = p;
	});
	return {parent, lower};
}

function expand(s, n) {
	const last = s.length - 1, {parent, lower} = parents(s);
	if (parent[last] < 0) return s.slice(0, -1);
	const labels = lower[last] >= 0, root = labels ? lower[last] : parent[last];
	const depth = labels ? s[last][0] - s[root][0] : 0, label = labels ? s[last][1] - s[root][1] - 1 : 0;
	const raised = i => i == root || i > root && raised(lower[i]);
	const out = s.slice(0, root);
	for (let j = 0; j < n; j++) {
		for (let i = root; i < last; i++) out.push([s[i][0] + depth * j, s[i][1] + (raised(i) ? label * j : 0)]);
	}
	return out;
}

// the sequence as a sum of terms, with symbol(k) for ψ_k and empty for the argument 0
function terms(s, symbol, empty) {
	let str = "", depth = -1;
	for (const [d, k] of s) {
		str += d > depth ? (d ? "(" : "") : (depth < 0 ? "" : empty) + ")".repeat(depth - d) + "+";
		str += symbol(k);
		depth = d;
	}
	return str + empty + ")".repeat(depth);
}

const digit = x => x < 36 ? x.toString(36).toUpperCase() : `(${x})`;
const subscript = k => String(k).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

// compressed, a column is written without its trailing zeros
const compress = s => s.map(c => c.slice(0, c.findLastIndex(x => x) + 1 || 1).map(digit).join("")).join(" ");
const columns = s => notation.compress ? compress(s) : notation.toString(s);

const forms = {
	pairs: columns,
	terms: s => terms(s, String, ""),
	psi: s => terms(s, k => "ψ" + subscript(k), "(0)"),
};

class notation {
	static title = "SPSS";
	static form = "pairs";
	static compress = false;
	static aliases = true;

	static parameters = [
		{legend: "Written as:", inputs: [
			{type: "radio", id: "form", value: "pairs", label: "SPSS: (0,0)(1,2)(2,1)"},
			{type: "radio", id: "form", value: "terms", label: "LPrSS ψ: 0(2(1))"},
			{type: "radio", id: "form", value: "psi", label: "LPrSS ψ: ψ₀(ψ₂(ψ₁(0)))"},
		]},
		{type: "checkbox", id: "aliases", label: "Show BMS"},
		{type: "checkbox", id: "compress", label: "Compressed", visibleIf: () => notation.form == "pairs" || notation.aliases},
	]

	static lessOrEqual(a, b) {
		return !lexLess(b, a);
	}

	// (0,0)(1,1) ; (0,0)(1,2) ; (0,0)(1,3) ; ...
	static expandLimit(n) {
		return [[0, 0], [1, n + 1]];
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

	// Below (0,0)(1,2)(2,3) the expansions are those of three-row Bashicu matrices: the column (d,k) whose nearest
	// ancestor with a smaller label is (e,j), with the matrix column (e,b,c), is (d, b + 1, k - j - 1).
	static toMatrix(s) {
		const {lower} = parents(s), matrix = [];
		s.forEach(([d, k], i) => {
			const p = lower[i];
			matrix.push(p < 0 ? [d, 0, k] : [d, matrix[p][1] + 1, k - s[p][1] - 1]);
		});
		return matrix;
	}

	// back from a matrix as BMS/notation.js has it: each entry is the distance to the parent in that row, or 0
	static fromParents(matrix) {
		const s = [], third = [];
		matrix.forEach(([a, b = 0, c = 0], i) => {
			third[i] = c && third[i - c] + 1;
			s.push([a && s[i - a][0] + 1, b && s[i - b][1] + 1 + third[i]]);
		});
		return s;
	}

	// conversion to ? sequences (for Compare/, with ordinals/mvb.js and ordinals/bms.js): EBO, the limit of ?, and
	// the ? sequence of an SPSS sequence below that limit
	static ebo = [[0, 0], [1, 2], [2, 2], [3, 1], [2, 0]];
	static qTop = [[0, 0], [1, 2], [2, 2], [3, 2], [3, 0]];

	static toQ(s) {
		const t = BMSMap.value(notation.toMatrix(s));
		return t && MVB.enc(t);
	}

	// a sequence in any of the forms above, or null if it isn't one
	static read(str) {
		str = str.replace(/\s+/g, " ").trim();
		let s;
		if (/^[\dA-Z]{1,2}( [\dA-Z]{1,2})*$/i.test(str)) s = str.split(" ").map(c => [parseInt(c[0], 36), parseInt(c[1] ?? "0", 36)]);
		else if (/^(\(\d+(, ?\d+)?\) ?)+$/.test(str)) s = [...str.matchAll(/\((\d+)(?:, ?(\d+))?\)/g)].map(m => [+m[1], +(m[2] ?? 0)]);
		else {
			let depth = 0;
			s = [];
			str = str.replaceAll(" ", "").replace(/[₀-₉]/g, c => "₀₁₂₃₄₅₆₇₈₉".indexOf(c));
			if (str.includes("ψ")) str = str.replace(/ψ_?/g, "").replaceAll("(0)", ""); // here (0) is the argument 0, not ψ₀(0)
			for (const c of str.match(/\d+|./g) ?? []) {
				if (c == "(") depth++;
				else if (c == ")") depth--;
				else if (c != "+") s.push([depth, +c]);
			}
			if (forms.terms(s) != str) return null;
		}
		return s.length && s.every(c => c.every(x => x >= 0)) ? s : null;
	}

	static convertToNotation(value) {
		if (!value) return "∅";
		const s = notation.fromString(value), str = forms[notation.form](s);
		return notation.aliases ? str + " = " + columns(SPSSMap.toBMS(s)) : str;
	}
};

// LOCF with letters of every degree, Ω, L, R = L[2], L[3], … Its limit is (0,0,0,0)(1,1,1,1) in BMS. The definition and the
// conversion are in ordinals/locf.js.
//
// requires: ordinals/locf.js

const digit = x => x < 36 ? x.toString(36).toUpperCase() : `(${x})`;

class notation {
	static title = "LOCF";
	static om = true;
	static psi = true;
	static plus = true;
	static r = true;
	static omx = true;
	static eps = true;
	static coef = true;
	static cnf = true;
	static telescope = false;
	static aliases = true;
	static compress = true;

	static parameters = [
		{type: "checkbox", id: "om", label: "Ω = ψ_L(0)"},
		{type: "checkbox", id: "psi", label: "ψ(x) = ψ_Ω(x)"},
		{type: "checkbox", id: "plus", label: "L⁺ = Ω_{L+1}"},
		{type: "checkbox", id: "r", label: "R = L[2]"},
		{type: "checkbox", id: "omx", label: "Ω₂ = ψ_L(1), L₂ = ψ_R(1), below fixed points"},
		{type: "checkbox", id: "eps", label: "ε₀ = ψ(Ω), below fixed points"},
		{type: "checkbox", id: "coef", visibleIf: () => !notation.cnf, label: "Coefficients (L+L = L·2)"},
		{type: "checkbox", id: "cnf", label: "Cantor normal form (L^L)"},
		{type: "checkbox", id: "telescope", label: "Telescoping (ψ(L) as ψ(ψ_L(L)))"},
		{type: "checkbox", id: "aliases", label: "Show BMS"},
		{type: "checkbox", id: "compress", visibleIf: () => notation.aliases, label: "Compressed BMS"},
	]

	static lessOrEqual(a, b) {
		return LOCF.compare(a, b) <= 0;
	}

	// 1, ψ(Ω_ω), ψ(L_ω), ψ(R_ω), ψ(L[3]_ω), ...
	static expandLimit(n) {
		return LOCF.limit(n);
	}

	static expand(x, n) {
		return LOCF.expand(x, n);
	}

	static isSuccessor(x) {
		return LOCF.isSuccessor(x);
	}

	static toString(x) {
		return LOCF.text(x);
	}

	static fromString(str) {
		return LOCF.parse(str);
	}

	static convertToNotation(value) {
		const x = LOCF.parse(value), term = LOCF.show(x, notation);
		if (!notation.aliases || !x.length) return term;
		if (value.length > 1000) return term + " = …"; // the matrix of a very long term takes too long to find
		// compressed, a column is written without its trailing zeros
		const compress = c => c.slice(0, c.findLastIndex(x => x) + 1 || 1).map(digit).join(""), matrix = LOCF.toBMS(x);
		if (!matrix) return term;
		return term + " = " + (notation.compress ? matrix.map(compress).join(" ") : matrix.map(c => `(${c.join(",")})`).join(""));
	}
};

export const DEFAULT_TEXT = `Paste any text here to create a word cloud. Words that appear more often will show up larger. Try an article, meeting notes, a speech, or song lyrics to quickly spot the terms that stand out.`;

/** Neon Night Market palette: pink, cyan, lime, amber, violet. */
export const DEFAULT_COLORS = [
	"#E879A8",
	"#6CCFDD",
	"#B5D884",
	"#E8B464",
	"#9A88E6",
];
export const DEFAULT_BG = "#13111C";

/** Common English words excluded when "filter common words" is on. */
export const DEFAULT_STOPWORDS = [
	"a",
	"an",
	"and",
	"are",
	"as",
	"at",
	"be",
	"by",
	"for",
	"from",
	"has",
	"he",
	"in",
	"is",
	"it",
	"its",
	"of",
	"on",
	"that",
	"the",
	"to",
	"was",
	"were",
	"will",
	"with",
] as const;

export type TokenizeOptions = {
	/** When set, tokens in this set (lowercased) are excluded from counts. */
	exclude?: Set<string>;
};

const CURLY_APOSTROPHE = /[’‘ʼ]/g;
const EN_DASH = /–/g;
/** Letters, numbers, and punctuation that can sit inside a word. */
const WORD_SEPARATOR = /[^\p{L}\p{N}'’‘ʼ\-–]+/u;

/**
 * Normalize one word for counting and for exclude-list matching.
 * Curly apostrophes and en dashes become the ASCII forms, and quotes or
 * hyphens stuck to the edges are removed so "don't" stays one word while
 * "'hello'" and "James'" still match hello and james.
 */
export function normalizeWordToken(raw: string): string {
	return raw
		.trim()
		.toLowerCase()
		.replace(CURLY_APOSTROPHE, "'")
		.replace(EN_DASH, "-")
		.replace(/^['-]+|['-]+$/g, "");
}

export function tokenizeAndCount(
	text: string,
	options?: TokenizeOptions,
): { text: string; value: number }[] {
	const exclude = options?.exclude;
	const counts = new Map<string, number>();
	for (const part of text.split(WORD_SEPARATOR)) {
		const token = normalizeWordToken(part);
		if (!token || exclude?.has(token)) continue;
		counts.set(token, (counts.get(token) ?? 0) + 1);
	}
	return Array.from(counts.entries())
		.map(([text, value]) => ({ text, value }))
		.sort((a, b) => b.value - a.value);
}

/** Default number of words drawn. Long texts stay readable and layout stays fast. */
export const DEFAULT_MAX_CLOUD_WORDS = 100;
export const MIN_CLOUD_WORDS = 1;
export const MAX_CLOUD_WORDS = 400;

/**
 * Keep the highest-frequency words, up to `maxWords`.
 * Order is unchanged when nothing is dropped. A longer list is ranked by
 * `value` (stable for ties) and then sliced.
 */
export function limitCloudWords<T extends { value: number }>(
	words: readonly T[],
	maxWords: number,
): T[] {
	const cap = Math.floor(maxWords);
	if (!Number.isFinite(cap) || cap < 1 || words.length <= cap) {
		return [...words];
	}
	return [...words].sort((a, b) => b.value - a.value).slice(0, cap);
}

export const SCALE_OPTIONS = [
	{ value: "linear", label: "Linear" },
	{ value: "sqrt", label: "Square root" },
	{ value: "log", label: "Logarithmic" },
] as const;

export type ScaleType = (typeof SCALE_OPTIONS)[number]["value"];

export const SPIRAL_OPTIONS = [
	{ value: "archimedean", label: "Archimedean" },
	{ value: "rectangular", label: "Rectangular" },
] as const;

export type SpiralType = (typeof SPIRAL_OPTIONS)[number]["value"];

export const FONT_FAMILY_OPTIONS = [
	{ value: "system-ui", label: "System UI" },
	{ value: "Inter", label: "Inter" },
	{ value: "Georgia", label: "Georgia" },
	{ value: "Times New Roman", label: "Times New Roman" },
	{ value: "Courier New", label: "Courier New" },
	{ value: "sans-serif", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
	{ value: "Unbounded", label: "Unbounded" },
] as const;

export const DEFAULT_FONT_FAMILY = "Unbounded";

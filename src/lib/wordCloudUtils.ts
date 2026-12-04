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

/**
 * Common English words excluded when "filter common words" is on.
 * Includes short function words and contractions that tokenize as whole words.
 */
export const DEFAULT_STOPWORDS = [
	"a",
	"about",
	"after",
	"again",
	"against",
	"all",
	"also",
	"am",
	"an",
	"and",
	"any",
	"are",
	"aren't",
	"as",
	"at",
	"be",
	"because",
	"been",
	"before",
	"being",
	"between",
	"both",
	"but",
	"by",
	"can",
	"can't",
	"could",
	"couldn't",
	"did",
	"didn't",
	"do",
	"does",
	"doesn't",
	"doing",
	"don't",
	"down",
	"during",
	"each",
	"few",
	"for",
	"from",
	"further",
	"had",
	"hadn't",
	"has",
	"hasn't",
	"have",
	"haven't",
	"having",
	"he",
	"he'd",
	"he'll",
	"he's",
	"her",
	"here",
	"hers",
	"herself",
	"him",
	"himself",
	"his",
	"how",
	"i",
	"i'd",
	"i'll",
	"i'm",
	"i've",
	"if",
	"in",
	"into",
	"is",
	"isn't",
	"it",
	"it's",
	"its",
	"itself",
	"just",
	"me",
	"more",
	"most",
	"my",
	"myself",
	"no",
	"nor",
	"not",
	"of",
	"off",
	"on",
	"once",
	"only",
	"or",
	"other",
	"our",
	"ours",
	"ourselves",
	"out",
	"over",
	"own",
	"same",
	"she",
	"she'd",
	"she'll",
	"she's",
	"should",
	"shouldn't",
	"so",
	"some",
	"such",
	"than",
	"that",
	"the",
	"their",
	"theirs",
	"them",
	"themselves",
	"then",
	"there",
	"these",
	"they",
	"they'd",
	"they'll",
	"they're",
	"they've",
	"this",
	"those",
	"through",
	"to",
	"too",
	"under",
	"until",
	"up",
	"very",
	"was",
	"wasn't",
	"we",
	"we'd",
	"we'll",
	"we're",
	"we've",
	"were",
	"weren't",
	"what",
	"when",
	"where",
	"which",
	"while",
	"who",
	"whom",
	"why",
	"will",
	"with",
	"won't",
	"would",
	"wouldn't",
	"you",
	"you'd",
	"you'll",
	"you're",
	"you've",
	"your",
	"yours",
	"yourself",
	"yourselves",
] as const;

export type TokenMode = "words" | "bigrams" | "trigrams";

export const TOKEN_MODE_OPTIONS = [
	{ value: "words", label: "Single words", ngramSize: 1 },
	{ value: "bigrams", label: "Two-word phrases", ngramSize: 2 },
	{ value: "trigrams", label: "Three-word phrases", ngramSize: 3 },
] as const satisfies ReadonlyArray<{
	value: TokenMode;
	label: string;
	ngramSize: number;
}>;

export function ngramSizeForTokenMode(mode: TokenMode = "words"): number {
	const match = TOKEN_MODE_OPTIONS.find((option) => option.value === mode);
	return match?.ngramSize ?? 1;
}

export type TokenizeOptions = {
	/** When set, tokens in this set (lowercased) are excluded from counts. */
	exclude?: Set<string>;
	/**
	 * Sliding n-gram size over normalized tokens. Defaults to 1 (single words).
	 * Excluded tokens are dropped from the stream before n-grams are built, so
	 * stopword filtering still shapes phrase clouds.
	 */
	ngramSize?: number;
};

const CURLY_APOSTROPHE = /[’‘ʼ]/g;
const DASH_VARIANTS = /[–—―]/g;
/** Letters, numbers, and punctuation that can sit inside a word. */
const WORD_SEPARATOR = /[^\p{L}\p{N}'’‘ʼ\-–—―]+/u;

/**
 * Normalize one word for counting and for exclude-list matching.
 * Curly apostrophes and dash variants become ASCII forms, and quotes or
 * hyphens stuck to the edges are removed so "don't" stays one word while
 * "'hello'" and "James'" still match hello and james.
 */
export function normalizeWordToken(raw: string): string {
	return raw
		.trim()
		.toLowerCase()
		.replace(CURLY_APOSTROPHE, "'")
		.replace(DASH_VARIANTS, "-")
		.replace(/^['-]+|['-]+$/g, "");
}

export function tokenizeAndCount(
	text: string,
	options?: TokenizeOptions,
): { text: string; value: number }[] {
	const exclude = options?.exclude;
	const ngramSize = Math.max(1, Math.floor(options?.ngramSize ?? 1));
	const tokens: string[] = [];
	for (const part of text.split(WORD_SEPARATOR)) {
		const token = normalizeWordToken(part);
		if (!token || exclude?.has(token)) continue;
		tokens.push(token);
	}

	const counts = new Map<string, number>();
	if (ngramSize === 1) {
		for (const token of tokens) {
			counts.set(token, (counts.get(token) ?? 0) + 1);
		}
	} else {
		for (let index = 0; index <= tokens.length - ngramSize; index += 1) {
			const gram = tokens.slice(index, index + ngramSize).join(" ");
			counts.set(gram, (counts.get(gram) ?? 0) + 1);
		}
	}

	return Array.from(counts.entries())
		.map(([tokenText, value]) => ({ text: tokenText, value }))
		.sort((a, b) => b.value - a.value);
}

/** Default number of words drawn. Long texts stay readable and layout stays fast. */
export const DEFAULT_MAX_CLOUD_WORDS = 100;
export const MIN_CLOUD_WORDS = 1;
export const MAX_CLOUD_WORDS = 400;

/** Drop one-letter leftovers and similar short tokens when raised above 1. */
export const DEFAULT_MIN_WORD_LENGTH = 1;
export const MIN_WORD_LENGTH = 1;
export const MAX_WORD_LENGTH = 12;

/** Keep words whose text is at least `minLength` characters long. */
export function filterWordsByMinLength<T extends { text: string }>(
	words: readonly T[],
	minLength: number,
): T[] {
	const floor = Math.floor(minLength);
	if (!Number.isFinite(floor) || floor <= 1) {
		return [...words];
	}
	return words.filter((word) => word.text.length >= floor);
}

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

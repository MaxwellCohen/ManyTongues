import { describe, expect, it } from "vitest";
import {
	DEFAULT_BG,
	DEFAULT_COLORS,
	DEFAULT_FONT_FAMILY,
	DEFAULT_MAX_CLOUD_WORDS,
	DEFAULT_MIN_WORD_LENGTH,
	DEFAULT_STOPWORDS,
	DEFAULT_TEXT,
	FONT_FAMILY_OPTIONS,
	filterWordsByMinLength,
	limitCloudWords,
	normalizeWordToken,
	SCALE_OPTIONS,
	tokenizeAndCount,
} from "./wordCloudUtils";

describe("tokenizeAndCount", () => {
	it("returns empty array for empty string", () => {
		expect(tokenizeAndCount("")).toEqual([]);
	});

	it("returns empty array for whitespace only", () => {
		expect(tokenizeAndCount("   \n\t  ")).toEqual([]);
	});

	it("counts words and sorts by frequency descending", () => {
		const result = tokenizeAndCount("hello world hello");
		expect(result).toEqual([
			{ text: "hello", value: 2 },
			{ text: "world", value: 1 },
		]);
	});

	it("normalizes to lowercase", () => {
		const result = tokenizeAndCount("Hello HELLO hello");
		expect(result).toEqual([{ text: "hello", value: 3 }]);
	});

	it("strips non-letter and non-number characters", () => {
		const result = tokenizeAndCount("hello, world! (test)");
		expect(result).toEqual([
			{ text: "hello", value: 1 },
			{ text: "world", value: 1 },
			{ text: "test", value: 1 },
		]);
	});

	it("handles unicode letters and numbers", () => {
		const result = tokenizeAndCount("café 123 résumé");
		expect(result).toEqual([
			{ text: "café", value: 1 },
			{ text: "123", value: 1 },
			{ text: "résumé", value: 1 },
		]);
	});

	it("excludes words in options.exclude set", () => {
		const result = tokenizeAndCount("the cat and the dog", {
			exclude: new Set(["the", "and"]),
		});
		expect(result).toEqual([
			{ text: "cat", value: 1 },
			{ text: "dog", value: 1 },
		]);
	});

	it("counts bigrams after dropping excluded tokens from the stream", () => {
		const result = tokenizeAndCount("the quick brown fox jumps", {
			exclude: new Set(["the"]),
			ngramSize: 2,
		});
		expect(result).toEqual([
			{ text: "quick brown", value: 1 },
			{ text: "brown fox", value: 1 },
			{ text: "fox jumps", value: 1 },
		]);
	});

	it("counts trigrams and ranks repeated phrases first", () => {
		const result = tokenizeAndCount(
			"one two three one two three four five six",
			{ ngramSize: 3 },
		);
		expect(result[0]).toEqual({ text: "one two three", value: 2 });
		expect(result.map((entry) => entry.text)).toContain("four five six");
	});

	it("returns no n-grams when the stream is shorter than ngramSize", () => {
		expect(tokenizeAndCount("only two", { ngramSize: 3 })).toEqual([]);
	});

	it("exclude is case-insensitive (tokens are lowercased)", () => {
		const result = tokenizeAndCount("The Cat", {
			exclude: new Set(["the"]),
		});
		expect(result).toEqual([{ text: "cat", value: 1 }]);
	});

	it("keeps contractions and hyphenated words intact", () => {
		const result = tokenizeAndCount(
			"Don't stop COVID-19 well-known it's o'clock",
		);
		expect(result.map((word) => word.text)).toEqual([
			"don't",
			"stop",
			"covid-19",
			"well-known",
			"it's",
			"o'clock",
		]);
	});

	it("folds curly apostrophes and dash variants into the same tokens", () => {
		const result = tokenizeAndCount(
			"Don’t Don’t well–known well—known well-known",
		);
		expect(result).toEqual([
			{ text: "well-known", value: 3 },
			{ text: "don't", value: 2 },
		]);
	});

	it("strips quotation marks and trailing possessives from the edges", () => {
		const result = tokenizeAndCount("'Hello' James' world");
		expect(result).toEqual([
			{ text: "hello", value: 1 },
			{ text: "james", value: 1 },
			{ text: "world", value: 1 },
		]);
	});

	it("matches exclude entries after the same normalization", () => {
		const result = tokenizeAndCount("Don’t stop", {
			exclude: new Set([normalizeWordToken("Don’t")]),
		});
		expect(result).toEqual([{ text: "stop", value: 1 }]);
	});
});

describe("normalizeWordToken", () => {
	it("lowercases and trims", () => {
		expect(normalizeWordToken("  Hello  ")).toBe("hello");
	});

	it("returns an empty string for punctuation-only input", () => {
		expect(normalizeWordToken("---")).toBe("");
		expect(normalizeWordToken("''")).toBe("");
	});
});

describe("filterWordsByMinLength", () => {
	const words = [
		{ text: "a", value: 4 },
		{ text: "to", value: 3 },
		{ text: "cloud", value: 2 },
	];

	it("keeps every word when the floor is 1 or invalid", () => {
		expect(filterWordsByMinLength(words, 1)).toEqual(words);
		expect(filterWordsByMinLength(words, DEFAULT_MIN_WORD_LENGTH)).toEqual(
			words,
		);
		expect(filterWordsByMinLength(words, Number.NaN)).toEqual(words);
	});

	it("drops tokens shorter than the floor", () => {
		expect(filterWordsByMinLength(words, 2)).toEqual([
			{ text: "to", value: 3 },
			{ text: "cloud", value: 2 },
		]);
		expect(filterWordsByMinLength(words, 3)).toEqual([
			{ text: "cloud", value: 2 },
		]);
	});
});

describe("limitCloudWords", () => {
	const words = [
		{ text: "rare", value: 1 },
		{ text: "common", value: 5 },
		{ text: "medium", value: 3 },
	];

	it("returns every word when the list is already within the cap", () => {
		expect(limitCloudWords(words, 10)).toEqual(words);
	});

	it("does not mutate the input list", () => {
		const input = [...words];
		limitCloudWords(input, 1);
		expect(input).toEqual(words);
	});

	it("keeps the highest frequencies when the list is longer than the cap", () => {
		expect(limitCloudWords(words, 2)).toEqual([
			{ text: "common", value: 5 },
			{ text: "medium", value: 3 },
		]);
	});

	it("keeps earlier ties ahead of later ones", () => {
		const tied = [
			{ text: "alpha", value: 2 },
			{ text: "beta", value: 2 },
			{ text: "gamma", value: 1 },
		];
		expect(limitCloudWords(tied, 2).map((word) => word.text)).toEqual([
			"alpha",
			"beta",
		]);
	});

	it("ignores a cap that is not a positive integer", () => {
		expect(limitCloudWords(words, Number.NaN)).toEqual(words);
		expect(limitCloudWords(words, 0)).toEqual(words);
	});

	it("uses a default cap large enough for a short note and small enough to layout", () => {
		expect(DEFAULT_MAX_CLOUD_WORDS).toBe(100);
	});
});

describe("wordCloudUtils constants", () => {
	it("exports DEFAULT_TEXT", () => {
		expect(DEFAULT_TEXT).toContain("Paste any text");
	});

	it("exports DEFAULT_COLORS", () => {
		expect(DEFAULT_COLORS).toEqual([
			"#E879A8",
			"#6CCFDD",
			"#B5D884",
			"#E8B464",
			"#9A88E6",
		]);
	});

	it("exports DEFAULT_BG", () => {
		expect(DEFAULT_BG).toBe("#13111C");
	});

	it("exports DEFAULT_FONT_FAMILY", () => {
		expect(DEFAULT_FONT_FAMILY).toBe("Unbounded");
	});

	it("exports DEFAULT_STOPWORDS with common English words", () => {
		expect(DEFAULT_STOPWORDS).toContain("the");
		expect(DEFAULT_STOPWORDS).toContain("of");
		expect(DEFAULT_STOPWORDS).toContain("and");
		expect(DEFAULT_STOPWORDS).toContain("you");
		expect(DEFAULT_STOPWORDS).toContain("this");
		expect(DEFAULT_STOPWORDS).toContain("but");
		expect(DEFAULT_STOPWORDS).toContain("or");
		expect(DEFAULT_STOPWORDS).toContain("not");
		expect(DEFAULT_STOPWORDS).toContain("have");
		expect(DEFAULT_STOPWORDS).toContain("don't");
		expect(DEFAULT_STOPWORDS).toContain("it's");
		expect(DEFAULT_STOPWORDS).toContain("we're");
	});

	it("keeps DEFAULT_STOPWORDS sorted and unique", () => {
		const list = [...DEFAULT_STOPWORDS];
		expect(list).toEqual([...list].sort((a, b) => a.localeCompare(b)));
		expect(new Set(list).size).toBe(list.length);
	});

	it("exports SCALE_OPTIONS", () => {
		expect(SCALE_OPTIONS).toHaveLength(3);
		expect(SCALE_OPTIONS[0]).toEqual({ value: "linear", label: "Linear" });
	});

	it("exports FONT_FAMILY_OPTIONS", () => {
		expect(FONT_FAMILY_OPTIONS.length).toBeGreaterThan(0);
		expect(FONT_FAMILY_OPTIONS[0]).toEqual({
			value: "system-ui",
			label: "System UI",
		});
	});
});

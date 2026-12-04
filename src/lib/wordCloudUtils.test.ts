import { describe, expect, it } from "vitest";
import {
	DEFAULT_BG,
	DEFAULT_COLORS,
	DEFAULT_FONT_FAMILY,
	DEFAULT_STOPWORDS,
	DEFAULT_TEXT,
	FONT_FAMILY_OPTIONS,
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

	it("folds curly apostrophes and en dashes into the same tokens", () => {
		const result = tokenizeAndCount("Don’t Don’t well–known well-known");
		expect(result).toEqual([
			{ text: "don't", value: 2 },
			{ text: "well-known", value: 2 },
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

import { describe, expect, it } from "vitest";
import {
	DEFAULT_GENERATOR_SEARCH,
	getGeneratorPalette,
	getGeneratorSearchForUrl,
	resolveGeneratorSearch,
} from "./textCloudState";

describe("resolveGeneratorSearch", () => {
	it("returns defaults when search is empty", () => {
		const result = resolveGeneratorSearch({});
		expect(result.input).toBe(DEFAULT_GENERATOR_SEARCH.input);
		expect(result.engine).toBe("experimental");
		expect(result.filterStopwords).toBe(false);
	});

	it("merges partial search", () => {
		const result = resolveGeneratorSearch({ input: "custom" });
		expect(result.input).toBe("custom");
	});

	it("handles colors array", () => {
		const result = resolveGeneratorSearch({ colors: ["#111", "#222"] });
		expect(result.colors).toEqual(["#111", "#222"]);
	});

	it("resolves classic engine from search", () => {
		const result = resolveGeneratorSearch({ engine: "classic" });
		expect(result.engine).toBe("classic");
	});
});

describe("getGeneratorSearchForUrl", () => {
	it("returns diff from defaults", () => {
		const state = { ...DEFAULT_GENERATOR_SEARCH, input: "custom" };
		expect(getGeneratorSearchForUrl(state)).toEqual({ input: "custom" });
	});

	it("omits default experimental engine", () => {
		expect(getGeneratorSearchForUrl(DEFAULT_GENERATOR_SEARCH)).toEqual({});
	});

	it("includes a non-default word cap", () => {
		const state = { ...DEFAULT_GENERATOR_SEARCH, maxWords: 40 };
		expect(getGeneratorSearchForUrl(state)).toEqual({ maxWords: 40 });
	});

	it("resolves the default word cap when the url omits it", () => {
		expect(resolveGeneratorSearch({}).maxWords).toBe(
			DEFAULT_GENERATOR_SEARCH.maxWords,
		);
	});

	it("includes a non-default minimum word length", () => {
		const state = { ...DEFAULT_GENERATOR_SEARCH, minWordLength: 3 };
		expect(getGeneratorSearchForUrl(state)).toEqual({ minWordLength: 3 });
	});

	it("includes classic engine in URL diff", () => {
		const state = { ...DEFAULT_GENERATOR_SEARCH, engine: "classic" as const };
		expect(getGeneratorSearchForUrl(state)).toEqual({ engine: "classic" });
	});

	it("omits default word token mode and keeps phrase modes in the url", () => {
		expect(resolveGeneratorSearch({}).tokenMode).toBe("words");
		expect(
			getGeneratorSearchForUrl({
				...DEFAULT_GENERATOR_SEARCH,
				tokenMode: "words",
			}),
		).toEqual({});
		expect(
			getGeneratorSearchForUrl({
				...DEFAULT_GENERATOR_SEARCH,
				tokenMode: "bigrams",
			}),
		).toEqual({ tokenMode: "bigrams" });
	});
});

describe("getGeneratorPalette", () => {
	it("returns valid hex colors", () => {
		expect(getGeneratorPalette(["#111111", "#222222"])).toEqual([
			"#111111",
			"#222222",
		]);
	});

	it("falls back to default when invalid", () => {
		expect(getGeneratorPalette(["invalid"])).toEqual(
			DEFAULT_GENERATOR_SEARCH.colors,
		);
	});
});

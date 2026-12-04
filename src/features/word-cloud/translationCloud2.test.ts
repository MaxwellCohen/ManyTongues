import { describe, expect, it } from "vitest";
import {
	buildTranslationPageWordCloudOptions,
	degToRad,
	makeTranslationWeightFactor,
	withFontFallback,
} from "./translationCloud2";
import { DEFAULT_TRANSLATOR_SEARCH } from "./translatorSearchState";

describe("makeTranslationWeightFactor", () => {
	it("sizes the source phrase so long text still fits", () => {
		const short = makeTranslationWeightFactor("hi");
		const long = makeTranslationWeightFactor(
			"everything will eventually be alright someday",
		);
		expect(short(12)).toBeGreaterThan(long(12));
		expect(long(12)).toBeGreaterThanOrEqual(32);
		expect(short(3)).toBeLessThan(short(12));
	});
});

describe("withFontFallback", () => {
	it("adds system fallbacks when a family is set", () => {
		expect(withFontFallback("Unbounded")).toBe(
			"Unbounded, system-ui, sans-serif",
		);
	});

	it("falls back when the family is missing", () => {
		expect(withFontFallback(undefined)).toBe("system-ui, sans-serif");
		expect(withFontFallback("  ")).toBe("system-ui, sans-serif");
	});
});

describe("degToRad", () => {
	it("converts degrees to radians", () => {
		expect(degToRad(180)).toBeCloseTo(Math.PI);
		expect(degToRad(-90)).toBeCloseTo(-Math.PI / 2);
	});
});

describe("buildTranslationPageWordCloudOptions", () => {
	it("builds experimental options from translator search state", () => {
		const weightFactor = makeTranslationWeightFactor("hello");
		const options = buildTranslationPageWordCloudOptions(
			{
				...DEFAULT_TRANSLATOR_SEARCH,
				fontFamily: "Unbounded",
				cloud2Color: "random-light",
				cloud2Ellipticity: 2,
			},
			weightFactor,
		);

		expect(options.fontFamily).toContain("Unbounded");
		expect(options.color).toBe("random-light");
		expect(options.ellipticity).toBe(1);
		expect(options.weightFactor).toBe(weightFactor);
		expect(options.minRotation).toBeCloseTo(degToRad(-90));
	});

	it("uses a palette function for custom colors", () => {
		const options = buildTranslationPageWordCloudOptions(
			{
				...DEFAULT_TRANSLATOR_SEARCH,
				cloud2Color: "custom",
				colors: ["#111111", "#222222"],
			},
			() => 20,
		);
		expect(typeof options.color).toBe("function");
		if (typeof options.color !== "function") return;
		expect(options.color("alpha", 1, 12)).toMatch(/^#/);
	});
});

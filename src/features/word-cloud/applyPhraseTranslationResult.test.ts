import { describe, expect, it, vi } from "vitest";
import { applyPhraseTranslationResult } from "./applyPhraseTranslationResult";
import { DEFAULT_TRANSLATOR_SEARCH } from "./translatorSearchState";

describe("applyPhraseTranslationResult", () => {
	it("maps a successful result into translations and a translated url patch", () => {
		vi.spyOn(Math, "random").mockReturnValue(0);
		const result = applyPhraseTranslationResult(
			{ ok: true, translations: { fr: "bonjour", es: "hola" } },
			{ ...DEFAULT_TRANSLATOR_SEARCH, input: "hello", weights: "" },
			"hello",
		);

		expect(result.error).toBeNull();
		expect(result.translations.get("fr")).toBe("bonjour");
		expect(result.translations.get("es")).toBe("hola");
		expect(result.urlPatch).toEqual(
			expect.objectContaining({
				input: "hello",
				translated: true,
			}),
		);
		vi.restoreAllMocks();
	});

	it("keeps existing weights and drops hidden languages that disappeared", () => {
		const result = applyPhraseTranslationResult(
			{ ok: true, translations: { fr: "bonjour" } },
			{
				...DEFAULT_TRANSLATOR_SEARCH,
				input: "hello",
				weights: "fr:4,es:2",
				hiddenLanguages: ["es", "fr"],
			},
			"hello",
		);

		expect(result.urlPatch.weights).toContain("fr:4");
		expect(result.urlPatch.hiddenLanguages).toEqual(["fr"]);
	});

	it("formats provider failures and clears translations", () => {
		const result = applyPhraseTranslationResult(
			{
				ok: false,
				error: "We couldn't generate translations for that phrase.",
				failedProviders: ["google", "microsoft"],
			},
			DEFAULT_TRANSLATOR_SEARCH,
			"hello",
		);

		expect(result.translations.size).toBe(0);
		expect(result.error).toMatch(/Google and Microsoft/);
		// Default translated:false is omitted from the compact URL patch.
		expect(result.urlPatch.translated).toBeUndefined();
	});

	it("optionally syncs the phrase into the url on failure", () => {
		const result = applyPhraseTranslationResult(
			{ ok: false, error: "rate limited" },
			DEFAULT_TRANSLATOR_SEARCH,
			"new phrase",
			{ syncInputOnFailure: true },
		);

		expect(result.urlPatch.input).toBe("new phrase");
		expect(result.urlPatch.translated).toBeUndefined();
	});

	it("can override sourceLanguage in the url patch", () => {
		const result = applyPhraseTranslationResult(
			{ ok: true, translations: { fr: "bonjour" } },
			{ ...DEFAULT_TRANSLATOR_SEARCH, sourceLanguage: "en", weights: "" },
			"hola",
			{ sourceLanguage: "es" },
		);

		expect(result.urlPatch.sourceLanguage).toBe("es");
		expect(result.urlPatch.input).toBe("hola");
	});
});

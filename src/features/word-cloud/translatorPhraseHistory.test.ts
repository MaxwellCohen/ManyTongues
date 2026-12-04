import { describe, expect, it } from "vitest";
import {
	clearRecentTranslatorPhrases,
	readRecentTranslatorPhrases,
	rememberTranslatorPhrase,
	TRANSLATOR_PHRASE_HISTORY_KEY,
	TRANSLATOR_PHRASE_HISTORY_MAX,
} from "./translatorPhraseHistory";

function memoryStorage(initial: Record<string, string> = {}) {
	const data = { ...initial };
	return {
		getItem: (key: string) => (key in data ? data[key] : null),
		setItem: (key: string, value: string) => {
			data[key] = value;
		},
		removeItem: (key: string) => {
			delete data[key];
		},
		data,
	};
}

describe("translatorPhraseHistory", () => {
	it("remembers newest phrases first and dedupes by phrase+language", () => {
		const storage = memoryStorage();
		rememberTranslatorPhrase("hello", "en", storage, 1);
		rememberTranslatorPhrase("hola", "es", storage, 2);
		rememberTranslatorPhrase("HELLO", "en", storage, 3);

		expect(readRecentTranslatorPhrases(storage)).toEqual([
			{ phrase: "HELLO", sourceLanguage: "en", savedAt: 3 },
			{ phrase: "hola", sourceLanguage: "es", savedAt: 2 },
		]);
	});

	it("caps the list length", () => {
		const storage = memoryStorage();
		for (let i = 0; i < TRANSLATOR_PHRASE_HISTORY_MAX + 3; i++) {
			rememberTranslatorPhrase(`phrase-${i}`, "en", storage, i);
		}
		expect(readRecentTranslatorPhrases(storage)).toHaveLength(
			TRANSLATOR_PHRASE_HISTORY_MAX,
		);
		expect(readRecentTranslatorPhrases(storage)[0]?.phrase).toBe(
			`phrase-${TRANSLATOR_PHRASE_HISTORY_MAX + 2}`,
		);
	});

	it("clears history and ignores corrupt storage", () => {
		const storage = memoryStorage({
			[TRANSLATOR_PHRASE_HISTORY_KEY]: "{not-json",
		});
		expect(readRecentTranslatorPhrases(storage)).toEqual([]);
		storage.setItem(
			TRANSLATOR_PHRASE_HISTORY_KEY,
			JSON.stringify([{ phrase: "ok", sourceLanguage: "en", savedAt: 1 }]),
		);
		clearRecentTranslatorPhrases(storage);
		expect(storage.data[TRANSLATOR_PHRASE_HISTORY_KEY]).toBeUndefined();
	});
});

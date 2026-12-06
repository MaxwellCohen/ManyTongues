import { describe, expect, it } from "vitest";
import {
	clearStoredTextCloudInput,
	getTextCloudSearchForUrl,
	readStoredTextCloudInput,
	resolveTextCloudPageSearch,
	shouldStoreTextCloudInputLocally,
	TEXT_CLOUD_INPUT_STORAGE_KEY,
	TEXT_CLOUD_URL_INPUT_MAX_CHARS,
	writeStoredTextCloudInput,
} from "./textCloudInputStorage";
import { DEFAULT_GENERATOR_SEARCH } from "./textCloudState";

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

describe("shouldStoreTextCloudInputLocally", () => {
	it("keeps short drafts in the url", () => {
		expect(shouldStoreTextCloudInputLocally("hello cloud")).toBe(false);
		expect(
			shouldStoreTextCloudInputLocally(
				"a".repeat(TEXT_CLOUD_URL_INPUT_MAX_CHARS),
			),
		).toBe(false);
	});

	it("parks longer drafts on device", () => {
		expect(
			shouldStoreTextCloudInputLocally(
				"a".repeat(TEXT_CLOUD_URL_INPUT_MAX_CHARS + 1),
			),
		).toBe(true);
	});
});

describe("text cloud input storage", () => {
	it("reads and clears session values", () => {
		const storage = memoryStorage({
			[TEXT_CLOUD_INPUT_STORAGE_KEY]: "stored article",
		});
		expect(readStoredTextCloudInput(storage)).toBe("stored article");
		clearStoredTextCloudInput(storage);
		expect(readStoredTextCloudInput(storage)).toBeNull();
	});

	it("swallows storage write failures and reports them", () => {
		const storage = {
			setItem: () => {
				throw new Error("quota");
			},
			removeItem: () => {
				throw new Error("denied");
			},
			getItem: () => {
				throw new Error("denied");
			},
		};
		expect(writeStoredTextCloudInput("x", storage)).toBe(false);
		expect(() => clearStoredTextCloudInput(storage)).not.toThrow();
		expect(readStoredTextCloudInput(storage)).toBeNull();
	});
});

describe("resolveTextCloudPageSearch", () => {
	it("prefers an explicit url input over session storage", () => {
		const storage = memoryStorage({
			[TEXT_CLOUD_INPUT_STORAGE_KEY]: "local draft",
		});
		const resolved = resolveTextCloudPageSearch(
			{ input: "shared phrase", inputLocal: true },
			storage,
		);
		expect(resolved.input).toBe("shared phrase");
	});

	it("restores session storage only when inputLocal is set", () => {
		const storage = memoryStorage({
			[TEXT_CLOUD_INPUT_STORAGE_KEY]: "local draft",
		});
		expect(
			resolveTextCloudPageSearch({ inputLocal: true }, storage).input,
		).toBe("local draft");
	});

	it("does not leak a local draft into shared urls that omit input", () => {
		const storage = memoryStorage({
			[TEXT_CLOUD_INPUT_STORAGE_KEY]: "recipient private article",
		});
		const resolved = resolveTextCloudPageSearch(
			{ tokenMode: "bigrams", maxWords: 40 },
			storage,
		);
		expect(resolved.input).toBe(DEFAULT_GENERATOR_SEARCH.input);
		expect(resolved.tokenMode).toBe("bigrams");
		expect(resolved.maxWords).toBe(40);
	});

	it("skips storage when storage is null (SSR / pre-hydration)", () => {
		const resolved = resolveTextCloudPageSearch({ inputLocal: true }, null);
		expect(resolved.input).toBe(DEFAULT_GENERATOR_SEARCH.input);
	});

	it("falls back to defaults when neither url nor storage has input", () => {
		const resolved = resolveTextCloudPageSearch(
			{ inputLocal: true },
			memoryStorage(),
		);
		expect(resolved.input).toBe(DEFAULT_GENERATOR_SEARCH.input);
		expect(resolved.inputLocal).toBe(false);
	});
});

describe("getTextCloudSearchForUrl", () => {
	it("writes long input to storage and marks inputLocal in the url diff", () => {
		const storage = memoryStorage();
		const long = "L".repeat(TEXT_CLOUD_URL_INPUT_MAX_CHARS + 20);
		const state = { ...DEFAULT_GENERATOR_SEARCH, input: long, maxWords: 40 };
		const diff = getTextCloudSearchForUrl(state, storage);

		expect(diff.input).toBeUndefined();
		expect(diff.inputLocal).toBe(true);
		expect(diff.maxWords).toBe(40);
		expect(storage.data[TEXT_CLOUD_INPUT_STORAGE_KEY]).toBe(long);
	});

	it("keeps long input in the url when parking fails", () => {
		const storage = {
			setItem: () => {
				throw new Error("quota");
			},
			removeItem: () => {},
		};
		const long = "L".repeat(TEXT_CLOUD_URL_INPUT_MAX_CHARS + 20);
		const state = { ...DEFAULT_GENERATOR_SEARCH, input: long };
		const diff = getTextCloudSearchForUrl(state, storage);

		expect(diff.input).toBe(long);
		expect(diff.inputLocal).toBeUndefined();
	});

	it("puts short input back in the url and clears storage", () => {
		const storage = memoryStorage({
			[TEXT_CLOUD_INPUT_STORAGE_KEY]: "old long draft",
		});
		const state = { ...DEFAULT_GENERATOR_SEARCH, input: "short note" };
		const diff = getTextCloudSearchForUrl(state, storage);

		expect(diff.input).toBe("short note");
		expect(diff.inputLocal).toBeUndefined();
		expect(storage.data[TEXT_CLOUD_INPUT_STORAGE_KEY]).toBeUndefined();
	});
});

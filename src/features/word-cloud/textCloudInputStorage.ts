import {
	DEFAULT_GENERATOR_SEARCH,
	type FullGeneratorSearch,
	type GeneratorSearch,
	getGeneratorSearchForUrl,
	resolveGeneratorSearch,
} from "#/features/word-cloud/textCloudState";

/** Session-only key so pasted articles are not persisted across browser restarts. */
export const TEXT_CLOUD_INPUT_STORAGE_KEY = "manytongues:text-cloud:input";

/**
 * Keep shareable URLs short. Text at or below this length still lives in the
 * query string; longer drafts stay on-device in sessionStorage.
 */
export const TEXT_CLOUD_URL_INPUT_MAX_CHARS = 500;

export function shouldStoreTextCloudInputLocally(input: string): boolean {
	return input.length > TEXT_CLOUD_URL_INPUT_MAX_CHARS;
}

export function readStoredTextCloudInput(
	storage: Pick<Storage, "getItem"> | null = getSessionStorage(),
): string | null {
	if (!storage) return null;
	try {
		return storage.getItem(TEXT_CLOUD_INPUT_STORAGE_KEY);
	} catch {
		return null;
	}
}

export function writeStoredTextCloudInput(
	input: string,
	storage: Pick<Storage, "setItem"> | null = getSessionStorage(),
): void {
	if (!storage) return;
	try {
		storage.setItem(TEXT_CLOUD_INPUT_STORAGE_KEY, input);
	} catch {
		// Quota or private-mode failures should not break typing.
	}
}

export function clearStoredTextCloudInput(
	storage: Pick<Storage, "removeItem"> | null = getSessionStorage(),
): void {
	if (!storage) return;
	try {
		storage.removeItem(TEXT_CLOUD_INPUT_STORAGE_KEY);
	} catch {
		// Ignore storage failures.
	}
}

function getSessionStorage(): Storage | null {
	if (typeof sessionStorage === "undefined") return null;
	return sessionStorage;
}

/**
 * URL search wins when it explicitly carries `input` (including shared links).
 * Otherwise a long draft from this tab's sessionStorage is restored.
 */
export function resolveTextCloudPageSearch(
	searchFromUrl: GeneratorSearch,
	storage: Pick<Storage, "getItem"> | null = getSessionStorage(),
): FullGeneratorSearch {
	const resolved = resolveGeneratorSearch(searchFromUrl);
	if (searchFromUrl.input !== undefined) {
		return resolved;
	}

	const stored = readStoredTextCloudInput(storage);
	if (stored == null || stored === "") {
		return resolved;
	}

	return { ...resolved, input: stored };
}

/**
 * Sync short input into the URL; park longer drafts in sessionStorage and omit
 * them from the shareable query string.
 */
export function getTextCloudSearchForUrl(
	state: FullGeneratorSearch,
	storage: Pick<Storage, "setItem" | "removeItem"> | null = getSessionStorage(),
): Partial<GeneratorSearch> {
	const diff = getGeneratorSearchForUrl(state);

	if (shouldStoreTextCloudInputLocally(state.input)) {
		writeStoredTextCloudInput(state.input, storage);
		const { input: _omitted, ...rest } = diff;
		return rest;
	}

	clearStoredTextCloudInput(storage);
	return diff;
}

export function isTextCloudInputLocalOnly(input: string): boolean {
	return shouldStoreTextCloudInputLocally(input);
}

/** Exposed for tests that need the default sample length assumptions. */
export const TEXT_CLOUD_DEFAULT_INPUT = DEFAULT_GENERATOR_SEARCH.input;

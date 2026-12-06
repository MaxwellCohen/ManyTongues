import {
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

/** @returns false when storage is unavailable or the write threw. */
export function writeStoredTextCloudInput(
	input: string,
	storage: Pick<Storage, "setItem"> | null = getSessionStorage(),
): boolean {
	if (!storage) return false;
	try {
		storage.setItem(TEXT_CLOUD_INPUT_STORAGE_KEY, input);
		return true;
	} catch {
		// Quota or private-mode failures should not break typing.
		return false;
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
 * URL `input` always wins. Local session drafts are restored only when the URL
 * explicitly marks `inputLocal` (so shared filter-only links never pick up a
 * recipient's parked article). Pass `storage: null` on the server / first paint
 * to avoid hydration mismatches.
 */
export function resolveTextCloudPageSearch(
	searchFromUrl: GeneratorSearch,
	storage: Pick<Storage, "getItem"> | null = getSessionStorage(),
): FullGeneratorSearch {
	const resolved = resolveGeneratorSearch(searchFromUrl);
	if (searchFromUrl.input !== undefined) {
		return resolved;
	}

	if (!searchFromUrl.inputLocal || !storage) {
		return resolved;
	}

	const stored = readStoredTextCloudInput(storage);
	if (stored == null || stored === "") {
		// Nothing parked in this tab (e.g. a link copied elsewhere): drop the stale
		// flag so the page does not claim text is stored on this device.
		return { ...resolved, inputLocal: false };
	}

	return { ...resolved, input: stored };
}

/**
 * Sync short input into the URL; park longer drafts in sessionStorage and omit
 * them from the shareable query string (flagged with `inputLocal`).
 * If parking fails, keep the text in the URL so a refresh does not lose it.
 */
export function getTextCloudSearchForUrl(
	state: FullGeneratorSearch,
	storage: Pick<Storage, "setItem" | "removeItem"> | null = getSessionStorage(),
): Partial<GeneratorSearch> {
	const diff = getGeneratorSearchForUrl(state);

	if (shouldStoreTextCloudInputLocally(state.input)) {
		const parked = writeStoredTextCloudInput(state.input, storage);
		if (!parked) {
			const { inputLocal: _drop, ...rest } = diff;
			return { ...rest, input: state.input };
		}
		const { input: _omitted, ...rest } = diff;
		return { ...rest, inputLocal: true };
	}

	clearStoredTextCloudInput(storage);
	const { inputLocal: _drop, ...rest } = diff;
	return rest;
}

export function isTextCloudInputLocalOnly(
	input: string,
	inputLocal = false,
): boolean {
	return inputLocal || shouldStoreTextCloudInputLocally(input);
}

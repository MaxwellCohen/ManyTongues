export type RecentTranslatorPhrase = {
	phrase: string;
	sourceLanguage: string;
	savedAt: number;
};

export const TRANSLATOR_PHRASE_HISTORY_KEY =
	"manytongues:translator:recent-phrases";
export const TRANSLATOR_PHRASE_HISTORY_MAX = 8;

function getLocalStorage(): Storage | null {
	if (typeof localStorage === "undefined") return null;
	return localStorage;
}

export function readRecentTranslatorPhrases(
	storage: Pick<Storage, "getItem"> | null = getLocalStorage(),
): RecentTranslatorPhrase[] {
	if (!storage) return [];
	try {
		const raw = storage.getItem(TRANSLATOR_PHRASE_HISTORY_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as unknown;
		if (!Array.isArray(parsed)) return [];
		return parsed
			.filter(
				(entry): entry is RecentTranslatorPhrase =>
					Boolean(
						entry &&
							typeof entry === "object" &&
							typeof (entry as RecentTranslatorPhrase).phrase === "string" &&
							typeof (entry as RecentTranslatorPhrase).sourceLanguage ===
								"string" &&
							typeof (entry as RecentTranslatorPhrase).savedAt === "number",
					),
			)
			.map((entry) => ({
				phrase: entry.phrase.trim(),
				sourceLanguage: entry.sourceLanguage.trim() || "en",
				savedAt: entry.savedAt,
			}))
			.filter((entry) => entry.phrase.length > 0)
			.slice(0, TRANSLATOR_PHRASE_HISTORY_MAX);
	} catch {
		return [];
	}
}

export function rememberTranslatorPhrase(
	phrase: string,
	sourceLanguage: string,
	storage: Pick<Storage, "getItem" | "setItem"> | null = getLocalStorage(),
	now = Date.now(),
): RecentTranslatorPhrase[] {
	const trimmed = phrase.trim();
	if (!trimmed || !storage) {
		return readRecentTranslatorPhrases(storage);
	}

	const nextEntry: RecentTranslatorPhrase = {
		phrase: trimmed,
		sourceLanguage: sourceLanguage.trim() || "en",
		savedAt: now,
	};

	const existing = readRecentTranslatorPhrases(storage).filter(
		(entry) =>
			!(
				entry.phrase.toLowerCase() === nextEntry.phrase.toLowerCase() &&
				entry.sourceLanguage === nextEntry.sourceLanguage
			),
	);
	const next = [nextEntry, ...existing].slice(0, TRANSLATOR_PHRASE_HISTORY_MAX);

	try {
		storage.setItem(TRANSLATOR_PHRASE_HISTORY_KEY, JSON.stringify(next));
	} catch {
		// Ignore quota / private-mode failures.
	}

	return next;
}

export function clearRecentTranslatorPhrases(
	storage: Pick<Storage, "removeItem"> | null = getLocalStorage(),
): void {
	if (!storage) return;
	try {
		storage.removeItem(TRANSLATOR_PHRASE_HISTORY_KEY);
	} catch {
		// Ignore storage failures.
	}
}

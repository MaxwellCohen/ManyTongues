import { normalizeWordToken } from "#/lib/wordCloudUtils";

/** Add or remove a word from the custom exclude list (normalized). */
export function toggleCustomExclude(
	customExclude: readonly string[],
	word: string,
): string[] {
	const token = normalizeWordToken(word);
	if (!token) return [...customExclude];

	const existing = new Set(
		customExclude.map((entry) => normalizeWordToken(entry)).filter(Boolean),
	);

	if (existing.has(token)) {
		existing.delete(token);
	} else {
		existing.add(token);
	}

	return Array.from(existing).sort((a, b) => a.localeCompare(b));
}

export function isWordCustomExcluded(
	customExclude: readonly string[],
	word: string,
): boolean {
	const token = normalizeWordToken(word);
	if (!token) return false;
	return customExclude.some((entry) => normalizeWordToken(entry) === token);
}

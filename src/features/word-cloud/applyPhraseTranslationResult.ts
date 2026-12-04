import {
	createRandomWeights,
	type ExperimentalTranslatorSearch,
	type FullExperimentalTranslatorSearch,
	getTranslatorSearchForUrl,
	parseWeights,
	serializeWeights,
	WEIGHT_MAX,
	WEIGHT_MIN,
} from "#/features/word-cloud/translatorSearchState";
import type { GetOrTranslateResult } from "#/lib/phraseTranslation";

function isTranslateSuccess(
	result: GetOrTranslateResult,
): result is Extract<GetOrTranslateResult, { ok: true }> {
	return result.ok;
}

function formatTranslateFailure(
	result: Extract<GetOrTranslateResult, { ok: false }>,
): string {
	let msg = result.error;
	if (result.failedProviders?.length) {
		const labels = result.failedProviders.map((p) =>
			p === "google" ? "Google" : "Microsoft",
		);
		msg = `${msg} (${labels.join(" and ")} could not complete translation.)`;
	}
	return msg;
}

function mergeWeightsForTranslations(
	existingWeights: string,
	translationLangs: Iterable<string>,
): Map<string, number> {
	const existing = parseWeights(existingWeights);
	const merged = new Map(existing);
	for (const lang of translationLangs) {
		if (!merged.has(lang)) {
			merged.set(lang, Math.floor(Math.random() * WEIGHT_MAX) + WEIGHT_MIN);
		}
	}
	return merged;
}

export type ApplyPhraseTranslationResult = {
	translations: Map<string, string>;
	error: string | null;
	urlPatch: Partial<ExperimentalTranslatorSearch>;
};

/** Maps a phrase translation server result into UI state and URL search updates. */
export function applyPhraseTranslationResult(
	result: GetOrTranslateResult,
	resolvedSearch: FullExperimentalTranslatorSearch,
	phrase: string,
	options?: { syncInputOnFailure?: boolean; sourceLanguage?: string },
): ApplyPhraseTranslationResult {
	const sourceLanguage =
		options?.sourceLanguage ?? resolvedSearch.sourceLanguage;

	if (isTranslateSuccess(result)) {
		const nextWeights = resolvedSearch.weights
			? mergeWeightsForTranslations(
					resolvedSearch.weights,
					Object.keys(result.translations),
				)
			: createRandomWeights(Object.keys(result.translations));
		const nextHiddenLanguages = resolvedSearch.hiddenLanguages.filter(
			(lang) => result.translations[lang] !== undefined,
		);
		return {
			translations: new Map(Object.entries(result.translations)),
			error: null,
			urlPatch: getTranslatorSearchForUrl({
				...resolvedSearch,
				input: phrase,
				sourceLanguage,
				translated: true,
				weights: serializeWeights(nextWeights),
				hiddenLanguages: nextHiddenLanguages,
			}),
		};
	}

	return {
		translations: new Map(),
		error: formatTranslateFailure(result),
		urlPatch: getTranslatorSearchForUrl({
			...resolvedSearch,
			sourceLanguage,
			...(options?.syncInputOnFailure ? { input: phrase } : {}),
			translated: false,
		}),
	};
}

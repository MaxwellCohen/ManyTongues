import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { applyPhraseTranslationResult } from "#/features/word-cloud/applyPhraseTranslationResult";
import {
	type ExperimentalTranslatorSearch,
	type FullExperimentalTranslatorSearch,
	getCloudData,
	getCloudOptions,
	getHiddenLanguagesSet,
	getHiddenTranslations,
	getVisibleTranslations,
	parseWeights,
} from "#/features/word-cloud/translateState";
import {
	clearRecentTranslatorPhrases,
	type RecentTranslatorPhrase,
	readRecentTranslatorPhrases,
	rememberTranslatorPhrase,
} from "#/features/word-cloud/translatorPhraseHistory";
import {
	getTranslatorPalette,
	getTranslatorSearchForUrl,
	serializeWeights,
} from "#/features/word-cloud/translatorSearchState";
import { useDebounceValue } from "#/hooks/useDebouncedValue";
import { getOrTranslatePhrase } from "#/lib/phraseTranslation";

function shouldLoadTranslatedPhrase(
	search: FullExperimentalTranslatorSearch,
): boolean {
	return Boolean(search.input.trim());
}

function phraseLoadKey(
	search: FullExperimentalTranslatorSearch,
	phrase: string,
): string {
	return `${search.sourceLanguage}:${phrase}`;
}

type UseTranslatePageOptions = {
	resolvedSearch: FullExperimentalTranslatorSearch;
	onSyncToUrl: (search: Partial<ExperimentalTranslatorSearch>) => void;
};

export function useTranslatePage({
	resolvedSearch,
	onSyncToUrl,
}: UseTranslatePageOptions) {
	const formState = resolvedSearch;

	const [translations, setTranslations] = useState<Map<string, string>>(
		() => new Map(),
	);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	// Start empty so SSR and the first client paint match; hydrate from
	// localStorage after mount.
	const [recentPhrases, setRecentPhrases] = useState<RecentTranslatorPhrase[]>(
		[],
	);
	const loadedPhraseRef = useRef<string | null>(null);
	const requestSeqRef = useRef(0);

	useEffect(() => {
		setRecentPhrases(readRecentTranslatorPhrases());
	}, []);

	const updateSearch = useCallback(
		(updates: Partial<FullExperimentalTranslatorSearch>) => {
			const next = { ...resolvedSearch, ...updates };
			onSyncToUrl(getTranslatorSearchForUrl(next));
		},
		[resolvedSearch, onSyncToUrl],
	);

	const handleTranslateResult = useCallback(
		(
			result: Awaited<ReturnType<typeof getOrTranslatePhrase>>,
			phrase: string,
			syncInputOnFailure: boolean,
			sourceLanguage?: string,
			rememberPhrase = false,
		) => {
			const language = sourceLanguage ?? resolvedSearch.sourceLanguage;
			const applied = applyPhraseTranslationResult(
				result,
				resolvedSearch,
				phrase,
				{ syncInputOnFailure, sourceLanguage: language },
			);
			setTranslations(applied.translations);
			setError(applied.error);
			onSyncToUrl(applied.urlPatch);
			// Only user-initiated translations go into history, not shared-link loads.
			if (rememberPhrase && !applied.error && applied.translations.size > 0) {
				setRecentPhrases(rememberTranslatorPhrase(phrase, language));
			}
		},
		[resolvedSearch, onSyncToUrl],
	);

	const clearRecentPhrases = useCallback(() => {
		clearRecentTranslatorPhrases();
		setRecentPhrases([]);
	}, []);

	// Re-run only when the phrase inputs change; loadedPhraseRef guards repeat loads.
	// biome-ignore lint/correctness/useExhaustiveDependencies: intentionally narrow deps
	useEffect(() => {
		if (!shouldLoadTranslatedPhrase(resolvedSearch)) {
			setTranslations(new Map());
			setError(null);
			loadedPhraseRef.current = null;
			return;
		}
		const phrase = resolvedSearch.input.trim();
		const loadKey = phraseLoadKey(resolvedSearch, phrase);
		if (loadedPhraseRef.current === loadKey && translations.size > 0) {
			return;
		}
		loadedPhraseRef.current = loadKey;
		const seq = ++requestSeqRef.current;
		setLoading(true);
		setError(null);
		getOrTranslatePhrase({
			data: {
				phrase,
				sourceLanguage: resolvedSearch.sourceLanguage,
			},
		})
			.then((result) => {
				if (seq !== requestSeqRef.current) return;
				handleTranslateResult(result, phrase, false);
			})
			.finally(() => {
				if (seq === requestSeqRef.current) {
					setLoading(false);
				}
			});
	}, [
		resolvedSearch.input,
		resolvedSearch.translated,
		resolvedSearch.sourceLanguage,
		onSyncToUrl,
		handleTranslateResult,
	]);

	const requestTranslate = useCallback(
		(phraseOverride?: string, sourceLanguageOverride?: string) => {
			const trimmed = (phraseOverride ?? formState.input).trim();
			const sourceLanguage = sourceLanguageOverride ?? formState.sourceLanguage;
			if (!trimmed) {
				setError("Enter some text to translate.");
				setTranslations(new Map());
				updateSearch({ translated: false });
				return;
			}
			const seq = ++requestSeqRef.current;
			setLoading(true);
			setError(null);
			loadedPhraseRef.current = null;
			getOrTranslatePhrase({
				data: {
					phrase: trimmed,
					sourceLanguage,
				},
			})
				.then((result) => {
					if (seq !== requestSeqRef.current) return;
					handleTranslateResult(result, trimmed, true, sourceLanguage, true);
				})
				.finally(() => {
					if (seq === requestSeqRef.current) {
						setLoading(false);
					}
				});
		},
		[formState, updateSearch, handleTranslateResult],
	);

	const hideLanguage = useCallback(
		(lang: string) => {
			if (formState.hiddenLanguages.includes(lang)) return;
			const nextHidden = [...formState.hiddenLanguages, lang];
			onSyncToUrl(
				getTranslatorSearchForUrl({
					...formState,
					hiddenLanguages: nextHidden,
				}),
			);
		},
		[formState, onSyncToUrl],
	);

	const showLanguage = useCallback(
		(lang: string) => {
			if (!formState.hiddenLanguages.includes(lang)) return;
			const nextHidden = formState.hiddenLanguages.filter(
				(hidden) => hidden !== lang,
			);
			onSyncToUrl(
				getTranslatorSearchForUrl({
					...formState,
					hiddenLanguages: nextHidden,
				}),
			);
		},
		[formState, onSyncToUrl],
	);

	const setWeight = useCallback(
		(lang: string, value: number) => {
			const weights = parseWeights(formState.weights);
			weights.set(lang, value);
			updateSearch({ weights: serializeWeights(weights) });
		},
		[formState.weights, updateSearch],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the fields used, not the whole search object
	const hiddenLanguages = useMemo(
		() => getHiddenLanguagesSet(formState),
		[formState.hiddenLanguages],
	);
	const weights = useMemo(
		() => parseWeights(formState.weights),
		[formState.weights],
	);
	const debouncedWeightsString = useDebounceValue(formState.weights, 150);
	const debouncedWeights = useMemo(
		() => parseWeights(debouncedWeightsString),
		[debouncedWeightsString],
	);
	const visibleTranslations = useMemo(
		() => getVisibleTranslations(translations, hiddenLanguages),
		[translations, hiddenLanguages],
	);
	const hiddenTranslations = useMemo(
		() => getHiddenTranslations(translations, hiddenLanguages),
		[translations, hiddenLanguages],
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the fields used, not the whole search object
	const cloudDataRaw = useMemo(
		() =>
			getCloudData(formState, translations, debouncedWeights, hiddenLanguages),
		[
			formState.input,
			debouncedWeightsString,
			translations,
			hiddenLanguages,
			debouncedWeights,
		],
	);
	const cloudData = cloudDataRaw;
	const hasWords = cloudData.length > 0;
	const palette = useMemo(
		() => getTranslatorPalette(formState.colors),
		[formState.colors],
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the fields used, not the whole search object
	const cloudOptions = useMemo(
		() => getCloudOptions(formState),
		[
			formState.minFontSize,
			formState.maxFontSize,
			formState.padding,
			formState.scale,
			formState.spiral,
			formState.rotationMin,
			formState.rotationMax,
			formState.rotations,
			formState.deterministic,
			formState.fontFamily,
		],
	);

	return {
		formState,
		updateSearch,
		requestTranslate,
		hideLanguage,
		showLanguage,
		setWeight,
		loading,
		error,
		translations,
		visibleTranslations,
		hiddenTranslations,
		weights,
		hiddenLanguages,
		cloudData,
		hasWords,
		palette,
		cloudOptions,
		recentPhrases,
		clearRecentPhrases,
	};
}

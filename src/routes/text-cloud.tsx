import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import PageHero from "#/components/layout/PageHero";
import Accordion from "#/components/shell/Accordion";
import { Field, FieldControl, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { NeonCard } from "#/features/word-cloud/components/neon";
import WordCloudOptionCheckboxField from "#/features/word-cloud/components/option-fields/WordCloudOptionCheckboxField";
import WordCloudOptionNumberField from "#/features/word-cloud/components/option-fields/WordCloudOptionNumberField";
import WordCloudOptionSelectField from "#/features/word-cloud/components/option-fields/WordCloudOptionSelectField";
import SourceTextPanel from "#/features/word-cloud/components/SourceTextPanel";
import WordCloud2Canvas from "#/features/word-cloud/components/WordCloud2Canvas";
import type { CloudStyleFormState } from "#/features/word-cloud/components/WordCloud2OptionsForm";
import WordCloud2OptionsForm from "#/features/word-cloud/components/WordCloud2OptionsForm";
import WordCloudCanvas from "#/features/word-cloud/components/WordCloudCanvas";
import WordCloudEngineSwitch from "#/features/word-cloud/components/WordCloudEngineSwitch";
import WordCloudOptions from "#/features/word-cloud/components/WordCloudOptions";
import WordCloudPageLayout from "#/features/word-cloud/components/WordCloudPageLayout";
import WordFrequencyList from "#/features/word-cloud/components/WordFrequencyList";
import {
	booleanSearchParam,
	csvSearchParam,
} from "#/features/word-cloud/searchParams";
import {
	getTextCloudSearchForUrl,
	isTextCloudInputLocalOnly,
	resolveTextCloudPageSearch,
} from "#/features/word-cloud/textCloudInputStorage";
import {
	DEFAULT_GENERATOR_SEARCH,
	type FullGeneratorSearch,
	generatorScaleOptions,
	generatorSpiralOptions,
	generatorTokenModeOptions,
	getGeneratorPalette,
	translatorCloud2FontWeightOptions,
	translatorCloud2ShapeOptions,
	wordCloudEngineOptions,
} from "#/features/word-cloud/textCloudState";
import { toggleCustomExclude } from "#/features/word-cloud/toggleCustomExclude";
import { hashWordForColor } from "#/features/word-cloud/translateState";
import {
	degToRad,
	withFontFallback,
} from "#/features/word-cloud/translationCloud2";
import { isExperimentalEngine } from "#/features/word-cloud/wordCloudEngine";
import { usePostHog } from "#/lib/analytics";
import {
	DEFAULT_STOPWORDS,
	filterWordsByMinLength,
	limitCloudWords,
	MAX_CLOUD_WORDS,
	MAX_WORD_LENGTH,
	MIN_CLOUD_WORDS,
	MIN_WORD_LENGTH,
	ngramSizeForTokenMode,
	normalizeWordToken,
	TOKEN_MODE_OPTIONS,
	type TokenMode,
	tokenizeAndCount,
} from "#/lib/wordCloudUtils";

const generatorSearchSchema = z.object({
	input: z.string().optional(),
	inputLocal: booleanSearchParam.optional(),
	engine: z.enum(wordCloudEngineOptions).optional(),
	filterStopwords: booleanSearchParam.optional(),
	customExclude: csvSearchParam.optional(),
	tokenMode: z.enum(generatorTokenModeOptions).optional(),
	maxWords: z.coerce
		.number()
		.int()
		.min(MIN_CLOUD_WORDS)
		.max(MAX_CLOUD_WORDS)
		.optional(),
	minWordLength: z.coerce
		.number()
		.int()
		.min(MIN_WORD_LENGTH)
		.max(MAX_WORD_LENGTH)
		.optional(),
	minFontSize: z.coerce.number().int().min(1).max(200).optional(),
	maxFontSize: z.coerce.number().int().min(1).max(200).optional(),
	padding: z.coerce.number().int().min(0).max(20).optional(),
	scale: z.enum(generatorScaleOptions).optional(),
	spiral: z.enum(generatorSpiralOptions).optional(),
	rotationMin: z.coerce.number().int().min(-360).max(360).optional(),
	rotationMax: z.coerce.number().int().min(-360).max(360).optional(),
	rotations: z.coerce.number().int().min(0).optional(),
	deterministic: booleanSearchParam.optional(),
	fontFamily: z.string().optional(),
	colors: csvSearchParam.optional(),
	backgroundColor: z.string().optional(),
	cloud2Shape: z.enum(translatorCloud2ShapeOptions).optional(),
	cloud2Ellipticity: z.coerce.number().min(0).max(1).optional(),
	cloud2Shuffle: booleanSearchParam.optional(),
	cloud2RotateRatio: z.coerce.number().min(0).max(1).optional(),
	cloud2Color: z.enum(["random-dark", "random-light", "custom"]).optional(),
	cloud2GridSize: z.coerce.number().int().min(4).max(32).optional(),
	cloud2MinRotation: z.coerce.number().int().min(-180).max(180).optional(),
	cloud2MaxRotation: z.coerce.number().int().min(-180).max(180).optional(),
	cloud2RotationSteps: z.coerce.number().int().min(0).max(16).optional(),
	cloud2MinSize: z.coerce.number().int().min(0).max(72).optional(),
	cloud2FontWeight: z.enum(translatorCloud2FontWeightOptions).optional(),
});

export const Route = createFileRoute("/text-cloud")({
	validateSearch: zodValidator(generatorSearchSchema),
	head: () => ({
		meta: [
			{
				title: "Text Cloud | ManyTongues",
			},
			{
				name: "description",
				content:
					"Paste text, count word frequency, and build a customizable word cloud you can download as PNG.",
			},
			{
				property: "og:title",
				content: "Text Cloud | ManyTongues",
			},
			{
				property: "og:description",
				content:
					"Paste text, count word frequency, and build a customizable word cloud you can download as PNG.",
			},
		],
	}),
	component: WordCloudPage,
});

const CLOUD2_STYLE_DEFAULTS: Partial<CloudStyleFormState> = {
	backgroundColor: DEFAULT_GENERATOR_SEARCH.backgroundColor,
	cloud2Shape: DEFAULT_GENERATOR_SEARCH.cloud2Shape,
	cloud2Ellipticity: DEFAULT_GENERATOR_SEARCH.cloud2Ellipticity,
	cloud2Shuffle: DEFAULT_GENERATOR_SEARCH.cloud2Shuffle,
	cloud2RotateRatio: DEFAULT_GENERATOR_SEARCH.cloud2RotateRatio,
	cloud2Color: DEFAULT_GENERATOR_SEARCH.cloud2Color,
	cloud2GridSize: DEFAULT_GENERATOR_SEARCH.cloud2GridSize,
	cloud2MinRotation: DEFAULT_GENERATOR_SEARCH.cloud2MinRotation,
	cloud2MaxRotation: DEFAULT_GENERATOR_SEARCH.cloud2MaxRotation,
	cloud2RotationSteps: DEFAULT_GENERATOR_SEARCH.cloud2RotationSteps,
	cloud2MinSize: DEFAULT_GENERATOR_SEARCH.cloud2MinSize,
	cloud2FontWeight: DEFAULT_GENERATOR_SEARCH.cloud2FontWeight,
	colors: DEFAULT_GENERATOR_SEARCH.colors,
};

function subscribeNever() {
	return () => {};
}

function WordCloudPage() {
	const posthog = usePostHog();
	const navigate = useNavigate({ from: "/text-cloud" });
	const searchFromUrl = Route.useSearch();
	// Defer sessionStorage reads until the client is mounted to avoid SSR mismatch.
	const hasBrowserStorage = useSyncExternalStore(
		subscribeNever,
		() => true,
		() => false,
	);
	const resolvedSearch = useMemo(
		() =>
			resolveTextCloudPageSearch(
				searchFromUrl,
				hasBrowserStorage ? undefined : null,
			),
		[searchFromUrl, hasBrowserStorage],
	);
	const inputStoredLocally = isTextCloudInputLocalOnly(
		resolvedSearch.input,
		resolvedSearch.inputLocal,
	);

	const updateSearch = (updates: Partial<FullGeneratorSearch>) => {
		const next = { ...resolvedSearch, ...updates };
		navigate({
			to: "/text-cloud",
			search: getTextCloudSearchForUrl(next),
			// Live typing must replace the current history entry, not push one per keystroke.
			replace: true,
			resetScroll: false,
		});
	};

	const experimental = isExperimentalEngine(resolvedSearch.engine);

	const stopwordExcludeSet = useMemo(() => {
		if (!resolvedSearch.filterStopwords) return undefined;
		return new Set<string>(DEFAULT_STOPWORDS);
	}, [resolvedSearch.filterStopwords]);

	const customExcludeSet = useMemo(() => {
		const set = new Set<string>();
		for (const w of resolvedSearch.customExclude) {
			const t = normalizeWordToken(w);
			if (t) set.add(t);
		}
		return set;
	}, [resolvedSearch.customExclude]);

	const singleTokenCustomExclude = useMemo(() => {
		const set = new Set<string>();
		for (const token of customExcludeSet) {
			if (!token.includes(" ")) set.add(token);
		}
		return set;
	}, [customExcludeSet]);

	const rankedWords = useMemo(
		() =>
			filterWordsByMinLength(
				tokenizeAndCount(resolvedSearch.input, {
					exclude: stopwordExcludeSet,
					ngramSize: ngramSizeForTokenMode(resolvedSearch.tokenMode),
				}),
				resolvedSearch.minWordLength,
			),
		[
			resolvedSearch.input,
			stopwordExcludeSet,
			resolvedSearch.minWordLength,
			resolvedSearch.tokenMode,
		],
	);

	const frequencyUnit =
		resolvedSearch.tokenMode === "words" ? "word" : "phrase";
	const frequencyUnitPlural =
		resolvedSearch.tokenMode === "words" ? "words" : "phrases";

	const isCustomExcluded = useCallback(
		(text: string) => {
			if (customExcludeSet.has(text)) return true;
			// In phrase modes, a single-token "Also exclude" entry hides any n-gram
			// that contains that token (backwards-compatible with typed word lists).
			if (resolvedSearch.tokenMode === "words") return false;
			return text.split(" ").some((part) => singleTokenCustomExclude.has(part));
		},
		[customExcludeSet, resolvedSearch.tokenMode, singleTokenCustomExclude],
	);

	const frequencyWords = useMemo(
		() =>
			limitCloudWords(rankedWords, Math.max(resolvedSearch.maxWords, 100)).map(
				(word) => ({
					...word,
					excluded: isCustomExcluded(word.text),
				}),
			),
		[rankedWords, resolvedSearch.maxWords, isCustomExcluded],
	);

	const words = useMemo(
		() =>
			limitCloudWords(
				rankedWords.filter((word) => !isCustomExcluded(word.text)),
				resolvedSearch.maxWords,
			),
		[rankedWords, resolvedSearch.maxWords, isCustomExcluded],
	);
	const hasWords = words.length > 0;
	const hasSourceText = resolvedSearch.input.trim().length > 0;
	const matchedWordCount = rankedWords.filter(
		(word) => !isCustomExcluded(word.text),
	).length;
	const hiddenWordCount = Math.max(0, matchedWordCount - words.length);
	const emptyCloudMessage = hasSourceText
		? `> No ${frequencyUnitPlural} match the current filters. Loosen Word filters to draw a cloud.`
		: "> Add text or load a file to see your word cloud preview.";
	const copyLinkCopiedLabel = inputStoredLocally
		? "Link copied (text stays on this device)"
		: undefined;

	const palette = useMemo(
		() => getGeneratorPalette(resolvedSearch.colors),
		[resolvedSearch.colors],
	);

	const classicOptions = useMemo(
		() => ({
			minFontSize: resolvedSearch.minFontSize,
			maxFontSize: resolvedSearch.maxFontSize,
			padding: resolvedSearch.padding,
			scale: resolvedSearch.scale,
			spiral: resolvedSearch.spiral,
			rotationAngles: [
				resolvedSearch.rotationMin,
				resolvedSearch.rotationMax,
			] as [number, number],
			rotations: resolvedSearch.rotations,
			deterministic: resolvedSearch.deterministic,
			fontFamily: resolvedSearch.fontFamily,
			randomSeed: `${resolvedSearch.scale}-42`,
		}),
		[resolvedSearch],
	);

	const cloud2Options = useMemo(
		() => ({
			fontFamily: withFontFallback(resolvedSearch.fontFamily),
			fontWeight: resolvedSearch.cloud2FontWeight,
			gridSize: resolvedSearch.cloud2GridSize,
			minRotation: degToRad(resolvedSearch.cloud2MinRotation),
			maxRotation: degToRad(resolvedSearch.cloud2MaxRotation),
			rotationSteps: resolvedSearch.cloud2RotationSteps,
			minSize: resolvedSearch.cloud2MinSize,
			shape: resolvedSearch.cloud2Shape,
			ellipticity: Math.min(
				1,
				Math.max(0, Number(resolvedSearch.cloud2Ellipticity) || 0.65),
			),
			color:
				resolvedSearch.cloud2Color === "custom"
					? (word: string) => {
							const customPalette = getGeneratorPalette(resolvedSearch.colors);
							return customPalette[
								hashWordForColor(word) % customPalette.length
							];
						}
					: resolvedSearch.cloud2Color,
			shuffle: resolvedSearch.cloud2Shuffle,
			rotateRatio: resolvedSearch.cloud2RotateRatio,
		}),
		[resolvedSearch],
	);

	const cloud2FormState: CloudStyleFormState = {
		backgroundColor: resolvedSearch.backgroundColor,
		cloud2Shape: resolvedSearch.cloud2Shape,
		cloud2Ellipticity: resolvedSearch.cloud2Ellipticity,
		cloud2Shuffle: resolvedSearch.cloud2Shuffle,
		cloud2RotateRatio: resolvedSearch.cloud2RotateRatio,
		cloud2Color: resolvedSearch.cloud2Color,
		cloud2GridSize: resolvedSearch.cloud2GridSize,
		cloud2MinRotation: resolvedSearch.cloud2MinRotation,
		cloud2MaxRotation: resolvedSearch.cloud2MaxRotation,
		cloud2RotationSteps: resolvedSearch.cloud2RotationSteps,
		cloud2MinSize: resolvedSearch.cloud2MinSize,
		cloud2FontWeight: resolvedSearch.cloud2FontWeight,
		colors: resolvedSearch.colors,
	};

	return (
		<>
			<PageHero
				kicker="Text Cloud"
				title="Build a word cloud from any text"
				description="Paste text, adjust the layout and colors, then export a clean word cloud image."
			/>

			<WordCloudPageLayout
				cloud={
					<div className="flex min-w-0 flex-col gap-3">
						<div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
							<WordCloudEngineSwitch
								value={resolvedSearch.engine}
								onChange={(engine) => updateSearch({ engine })}
							/>
							{hiddenWordCount > 0 ? (
								<p className="font-mono text-xs text-muted-ink">
									Showing the {words.length} most frequent of {matchedWordCount}{" "}
									{frequencyUnitPlural}
								</p>
							) : null}
						</div>
						{experimental ? (
							<WordCloud2Canvas
								words={words}
								backgroundColor={resolvedSearch.backgroundColor}
								mounted
								hasWords={hasWords}
								options={cloud2Options}
								downloadName={resolvedSearch.input}
								emptyMessage={emptyCloudMessage}
								copyLinkCopiedLabel={copyLinkCopiedLabel}
							/>
						) : (
							<WordCloudCanvas
								words={words}
								palette={palette}
								backgroundColor={resolvedSearch.backgroundColor}
								mounted
								hasWords={hasWords}
								options={classicOptions}
								downloadName={resolvedSearch.input}
								emptyMessage={emptyCloudMessage}
								copyLinkCopiedLabel={copyLinkCopiedLabel}
							/>
						)}
					</div>
				}
			>
				<div className="flex flex-col gap-3">
					<SourceTextPanel
						value={resolvedSearch.input}
						onValueChange={(value) => updateSearch({ input: value })}
						onBlur={(value) => {
							if (!value.trim()) return;
							const wordCount = value.trim().split(/\s+/).length;
							posthog?.capture("text_cloud_text_entered", {
								character_count: value.length,
								word_count: wordCount,
								engine: resolvedSearch.engine,
							});
						}}
					/>
					{inputStoredLocally ? (
						<p
							role="status"
							className="rounded-xl border border-dashed border-tint/12 px-3 py-2 font-mono text-xs leading-relaxed text-muted-ink"
						>
							Source text stays on this device for now — it is longer than a
							shareable link can hold. Shorter text is still saved in the URL.
						</p>
					) : null}

					<Accordion title="Word filters" defaultOpen={false}>
						<div className="space-y-4 pt-1">
							<WordCloudOptionSelectField
								label="Count"
								value={resolvedSearch.tokenMode}
								defaultValue={resolvedSearch.tokenMode}
								options={TOKEN_MODE_OPTIONS}
								onChange={(tokenMode) =>
									updateSearch({ tokenMode: tokenMode as TokenMode })
								}
								onBlur={(tokenMode) =>
									updateSearch({ tokenMode: tokenMode as TokenMode })
								}
							/>
							<WordCloudOptionCheckboxField
								label="Exclude common words (the, you, don't, …)"
								checked={resolvedSearch.filterStopwords}
								defaultChecked={resolvedSearch.filterStopwords}
								onChange={(checked) =>
									updateSearch({ filterStopwords: checked })
								}
								onBlur={(checked) => updateSearch({ filterStopwords: checked })}
							/>
							<WordCloudOptionNumberField
								label={`Max ${frequencyUnitPlural} in the cloud`}
								value={resolvedSearch.maxWords}
								defaultValue={resolvedSearch.maxWords}
								min={MIN_CLOUD_WORDS}
								max={MAX_CLOUD_WORDS}
								step={10}
								onChange={(maxWords) => updateSearch({ maxWords })}
								onBlur={(maxWords) => updateSearch({ maxWords })}
							/>
							<WordCloudOptionNumberField
								label={
									resolvedSearch.tokenMode === "words"
										? "Minimum word length"
										: "Minimum phrase length"
								}
								value={resolvedSearch.minWordLength}
								defaultValue={resolvedSearch.minWordLength}
								min={MIN_WORD_LENGTH}
								max={MAX_WORD_LENGTH}
								step={1}
								onChange={(minWordLength) => updateSearch({ minWordLength })}
								onBlur={(minWordLength) => updateSearch({ minWordLength })}
							/>
							<Field
								key={`customExclude-${resolvedSearch.customExclude.join(",")}`}
							>
								<FieldLabel>Also exclude (comma-separated)</FieldLabel>
								<FieldControl>
									<Input
										type="text"
										placeholder="e.g. said, like, just"
										defaultValue={resolvedSearch.customExclude.join(", ")}
										onBlur={(e) => {
											const raw = e.target.value
												.split(",")
												.map((s) => normalizeWordToken(s))
												.filter(Boolean);
											const prev = resolvedSearch.customExclude.join(", ");
											const next = raw.join(", ");
											if (next !== prev) updateSearch({ customExclude: raw });
										}}
									/>
								</FieldControl>
							</Field>
						</div>
					</Accordion>

					<Accordion
						title={
							resolvedSearch.tokenMode === "words"
								? "Word frequencies"
								: "Phrase frequencies"
						}
						defaultOpen={false}
					>
						<div className="pt-1">
							<p className="mb-2 font-mono text-xs text-muted-ink">
								{`// click a ${frequencyUnit} to exclude it from the cloud, or click again to restore it.`}
							</p>
							<WordFrequencyList
								words={frequencyWords}
								hasSourceText={hasSourceText}
								itemLabel={frequencyUnit}
								itemLabelPlural={frequencyUnitPlural}
								onToggleExclude={(word) => {
									updateSearch({
										customExclude: toggleCustomExclude(
											resolvedSearch.customExclude,
											word,
										),
									});
								}}
							/>
						</div>
					</Accordion>
				</div>

				<NeonCard
					as="aside"
					title="Cloud style"
					aria-label="Word cloud options"
				>
					{experimental ? (
						<WordCloud2OptionsForm
							formState={cloud2FormState}
							defaults={CLOUD2_STYLE_DEFAULTS}
							onUpdateSearch={updateSearch}
						/>
					) : (
						<WordCloudOptions
							formState={resolvedSearch}
							onUpdateSearch={updateSearch}
						/>
					)}
				</NeonCard>
			</WordCloudPageLayout>
		</>
	);
}

/**
 * Type declaration for the wordcloud package (wordcloud2.js).
 * @see https://www.npmjs.com/package/wordcloud
 */
declare module "wordcloud" {
	interface WordCloudFn {
		(
			elements: HTMLElement | HTMLElement[],
			options: Record<string, unknown>,
		): void;
		stop: () => void;
	}

	const WordCloud: WordCloudFn;
	export default WordCloud;
}

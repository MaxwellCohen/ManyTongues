/** Bitmap scale for the experimental canvas. At least 2× so the on-screen cloud and the PNG match the classic engine's export, capped so a 3× phone does not allocate a huge canvas. */
export const WORD_CLOUD_MIN_PIXEL_RATIO = 2;
export const WORD_CLOUD_MAX_PIXEL_RATIO = 3;

export function wordCloudPixelRatio(devicePixelRatio?: number): number {
	const reported =
		devicePixelRatio ??
		(typeof window !== "undefined" &&
		typeof window.devicePixelRatio === "number"
			? window.devicePixelRatio
			: 1);
	const ratio = Number.isFinite(reported) && reported > 0 ? reported : 1;
	return Math.min(
		WORD_CLOUD_MAX_PIXEL_RATIO,
		Math.max(WORD_CLOUD_MIN_PIXEL_RATIO, ratio),
	);
}

export function wordCloudBitmapSize(
	cssWidth: number,
	cssHeight: number,
	pixelRatio: number,
): { width: number; height: number } {
	const ratio = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;
	return {
		width: Math.max(1, Math.round(cssWidth * ratio)),
		height: Math.max(1, Math.round(cssHeight * ratio)),
	};
}

type WordCloudDrawingSize = {
	weightFactor: number | ((weight: number) => number);
	gridSize: number;
	minSize: number;
};

/** Scale pixel-based wordcloud2 options so a larger bitmap keeps the same layout. */
export function scaleWordCloud2Drawing(
	drawing: WordCloudDrawingSize,
	pixelRatio: number,
): WordCloudDrawingSize {
	const ratio = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;
	if (ratio === 1) return drawing;
	const { weightFactor } = drawing;
	return {
		gridSize: drawing.gridSize * ratio,
		minSize: drawing.minSize * ratio,
		weightFactor:
			typeof weightFactor === "function"
				? (weight: number) => weightFactor(weight) * ratio
				: weightFactor * ratio,
	};
}

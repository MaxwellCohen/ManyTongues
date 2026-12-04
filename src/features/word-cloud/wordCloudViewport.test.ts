import { describe, expect, it } from "vitest";
import {
	capMaxFontSizeForWords,
	WORD_CLOUD_LAYOUT_HEIGHT,
	WORD_CLOUD_LAYOUT_WIDTH,
} from "./wordCloudViewport";

describe("capMaxFontSizeForWords", () => {
	it("returns the requested max when there are no words", () => {
		expect(capMaxFontSizeForWords([], 72)).toBe(72);
	});

	it("caps by the longest word width", () => {
		const capped = capMaxFontSizeForWords(
			[{ text: "supercalifragilisticexpialidocious", value: 1 }],
			200,
		);
		expect(capped).toBeLessThan(200);
		expect(capped).toBeCloseTo(WORD_CLOUD_LAYOUT_WIDTH / (34 * 0.6), 5);
	});

	it("never exceeds the layout height bound", () => {
		const capped = capMaxFontSizeForWords([{ text: "a", value: 1 }], 1000);
		expect(capped).toBeLessThanOrEqual(WORD_CLOUD_LAYOUT_HEIGHT / 1.2);
	});
});

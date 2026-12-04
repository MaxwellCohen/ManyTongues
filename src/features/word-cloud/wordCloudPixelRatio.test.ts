import { describe, expect, it } from "vitest";
import {
	scaleWordCloud2Drawing,
	wordCloudBitmapSize,
	wordCloudPixelRatio,
} from "./wordCloudPixelRatio";

describe("wordCloudPixelRatio", () => {
	it("renders at least 2× so exports stay sharp on standard displays", () => {
		expect(wordCloudPixelRatio(1)).toBe(2);
		expect(wordCloudPixelRatio(0)).toBe(2);
		expect(wordCloudPixelRatio(Number.NaN)).toBe(2);
	});

	it("keeps a ratio between the floor and the cap", () => {
		expect(wordCloudPixelRatio(2.5)).toBe(2.5);
		expect(wordCloudPixelRatio(4)).toBe(3);
	});
});

describe("wordCloudBitmapSize", () => {
	it("rounds the css box up by the pixel ratio", () => {
		expect(wordCloudBitmapSize(640, 360, 2)).toEqual({
			width: 1280,
			height: 720,
		});
	});

	it("never returns an empty bitmap", () => {
		expect(wordCloudBitmapSize(0, 0, 2)).toEqual({ width: 1, height: 1 });
	});
});

describe("scaleWordCloud2Drawing", () => {
	it("multiplies numeric font and gap sizes", () => {
		expect(
			scaleWordCloud2Drawing({ weightFactor: 2, gridSize: 8, minSize: 4 }, 2),
		).toEqual({ weightFactor: 4, gridSize: 16, minSize: 8 });
	});

	it("scales a weight function without changing its shape", () => {
		const scaled = scaleWordCloud2Drawing(
			{
				weightFactor: (weight: number) => weight + 1,
				gridSize: 8,
				minSize: 0,
			},
			3,
		);
		expect(typeof scaled.weightFactor).toBe("function");
		if (typeof scaled.weightFactor !== "function") return;
		expect(scaled.weightFactor(5)).toBe(18);
		expect(scaled.gridSize).toBe(24);
		expect(scaled.minSize).toBe(0);
	});

	it("leaves a 1× drawing unchanged", () => {
		const drawing = {
			weightFactor: (weight: number) => weight,
			gridSize: 8,
			minSize: 0,
		};
		expect(scaleWordCloud2Drawing(drawing, 1)).toBe(drawing);
	});
});

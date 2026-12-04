import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_BG } from "#/lib/wordCloudUtils";
import { downloadWordCloudPng, toWordCloudFileSlug } from "./wordCloudExport";

describe("toWordCloudFileSlug", () => {
	it("slugifies names and falls back for empty input", () => {
		expect(toWordCloudFileSlug(" Hello World! ")).toBe("hello-world");
		expect(toWordCloudFileSlug("***")).toBe("word-cloud");
	});

	it("trims long names to 40 characters", () => {
		const slug = toWordCloudFileSlug("a".repeat(80));
		expect(slug).toHaveLength(40);
	});
});

describe("downloadWordCloudPng", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("rasterizes the svg and triggers a png download", () => {
		const fillRect = vi.fn();
		const drawImage = vi.fn();
		const getContext = vi.fn().mockReturnValue({
			fillStyle: "",
			fillRect,
			drawImage,
		});
		vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
			if (tag === "canvas") {
				return {
					width: 0,
					height: 0,
					getContext,
					toDataURL: () => "data:image/png;base64,abc",
				} as unknown as HTMLElement;
			}
			if (tag === "a") {
				return {
					href: "",
					download: "",
					click: vi.fn(),
				} as unknown as HTMLElement;
			}
			return document.createElementNS("http://www.w3.org/1999/xhtml", tag);
		});

		const createObjectURL = vi.fn(() => "blob:cloud");
		const revokeObjectURL = vi.fn();
		vi.stubGlobal("URL", {
			createObjectURL,
			revokeObjectURL,
		});

		class FakeImage {
			onload: (() => void) | null = null;
			onerror: (() => void) | null = null;
			set src(_value: string) {
				this.onload?.();
			}
		}
		vi.stubGlobal("Image", FakeImage);

		const onDownloaded = vi.fn();
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		downloadWordCloudPng({
			svg,
			backgroundColor: "#112233",
			downloadName: "Hello World",
			onDownloaded,
		});

		expect(fillRect).toHaveBeenCalled();
		expect(drawImage).toHaveBeenCalled();
		expect(onDownloaded).toHaveBeenCalled();
		expect(revokeObjectURL).toHaveBeenCalledWith("blob:cloud");
	});

	it("falls back to the default background for invalid colors", () => {
		const ctx = {
			fillStyle: "",
			fillRect: vi.fn(),
			drawImage: vi.fn(),
		};
		vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
			if (tag === "canvas") {
				return {
					width: 0,
					height: 0,
					getContext: () => ctx,
					toDataURL: () => "data:image/png;base64,abc",
				} as unknown as HTMLElement;
			}
			return {
				href: "",
				download: "",
				click: vi.fn(),
			} as unknown as HTMLElement;
		});
		vi.stubGlobal("URL", {
			createObjectURL: () => "blob:cloud",
			revokeObjectURL: vi.fn(),
		});
		class FakeImage {
			onload: (() => void) | null = null;
			set src(_value: string) {
				this.onload?.();
			}
		}
		vi.stubGlobal("Image", FakeImage);

		downloadWordCloudPng({
			svg: document.createElementNS("http://www.w3.org/2000/svg", "svg"),
			backgroundColor: "nope",
		});

		expect(ctx.fillStyle).toBe(DEFAULT_BG);
	});
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { copyTextToClipboard } from "./copyText";

describe("copyTextToClipboard", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		Reflect.deleteProperty(document, "execCommand");
	});

	it("returns false for empty text", async () => {
		expect(await copyTextToClipboard("")).toBe(false);
	});

	it("uses the Clipboard API when available", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal("navigator", { clipboard: { writeText } });

		await expect(
			copyTextToClipboard("https://example.com/cloud"),
		).resolves.toBe(true);
		expect(writeText).toHaveBeenCalledWith("https://example.com/cloud");
	});

	it("falls back to execCommand when the Clipboard API fails", async () => {
		const writeText = vi.fn().mockRejectedValue(new Error("denied"));
		vi.stubGlobal("navigator", { clipboard: { writeText } });
		const execCommand = vi.fn().mockReturnValue(true);
		Object.defineProperty(document, "execCommand", {
			configurable: true,
			value: execCommand,
		});

		await expect(copyTextToClipboard("share-me")).resolves.toBe(true);
		expect(execCommand).toHaveBeenCalledWith("copy");
	});
});

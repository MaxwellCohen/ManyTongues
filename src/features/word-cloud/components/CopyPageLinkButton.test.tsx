import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("#/lib/copyText", () => ({
	copyTextToClipboard: vi.fn(),
}));

vi.mock("#/features/word-cloud/flushPendingSearch", () => ({
	flushPendingSearch: vi.fn(),
}));

import { flushPendingSearch } from "#/features/word-cloud/flushPendingSearch";
import { copyTextToClipboard } from "#/lib/copyText";
import CopyPageLinkButton from "./CopyPageLinkButton";

describe("CopyPageLinkButton", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.mocked(copyTextToClipboard).mockResolvedValue(true);
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.clearAllMocks();
	});

	it("copies the page url and shows confirmation", async () => {
		const { container } = render(
			<CopyPageLinkButton getUrl={() => "https://example.com/text-cloud"} />,
		);
		const button = container.querySelector("button");
		expect(button?.textContent).toContain("Copy link");

		await act(async () => {
			fireEvent.click(button!);
		});

		expect(flushPendingSearch).toHaveBeenCalled();
		expect(copyTextToClipboard).toHaveBeenCalledWith(
			"https://example.com/text-cloud",
		);
		expect(button?.textContent).toContain("Link copied");
		expect(button?.getAttribute("aria-label")).toContain("copied");

		await act(async () => {
			await vi.advanceTimersByTimeAsync(2000);
		});
		expect(button?.textContent).toContain("Copy link");
	});

	it("keeps the idle label when copy fails", async () => {
		vi.mocked(copyTextToClipboard).mockResolvedValue(false);
		const { container } = render(
			<CopyPageLinkButton getUrl={() => "https://example.com"} />,
		);
		const button = container.querySelector("button");

		await act(async () => {
			fireEvent.click(button!);
		});

		expect(button?.textContent).toContain("Copy link");
	});

	it("can show a custom confirmation when the link omits local content", async () => {
		const { container } = render(
			<CopyPageLinkButton
				getUrl={() => "https://example.com/text-cloud"}
				copiedLabel="Link copied (text stays on this device)"
			/>,
		);
		const button = container.querySelector("button");
		await act(async () => {
			fireEvent.click(button!);
		});
		expect(button?.textContent).toContain("text stays on this device");
	});
});

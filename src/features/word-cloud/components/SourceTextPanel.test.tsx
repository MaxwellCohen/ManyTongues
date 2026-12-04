import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPendingSearch } from "#/features/word-cloud/flushPendingSearch";
import SourceTextPanel, { SOURCE_TEXT_DEBOUNCE_MS } from "./SourceTextPanel";

vi.mock("#/features/word-cloud/readTextCloudFile", async (importOriginal) => {
	const actual =
		await importOriginal<
			typeof import("#/features/word-cloud/readTextCloudFile")
		>();
	return {
		...actual,
		readTextCloudFile: vi.fn(actual.readTextCloudFile),
	};
});

import { readTextCloudFile } from "#/features/word-cloud/readTextCloudFile";

describe("SourceTextPanel", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("updates the cloud after a short pause without waiting for blur", async () => {
		const onValueChange = vi.fn();
		const { container } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const textarea = container.querySelector("textarea");
		expect(textarea).toBeTruthy();

		fireEvent.change(textarea!, { target: { value: "pasted notes" } });
		expect(onValueChange).not.toHaveBeenCalled();

		await act(async () => {
			await vi.advanceTimersByTimeAsync(SOURCE_TEXT_DEBOUNCE_MS);
		});

		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenCalledWith("pasted notes");
	});

	it("commits immediately on blur", () => {
		const onValueChange = vi.fn();
		const onBlur = vi.fn();
		const { container } = render(
			<SourceTextPanel
				value="start"
				onValueChange={onValueChange}
				onBlur={onBlur}
			/>,
		);
		const textarea = container.querySelector("textarea");

		fireEvent.change(textarea!, { target: { value: "meeting notes" } });
		fireEvent.blur(textarea!);

		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenCalledWith("meeting notes");
		expect(onBlur).toHaveBeenCalledWith("meeting notes");
	});

	it("keeps a newer draft when an earlier edit echoes back from the url", async () => {
		const onValueChange = vi.fn();
		const { container, rerender } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const textarea = container.querySelector("textarea");

		fireEvent.change(textarea!, { target: { value: "a" } });
		await act(async () => {
			await vi.advanceTimersByTimeAsync(SOURCE_TEXT_DEBOUNCE_MS);
		});

		fireEvent.change(textarea!, { target: { value: "ab" } });
		rerender(<SourceTextPanel value="a" onValueChange={onValueChange} />);

		expect(textarea!.value).toBe("ab");
	});

	it("replaces the draft when the url changes from outside the field", () => {
		const onValueChange = vi.fn();
		const { container, rerender } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const textarea = container.querySelector("textarea");

		rerender(
			<SourceTextPanel value="shared phrase" onValueChange={onValueChange} />,
		);

		expect(textarea!.value).toBe("shared phrase");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("flushes a pending draft when asked before copy-link", () => {
		const onValueChange = vi.fn();
		const { container } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const textarea = container.querySelector("textarea");

		fireEvent.change(textarea!, { target: { value: "almost shared" } });
		expect(onValueChange).not.toHaveBeenCalled();

		act(() => {
			flushPendingSearch();
		});

		expect(onValueChange).toHaveBeenCalledWith("almost shared");
	});

	it("flushes a pending draft on unmount", () => {
		const onValueChange = vi.fn();
		const { container, unmount } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const textarea = container.querySelector("textarea");

		fireEvent.change(textarea!, { target: { value: "leaving soon" } });
		unmount();

		expect(onValueChange).toHaveBeenCalledWith("leaving soon");
	});

	it("loads an allowed text file into the source panel", async () => {
		vi.useRealTimers();
		vi.mocked(readTextCloudFile).mockResolvedValue({
			ok: true,
			text: "loaded from disk",
			fileName: "notes.txt",
		});
		const onValueChange = vi.fn();
		const { container } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const input = container.querySelector('input[type="file"]');
		const file = new File(["loaded from disk"], "notes.txt", {
			type: "text/plain",
		});

		await act(async () => {
			fireEvent.change(input!, { target: { files: [file] } });
		});

		await waitFor(() => {
			expect(onValueChange).toHaveBeenCalledWith("loaded from disk");
		});
		expect(container.querySelector("textarea")!.value).toBe("loaded from disk");
		vi.useFakeTimers();
	});

	it("shows an error when the file cannot be loaded", async () => {
		vi.useRealTimers();
		vi.mocked(readTextCloudFile).mockResolvedValue({
			ok: false,
			error: "Choose a plain text or Markdown file (.txt or .md).",
		});
		const onValueChange = vi.fn();
		const { container } = render(
			<SourceTextPanel value="start" onValueChange={onValueChange} />,
		);
		const input = container.querySelector('input[type="file"]');
		const file = new File(["nope"], "photo.png", { type: "image/png" });

		await act(async () => {
			fireEvent.change(input!, { target: { files: [file] } });
		});

		await waitFor(() => {
			expect(container.textContent).toMatch(/plain text or Markdown/i);
		});
		expect(onValueChange).not.toHaveBeenCalled();
		vi.useFakeTimers();
	});
});

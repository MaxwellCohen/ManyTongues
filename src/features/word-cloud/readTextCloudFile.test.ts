import { describe, expect, it } from "vitest";
import {
	isAllowedTextCloudFile,
	readTextCloudFile,
	TEXT_CLOUD_FILE_MAX_BYTES,
} from "./readTextCloudFile";

function makeFile(contents: string, name: string, type = "text/plain"): File {
	return new File([contents], name, { type });
}

describe("isAllowedTextCloudFile", () => {
	it("accepts common text extensions even without a mime type", () => {
		expect(isAllowedTextCloudFile({ name: "notes.TXT", type: "" })).toBe(true);
		expect(isAllowedTextCloudFile({ name: "draft.md", type: "" })).toBe(true);
		expect(isAllowedTextCloudFile({ name: "readme.markdown", type: "" })).toBe(
			true,
		);
	});

	it("accepts text mime types for unusual extensions", () => {
		expect(isAllowedTextCloudFile({ name: "dump", type: "text/plain" })).toBe(
			true,
		);
	});

	it("rejects non-text files", () => {
		expect(
			isAllowedTextCloudFile({ name: "photo.png", type: "image/png" }),
		).toBe(false);
	});
});

describe("readTextCloudFile", () => {
	it("returns the file text for an allowed file", async () => {
		const result = await readTextCloudFile(
			makeFile("hello cloud\n", "meeting.txt"),
		);
		expect(result).toEqual({
			ok: true,
			text: "hello cloud\n",
			fileName: "meeting.txt",
		});
	});

	it("rejects disallowed file types", async () => {
		const result = await readTextCloudFile(
			makeFile("nope", "photo.png", "image/png"),
		);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toMatch(/plain text or Markdown/i);
	});

	it("rejects oversized files", async () => {
		const big = "a".repeat(TEXT_CLOUD_FILE_MAX_BYTES + 1);
		const result = await readTextCloudFile(makeFile(big, "huge.txt"));
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toMatch(/1 MB/i);
	});

	it("rejects empty files", async () => {
		const result = await readTextCloudFile(makeFile("   \n", "empty.txt"));
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toMatch(/empty/i);
	});

	it("rejects files with null bytes", async () => {
		const result = await readTextCloudFile(makeFile("hello\0world", "bin.txt"));
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toMatch(/binary/i);
	});
});

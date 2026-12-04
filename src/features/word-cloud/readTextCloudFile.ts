/** Keep file reads small enough that tokenization and layout stay responsive. */
export const TEXT_CLOUD_FILE_MAX_BYTES = 1_000_000;

export const TEXT_CLOUD_FILE_ACCEPT =
	".txt,.md,.markdown,.text,text/plain,text/markdown";

const ALLOWED_EXTENSIONS = [".txt", ".md", ".markdown", ".text"] as const;

export type ReadTextCloudFileResult =
	| { ok: true; text: string; fileName: string }
	| { ok: false; error: string };

function hasAllowedExtension(fileName: string): boolean {
	const lower = fileName.toLowerCase();
	return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function isAllowedTextCloudFile(
	file: Pick<File, "name" | "type">,
): boolean {
	if (hasAllowedExtension(file.name)) return true;
	const type = file.type.trim().toLowerCase();
	return (
		type === "text/plain" ||
		type === "text/markdown" ||
		type === "text/x-markdown"
	);
}

/**
 * Validate and read a user-selected text file for the Text Cloud source panel.
 * Rejects oversized or clearly binary files before they hit the tokenizer.
 */
export async function readTextCloudFile(
	file: File,
): Promise<ReadTextCloudFileResult> {
	if (!isAllowedTextCloudFile(file)) {
		return {
			ok: false,
			error: "Choose a plain text or Markdown file (.txt or .md).",
		};
	}

	if (file.size > TEXT_CLOUD_FILE_MAX_BYTES) {
		return {
			ok: false,
			error: `Keep the file under ${Math.round(TEXT_CLOUD_FILE_MAX_BYTES / 1_000_000)} MB.`,
		};
	}

	let text: string;
	try {
		text = await file.text();
	} catch {
		return {
			ok: false,
			error: "We couldn't read that file. Try another text file.",
		};
	}

	if (text.includes("\0")) {
		return {
			ok: false,
			error: "That file looks binary. Choose a plain text or Markdown file.",
		};
	}

	if (!text.trim()) {
		return {
			ok: false,
			error: "That file is empty.",
		};
	}

	return {
		ok: true,
		text,
		fileName: file.name,
	};
}
